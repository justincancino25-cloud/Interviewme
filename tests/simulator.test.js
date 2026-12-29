import test from 'node:test';
import assert from 'node:assert/strict';

import { STORES } from '../src/data/walloonRetailData.js';
import { parseResumeText } from '../src/engine/resumeParser.js';
import { simulateShiftCommute } from '../src/engine/transitSimulator.js';
import { evaluateSapiaInterview, SAPIA_PRESET_ANSWERS } from '../src/engine/sapiaSimulator.js';
import {
  SAMPLE_RESUMES,
  createDefaultShifts,
  createDefaultSimInput,
  runHiringSimulation,
} from '../src/engine/hiringSimulation.js';

const kmart = STORES.find((s) => s.id === 'kmart-riverlink');
const iga = STORES.find((s) => s.id === 'iga-walloon');

test('Resume parser reads raw text accurately: strong Walloon CV vs rookie mistake CV', () => {
  const strong = parseResumeText(SAMPLE_RESUMES.strongWalloon17, kmart);
  assert.equal(strong.grade, 'STRONG');
  assert.equal(strong.hasPhone, true);
  assert.equal(strong.hasTransitReassurance, true);
  assert.equal(strong.negativeLicenseMatches.length, 0);

  const weak = parseResumeText(SAMPLE_RESUMES.weakMistake17, kmart);
  assert.equal(weak.grade, 'FAIL'); // Missing phone number
  assert.ok(weak.negativeLicenseMatches.length >= 1);
  assert.equal(weak.unprofessionalEmail, true);
});

test('Walloon T1 train clock catches real 5:30am weekend & midnight clashes while clearing Thu 4:30-9pm', () => {
  const thuLate = simulateShiftCommute({ day: 'Thu', start: '16:30', end: '21:00' }, kmart, false);
  assert.equal(thuLate.status, 'PASS');
  assert.match(thuLate.summary, /3:13 PM/); // 4:13 train arrives 4:40 (late), so real math picks 3:13 PM!
  assert.match(thuLate.summary, /9:34 PM/);

  const satTooEarly = simulateShiftCommute({ day: 'Sat', start: '05:30', end: '13:00' }, kmart, false);
  assert.equal(satTooEarly.status, 'FAIL');
  assert.match(satTooEarly.summary, /IMPOSSIBLE BY TRAIN/);

  const midnight = simulateShiftCommute({ day: 'Fri', start: '18:00', end: '23:45' }, kmart, false);
  assert.equal(midnight.status, 'FAIL');
  assert.match(midnight.summary, /STRANDED/);

  const igaWalk = simulateShiftCommute({ day: 'Sat', start: '06:00', end: '14:00' }, iga, false);
  assert.equal(igaWalk.status, 'PASS');
  assert.equal(igaWalk.fareRoundTrip, 0);
});

test('Sapia 3-question HEXACO + STAR evaluator separates strong, generic, AI-pasted, and expired', () => {
  const strong = evaluateSapiaInterview(SAPIA_PRESET_ANSWERS.strong, true);
  assert.equal(strong.tier, 'TOP_SHORTLIST');
  assert.equal(strong.status, 'PASS');

  const weak = evaluateSapiaInterview(SAPIA_PRESET_ANSWERS.weak, true);
  assert.equal(weak.tier, 'SCREENED_OUT');
  assert.equal(weak.status, 'FAIL');

  const ai = evaluateSapiaInterview(SAPIA_PRESET_ANSWERS.aiPasted, true);
  assert.equal(ai.tier, 'AI_FLAGGED');
  assert.equal(ai.aiFlaggedCount, 3);

  const expired = evaluateSapiaInterview(SAPIA_PRESET_ANSWERS.strong, false);
  assert.equal(expired.tier, 'EXPIRED');
  assert.equal(expired.status, 'FAIL');
});

test('14-day simulation: strong Kmart Riverlink run lands confirmed Interview Invite', () => {
  const sim = runHiringSimulation(createDefaultSimInput());
  assert.equal(sim.outcome, 'INTERVIEW_INVITE');
  assert.ok(sim.events.some((e) => e.status === 'INTERVIEW'));
  assert.ok(sim.queueRanking.myRank <= 2);
});

test('14-day simulation: IGA Walloon quiet-hour walk-in wins while Friday rush drop gets ghosted', () => {
  const win = runHiringSimulation({
    ...createDefaultSimInput(),
    storeId: 'iga-walloon',
    igaDropTiming: 'quiet-midweek',
  });
  assert.equal(win.outcome, 'INTERVIEW_INVITE');

  const rush = runHiringSimulation({
    ...createDefaultSimInput(),
    storeId: 'iga-walloon',
    igaDropTiming: 'friday-rush',
  });
  assert.equal(rush.outcome, 'GHOSTED_IN_POOL');
  assert.match(rush.turningPoint, /peak rush/i);
});

test('14-day simulation: QLD Tobacco & Liquor laws auto-reject age 17 within 1 minute', () => {
  const tobacco = runHiringSimulation({
    ...createDefaultSimInput(),
    storeId: 'woolworths-riverlink',
    departmentId: 'tobacco-desk',
  });
  assert.equal(tobacco.outcome, 'AUTO_REJECTED');
  assert.match(tobacco.turningPoint, /Tobacco/i);

  const liquor = runHiringSimulation({
    ...createDefaultSimInput(),
    storeId: 'bws-trap',
    departmentId: 'liquor',
  });
  assert.equal(liquor.outcome, 'AUTO_REJECTED');
  assert.match(liquor.turningPoint, /Liquor/i);
});

test('14-day simulation: making the shortlist but leaving voicemail OFF loses the interview on Day 5', () => {
  const sim = runHiringSimulation({
    ...createDefaultSimInput(),
    voicemailEnabled: false,
  });
  assert.equal(sim.outcome, 'GHOSTED_IN_POOL');
  assert.match(sim.turningPoint, /Day 5.*voicemail/i);
});

test('14-day simulation: Saturday 5:30am shift fails Walloon T1 train clock before Sapia ever runs', () => {
  const shifts = createDefaultShifts().map((sh) =>
    sh.day === 'Sat' ? { ...sh, enabled: true, start: '05:30', end: '13:00' } : sh
  );
  const sim = runHiringSimulation({
    ...createDefaultSimInput(),
    storeId: 'woolworths-riverlink',
    shifts,
  });
  assert.equal(sim.outcome, 'AUTO_REJECTED');
  assert.match(sim.turningPoint, /Walloon train clash/i);
});
