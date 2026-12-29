import test from 'node:test';
import assert from 'node:assert/strict';

import { STORES } from '../src/data/walloonRetailData.js';
import { LIVE_AGENT_EXPERIMENT } from '../src/data/liveAgentExperiment.js';
import { parseResumeText } from '../src/engine/resumeParser.js';
import { simulateShiftCommute } from '../src/engine/transitSimulator.js';
import { evaluateSapiaInterview, SAPIA_PRESET_ANSWERS } from '../src/engine/sapiaSimulator.js';
import { SAMPLE_RESUMES, createDefaultShifts, createDefaultSimInput } from '../src/engine/defaults.js';
import { runHardPhysicsCheck } from '../src/agents/multiAgentRunner.js';
import { AGENT_SYSTEM_PROMPTS, buildAtsUserPrompt } from '../src/agents/agentPrompts.js';

const kmart = STORES.find((s) => s.id === 'kmart-riverlink');
const iga = STORES.find((s) => s.id === 'iga-walloon');

test('Hard physics check enforces QLD statutory laws and transport click without fake scores', () => {
  const clean = runHardPhysicsCheck(createDefaultSimInput());
  assert.equal(clean.legalFlags.length, 0);

  const tobacco = runHardPhysicsCheck({ ...createDefaultSimInput(), storeId: 'woolworths-riverlink', departmentId: 'tobacco-desk' });
  assert.ok(tobacco.legalFlags.some((f) => f.includes('QLD_TOBACCO_18_KNOCKOUT')));

  const liquor = runHardPhysicsCheck({ ...createDefaultSimInput(), storeId: 'bws-trap', departmentId: 'liquor' });
  assert.ok(liquor.legalFlags.some((f) => f.includes('QLD_LIQUOR_18_KNOCKOUT')));

  const noCarClick = runHardPhysicsCheck({ ...createDefaultSimInput(), transportAnswer: 'no-no-car' });
  assert.ok(noCarClick.legalFlags.some((f) => f.includes('ATS_TRANSPORT_NO_KNOCKOUT')));
});

test('Walloon T1 train clock catches real 5:30am & midnight clashes and verifies 5:00pm-9pm Thu shift', () => {
  const thuSafe = simulateShiftCommute({ day: 'Thu', start: '17:00', end: '21:00' }, kmart, false);
  assert.equal(thuSafe.status, 'PASS');
  assert.match(thuSafe.summary, /4:13 PM/); // 4:13 train arrives 4:41 -> 19 min early for 5:00pm after 3pm school bell!
  assert.match(thuSafe.summary, /9:34 PM/);

  const satTooEarly = simulateShiftCommute({ day: 'Sat', start: '05:30', end: '13:00' }, kmart, false);
  assert.equal(satTooEarly.status, 'FAIL');

  const midnight = simulateShiftCommute({ day: 'Fri', start: '18:00', end: '23:45' }, kmart, false);
  assert.equal(midnight.status, 'FAIL');

  const igaWalk = simulateShiftCommute({ day: 'Sat', start: '06:30', end: '14:00' }, iga, false);
  assert.equal(igaWalk.status, 'PASS');
  assert.equal(igaWalk.fareRoundTrip, 0);
});

test('Raw resume parser distinguishes Jordan Walloon CV from uncoached CV', () => {
  const jordan = parseResumeText(SAMPLE_RESUMES.jordanWalloon17, kmart);
  assert.equal(jordan.grade, 'STRONG');
  assert.equal(jordan.hasTransitReassurance, true);

  const liam = parseResumeText(SAMPLE_RESUMES.liamUncoached17, kmart);
  assert.notEqual(liam.grade, 'STRONG');
  assert.equal(liam.hasAvailabilityInResume, false);
});

test('Sapia 3-question evaluator catches AI buzzwords and 48h expiry', () => {
  const strong = evaluateSapiaInterview(SAPIA_PRESET_ANSWERS.strong, true);
  assert.equal(strong.tier, 'TOP_SHORTLIST');

  const ai = evaluateSapiaInterview(SAPIA_PRESET_ANSWERS.aiPasted, true);
  assert.equal(ai.tier, 'AI_FLAGGED');

  const expired = evaluateSapiaInterview(SAPIA_PRESET_ANSWERS.strong, false);
  assert.equal(expired.tier, 'EXPIRED');
});

test('Multi-agent prompts build grounded context cleanly and experiment records all 3 candidates', () => {
  const input = createDefaultSimInput();
  const physics = runHardPhysicsCheck(input);
  const prompt = buildAtsUserPrompt({ ...physics, input });
  assert.match(prompt, /JORDAN TAYLOR/);
  assert.match(prompt, /Walloon T1 Rail Clock Audit/);
  assert.match(AGENT_SYSTEM_PROMPTS.storeManager(kmart), /Kmart Ipswich/);

  assert.equal(LIVE_AGENT_EXPERIMENT.candidates.length, 3);
  assert.equal(LIVE_AGENT_EXPERIMENT.emergentDiscoveries.length, 4);
});
