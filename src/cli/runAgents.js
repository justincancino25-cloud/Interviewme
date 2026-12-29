#!/usr/bin/env node
// Real Multi-Agent Hiring Simulation CLI Runner
// Usage:
//   GEMINI_API_KEY=your_key node src/cli/runAgents.js [path/to/application.json]
//   OPENAI_API_KEY=your_key node src/cli/runAgents.js [path/to/application.json]

import fs from 'node:fs';
import { runLiveMultiAgentSimulation } from '../agents/multiAgentRunner.js';
import { createDefaultSimInput } from '../engine/defaults.js';

const apiKey = process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY;
const provider = process.env.GEMINI_API_KEY ? 'gemini' : 'openai';
const model = process.env.AGENT_MODEL || (provider === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini');

if (!apiKey) {
  console.error('Error: Set GEMINI_API_KEY or OPENAI_API_KEY to run live independent AI agents.');
  process.exit(1);
}

const inputPath = process.argv[2];
const input = inputPath
  ? { ...createDefaultSimInput(), ...JSON.parse(fs.readFileSync(inputPath, 'utf8')) }
  : createDefaultSimInput();

console.log(`\nRunning Live Multi-Agent Simulation (${provider} / ${model}) for ${input.storeId}...\n`);

const result = await runLiveMultiAgentSimulation(
  input,
  { provider, apiKey, model },
  (msg) => console.log(`[AGENT] ${msg}`)
);

console.log('\n================ FINAL OUTCOME ================');
console.log(`Outcome: ${result.finalOutcome}`);
console.log('\n--- AGENT 1: ATS & SAPIA.AI SCREENER ---');
console.log(JSON.stringify(result.atsResult, null, 2));

if (result.managerResult) {
  console.log(`\n--- AGENT 2: ${result.physics.store.name.toUpperCase()} STORE MANAGER ---`);
  console.log(JSON.stringify(result.managerResult, null, 2));
} else {
  console.log('\n--- AGENT 2: STORE MANAGER ---');
  console.log('Never reached Store Manager desk (auto-rejected by Agent 1).');
}
