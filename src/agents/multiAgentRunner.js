// Real Multi-Agent Simulation Orchestrator (Browser + Node.js compatible, zero dependencies).
// Runs genuine independent LLM agents (ATS/Sapia Screener Agent -> Skeptical Store Manager Agent)
// grounded by deterministic QLD legal checks & Walloon T1 train clock physics—ZERO fake numeric scores!

import { STORES, DEPARTMENTS } from '../data/walloonRetailData.js';
import { simulateWeeklyTimetable } from '../engine/transitSimulator.js';
import { AGENT_SYSTEM_PROMPTS, buildAtsUserPrompt, buildManagerUserPrompt } from './agentPrompts.js';

/**
 * Pure deterministic hard-physics pre-flight check (ONLY real laws & real train timetable—no fake scores!).
 */
export function runHardPhysicsCheck(input) {
  const store = STORES.find((s) => s.id === input.storeId) || STORES[0];
  const dept = DEPARTMENTS.find((d) => d.id === input.departmentId) || DEPARTMENTS[0];
  const transitReport = simulateWeeklyTimetable(input.shifts, store, input.hasLiftForOffHours);

  const legalFlags = [];
  if (!input.hasWorkRights) legalFlags.push('NO_WORK_RIGHTS: Valid Australian working rights required.');
  if (store.agePolicy.liquorStore || (dept.requiresAdult18 && !dept.requiresLicense)) {
    legalFlags.push('QLD_LIQUOR_18_KNOCKOUT: Queensland Liquor Act requires 18+ RSA.');
  }
  if (dept.requiresTobaccoEligibility) {
    legalFlags.push('QLD_TOBACCO_18_KNOCKOUT: Queensland law bans under-18 employees from selling or handling smoking products.');
  }
  if (dept.requiresLicense) {
    legalFlags.push('DRIVER_LICENSE_KNOCKOUT: Delivery roles legally require an open driver\'s license.');
  }
  if (store.agePolicy.juniorListingRequired && input.aldiListingType === 'adult') {
    legalFlags.push('ALDI_ADULT_LISTING_MISMATCH: Must apply to Junior Store Assistant listing at age 17.');
  }
  if (input.transportAnswer === 'no-no-car') {
    legalFlags.push('ATS_TRANSPORT_NO_KNOCKOUT: Answering "No" to reliable transport triggers immediate ATS rejection.');
  }
  if (transitReport.failedShifts.length > 0) {
    legalFlags.push(
      `WALLOON_T1_TRAIN_CLASH: ${transitReport.failedShifts.map((s) => `${s.day} ${s.start}-${s.end}`).join(', ')} impossible on hourly Walloon T1 train without a lift.`
    );
  }
  if (store.assessmentType === 'sapia' && !input.completedSapiaIn48h) {
    legalFlags.push('SAPIA_48H_EXPIRED: Sapia chat interview expired after 48 hours.');
  }

  return { store, dept, transitReport, legalFlags };
}

function extractJsonObject(text) {
  const cleaned = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('Agent did not return valid JSON.');
  }
}

/**
 * Calls a real LLM endpoint (Gemini API or OpenAI-compatible API) for an independent agent turn.
 */
export async function callAgentLLM({ provider, apiKey, model, systemPrompt, userPrompt }) {
  if (!apiKey || !apiKey.trim()) {
    throw new Error('An API key is required to run live AI agents.');
  }

  if (provider === 'gemini') {
    const targetModel = model || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: 'application/json',
        },
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 200)}`);
    }
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return extractJsonObject(rawText);
  }

  // OpenAI-compatible endpoint (OpenAI, OpenRouter, local Ollama /v1/chat/completions)
  const endpoint = provider === 'openai' ? 'https://api.openai.com/v1/chat/completions' : provider;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: model || 'gpt-4o-mini',
      temperature: 0.4,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`LLM API error (${res.status}): ${errText.slice(0, 200)}`);
  }
  const data = await res.json();
  const rawText = data?.choices?.[0]?.message?.content;
  return extractJsonObject(rawText);
}

/**
 * Orchestrates the real Multi-Agent Pipeline:
 * Step 1: Hard Physics Check (QLD law + Walloon T1 train clock)
 * Step 2: Independent ATS & Sapia.ai Screener Agent (reads raw resume + raw Sapia text)
 * Step 3: Independent Skeptical Store Manager Agent (only runs if candidate survives ATS, or for local IGA walk-in!)
 */
export async function runLiveMultiAgentSimulation(input, llmConfig, onProgress = () => {}) {
  onProgress('Running deterministic QLD law & Walloon T1 rail clock check...');
  const physics = runHardPhysicsCheck(input);

  // Agent 1: ATS & Sapia.ai Screener (bypassed for IGA Walloon local direct walk-in)
  let atsResult;
  if (physics.store.id === 'iga-walloon') {
    atsResult = {
      verdict: physics.legalFlags.length ? 'AUTO_REJECTED' : 'SHORTLISTED',
      headline: physics.legalFlags.length
        ? 'Blocked by QLD Statutory Law'
        : 'Local Independent Store — Bypassed Corporate ATS & Sapia Queue',
      exactQuotesUsed: [],
      reasoning: physics.legalFlags.length
        ? physics.legalFlags.join(' ')
        : 'IGA Walloon (2 Queen St) does not hide behind corporate Sapia/Workday queues—your walk-in goes straight to the Store Manager.',
      commuteAssessment: '10-minute walk within Walloon ($0.00 fare, zero train risk).',
      sapiaAssessment: 'Not used at independent IGA Walloon.',
      biggestFix: physics.legalFlags[0] || null,
    };
  } else {
    onProgress('Agent 1 (ATS & Sapia.ai Screener) reading your raw resume and answers...');
    atsResult = await callAgentLLM({
      ...llmConfig,
      systemPrompt: AGENT_SYSTEM_PROMPTS.atsSapiaScreener,
      userPrompt: buildAtsUserPrompt({ ...physics, input }),
    });
  }

  // Agent 2: Skeptical Store Manager (ONLY sees candidate if ATS did NOT auto-reject—just like real life!)
  let managerResult = null;
  if (atsResult.verdict !== 'AUTO_REJECTED') {
    onProgress(`Agent 2 (Skeptical ${physics.store.name} Store Manager) reviewing your application against local competition...`);
    managerResult = await callAgentLLM({
      ...llmConfig,
      systemPrompt: AGENT_SYSTEM_PROMPTS.storeManager(physics.store),
      userPrompt: buildManagerUserPrompt({ ...physics, input, atsResult }),
    });
  }

  return {
    mode: 'LIVE_MULTI_AGENT',
    physics,
    atsResult,
    managerResult,
    finalOutcome:
      atsResult.verdict === 'AUTO_REJECTED'
        ? 'AUTO_REJECTED'
        : managerResult?.verdict === 'INTERVIEW_CALL'
        ? 'INTERVIEW_INVITE'
        : managerResult?.verdict === 'BINNED'
        ? 'AUTO_REJECTED'
        : 'GHOSTED_IN_POOL',
  };
}
