import test from 'node:test';
import assert from 'node:assert/strict';

import { SAPIA_PROMPT } from '../src/data/walloonRetailData.js';
import {
  createDefaultState,
  runSimulation,
  compareAllWalloonPaths,
  analyzeSapiaResponse,
  STATUS,
} from '../src/engine/simulatorEngine.js';

test('Optimal 17yo Walloon path (Kmart Riverlink + strong Sapia + train-safe availability) clears all 5 gates', () => {
  const state = {
    ...createDefaultState(),
    storeId: 'kmart-riverlink',
    departmentId: 'checkout',
    sapiaText: SAPIA_PROMPT.samples.strong,
  };
  const result = runSimulation(state);
  assert.equal(result.verdict, 'INTERVIEW_READY');
  assert.equal(result.totalFails, 0);
  assert.equal(result.totalWarns, 0);
});

test('Fastest walkable local path (IGA Walloon quiet-hour drop) clears all 5 gates with $0 commute', () => {
  const state = {
    ...createDefaultState(),
    storeId: 'iga-walloon',
    departmentId: 'checkout',
    igaDropTiming: 'quiet-midweek',
  };
  const result = runSimulation(state);
  assert.equal(result.verdict, 'INTERVIEW_READY');
  assert.equal(result.store.commute.fareAud, 0);
  assert.equal(result.totalFails, 0);
});

test('QLD Liquor Act hard-rejects a 17-year-old at BWS / bottle shop', () => {
  const state = {
    ...createDefaultState(),
    storeId: 'bws-trap',
    departmentId: 'liquor',
    sapiaText: SAPIA_PROMPT.samples.strong,
  };
  const result = runSimulation(state);
  assert.equal(result.verdict, 'AUTO_REJECTED');
  const gate1Ids = result.gates[0].rules.filter((r) => r.status === STATUS.FAIL).map((r) => r.id);
  assert.ok(gate1Ids.includes('G1-QLD-LIQUOR-18'));
});

test('QLD Tobacco Act hard-rejects a 17-year-old applying to Service/Tobacco Counter', () => {
  const state = {
    ...createDefaultState(),
    storeId: 'woolworths-riverlink',
    departmentId: 'tobacco-desk',
    sapiaText: SAPIA_PROMPT.samples.strong,
  };
  const result = runSimulation(state);
  assert.equal(result.verdict, 'AUTO_REJECTED');
  const gate1Ids = result.gates[0].rules.filter((r) => r.status === STATUS.FAIL).map((r) => r.id);
  assert.ok(gate1Ids.includes('G1-QLD-TOBACCO-18'));
});

test('Delivery driver role hard-rejects without a driver license', () => {
  const state = {
    ...createDefaultState(),
    storeId: 'coles-riverlink',
    departmentId: 'delivery-driver',
  };
  const result = runSimulation(state);
  assert.equal(result.verdict, 'AUTO_REJECTED');
  const gate1Ids = result.gates[0].rules.filter((r) => r.status === STATUS.FAIL).map((r) => r.id);
  assert.ok(gate1Ids.includes('G1-LICENSE-REQUIRED'));
});

test('Clicking "No" to reliable transport triggers Gate 2 ATS knockout', () => {
  const state = {
    ...createDefaultState(),
    storeId: 'kmart-riverlink',
    transportAnswer: 'no-no-car',
    sapiaText: SAPIA_PROMPT.samples.strong,
  };
  const result = runSimulation(state);
  assert.equal(result.verdict, 'AUTO_REJECTED');
  const gate2Ids = result.gates[1].rules.filter((r) => r.status === STATUS.FAIL).map((r) => r.id);
  assert.ok(gate2Ids.includes('G2-TRANSPORT-TRAP'));
});

test('Late Nightfill at Riverlink without a lift fails Walloon hourly train check', () => {
  const state = {
    ...createDefaultState(),
    storeId: 'kmart-riverlink',
    departmentId: 'nightfill-late',
    hasConfirmedLiftForOffHours: false,
    sapiaText: SAPIA_PROMPT.samples.strong,
  };
  const result = runSimulation(state);
  assert.equal(result.verdict, 'AUTO_REJECTED');
  const gate1Ids = result.gates[0].rules.filter((r) => r.status === STATUS.FAIL).map((r) => r.id);
  assert.ok(gate1Ids.includes('G1-WALLOON-TRAIN-CLASH'));
});

test('Sapia analyzer flags short generic replies AND AI-buzzword copy-paste', () => {
  const weak = analyzeSapiaResponse(SAPIA_PROMPT.samples.weak);
  assert.ok(weak.wordCount < 45);
  assert.equal(weak.genericOnly, true);

  const ai = analyzeSapiaResponse(SAPIA_PROMPT.samples.aiBuzzword);
  assert.ok(ai.matchedBuzzwords.length >= 3);

  const stateWithAi = {
    ...createDefaultState(),
    storeId: 'woolworths-riverlink',
    sapiaText: SAPIA_PROMPT.samples.aiBuzzword,
  };
  const result = runSimulation(stateWithAi);
  assert.equal(result.verdict, 'AUTO_REJECTED');
  const gate4Ids = result.gates[3].rules.filter((r) => r.status === STATUS.FAIL).map((r) => r.id);
  assert.ok(gate4Ids.includes('G4-SAPIA-AI-FLAG'));
});

test('ALDI adult listing fails while Junior Store Assistant passes', () => {
  const adultAttempt = runSimulation({
    ...createDefaultState(),
    storeId: 'aldi-riverlink',
    aldiListingType: 'adult',
  });
  assert.equal(adultAttempt.verdict, 'AUTO_REJECTED');

  const juniorAttempt = runSimulation({
    ...createDefaultState(),
    storeId: 'aldi-riverlink',
    aldiListingType: 'junior',
  });
  assert.equal(juniorAttempt.verdict, 'INTERVIEW_READY');
});

test('Deterministic comparison matrix ranks viable Walloon stores above BWS legal trap', () => {
  const state = {
    ...createDefaultState(),
    sapiaText: SAPIA_PROMPT.samples.strong,
  };
  const comparison = compareAllWalloonPaths(state);
  assert.equal(comparison.length, 8);
  assert.equal(comparison[0].verdict, 'INTERVIEW_READY');
  assert.equal(comparison[comparison.length - 1].store.id, 'bws-trap');
  assert.equal(comparison[comparison.length - 1].verdict, 'AUTO_REJECTED');
});
