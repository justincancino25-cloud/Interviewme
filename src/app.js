import { STORES, DEPARTMENTS } from './data/walloonRetailData.js';
import { LIVE_AGENT_EXPERIMENT } from './data/liveAgentExperiment.js';
import { parseResumeText } from './engine/resumeParser.js';
import { SAPIA_QUESTIONS, SAPIA_PRESET_ANSWERS, evaluateSapiaInterview } from './engine/sapiaSimulator.js';
import { SAMPLE_RESUMES, createDefaultSimInput } from './engine/defaults.js';
import { runHardPhysicsCheck, runLiveMultiAgentSimulation } from './agents/multiAgentRunner.js';

const INPUT_TABS = [
  { id: 0, label: 'Store & Setup' },
  { id: 1, label: 'Your Resume' },
  { id: 2, label: 'Shift Clock' },
  { id: 3, label: 'Sapia / Portal' },
];

let input = createDefaultSimInput();
let activeTab = 0;
let liveAgentResult = null;
let liveAgentError = null;
let isRunningAgents = false;

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function computePhysicsBundle() {
  const physics = runHardPhysicsCheck(input);
  const resume = parseResumeText(input.resumeText, physics.store);
  const sapia = physics.store.assessmentType === 'sapia'
    ? evaluateSapiaInterview(input.sapiaAnswers, input.completedSapiaIn48h)
    : null;
  return { physics, resume, sapia };
}

function renderAll(preserveFocus = false) {
  const bundle = computePhysicsBundle();
  renderTabs(bundle);
  if (!preserveFocus) {
    renderInputPanel(bundle);
  } else {
    updateInPlaceMetrics(bundle);
  }
  renderLiveAgentOutput();
  renderHardPhysics(bundle);
}

function renderTabs({ physics, resume, sapia }) {
  const tab0 = physics.legalFlags.some((f) => !f.startsWith('WALLOON_T1') && !f.startsWith('SAPIA_48H'))
    ? 'FAIL'
    : !input.voicemailEnabled
    ? 'WARN'
    : 'PASS';
  const tab1 = resume.grade === 'FAIL' ? 'FAIL' : resume.grade === 'STRONG' ? 'PASS' : 'WARN';
  const tab2 =
    physics.transitReport.results.length === 0 || physics.transitReport.failedShifts.length > 0
      ? 'FAIL'
      : physics.transitReport.peakHits < 2 || physics.transitReport.warnShifts.length > 0
      ? 'WARN'
      : 'PASS';
  let tab3 = 'PASS';
  if (sapia) tab3 = sapia.status;
  else if (physics.store.assessmentType === 'direct-drop') {
    tab3 = input.igaDropTiming === 'quiet-midweek' ? 'PASS' : input.igaDropTiming === 'friday-rush' ? 'FAIL' : 'WARN';
  }

  const statuses = [tab0, tab1, tab2, tab3];
  const el = document.getElementById('input-tabs');
  el.innerHTML = INPUT_TABS.map(
    (tab, idx) => `
      <button type="button" id="input-tab-${idx}" class="step-tab ${idx === activeTab ? 'active' : ''}" data-tab="${idx}">
        <span class="step-tab-top">
          <span class="step-num">STEP ${idx + 1}</span>
          <span class="status-dot ${statuses[idx]}" title="${statuses[idx]}"></span>
        </span>
        <span class="step-name">${esc(tab.label)}</span>
      </button>
    `
  ).join('');

  el.querySelectorAll('.step-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = Number(btn.dataset.tab);
      renderAll();
    });
  });
}

function renderInputPanel({ physics, resume, sapia }) {
  const el = document.getElementById('input-panel');

  if (activeTab === 0) {
    el.innerHTML = `
      <p class="stage-intro">Choose the real Walloon / Ipswich store and role. Hard QLD statutory rules and portal knockouts are fed straight to the AI agents.</p>
      <div class="field-group">
        <label class="field-label" for="sel-store">Target Retail Store</label>
        <select id="sel-store">
          ${STORES.map(
            (s) =>
              `<option value="${s.id}" ${s.id === input.storeId ? 'selected' : ''}>${esc(s.name)} — ${esc(s.hub)} (${s.commute.durationMinutes} min · $${s.commute.fareAud.toFixed(2)})</option>`
          ).join('')}
        </select>
      </div>
      <div class="field-group">
        <label class="field-label" for="sel-dept">Department / Role Applied For</label>
        <select id="sel-dept">
          ${DEPARTMENTS.map(
            (d) => `<option value="${d.id}" ${d.id === input.departmentId ? 'selected' : ''}>${esc(d.label)}</option>`
          ).join('')}
        </select>
      </div>
      <div class="field-group">
        <span class="field-label">Portal Question: "Do you have reliable transport to get to shifts?"</span>
        <div class="option-list">
          <label class="option-item ${input.transportAnswer === 'yes-public-transport' ? 'selected' : ''}">
            <input type="radio" name="transportAnswer" value="yes-public-transport" ${input.transportAnswer === 'yes-public-transport' ? 'checked' : ''} />
            <span><span class="option-title">Yes (backed by Walloon T1 train / walking)</span></span>
          </label>
          <label class="option-item ${input.transportAnswer === 'no-no-car' ? 'risk' : ''}">
            <input type="radio" name="transportAnswer" value="no-no-car" ${input.transportAnswer === 'no-no-car' ? 'checked' : ''} />
            <span><span class="option-title">No (clicked No because I don't own a car)</span></span>
          </label>
        </div>
      </div>
      ${
        physics.store.agePolicy.juniorListingRequired
          ? `
        <div class="field-group">
          <span class="field-label">ALDI Job Listing Selected</span>
          <div class="option-list">
            <label class="option-item ${input.aldiListingType === 'junior' ? 'selected' : ''}">
              <input type="radio" name="aldiListingType" value="junior" ${input.aldiListingType === 'junior' ? 'checked' : ''} />
              <span><span class="option-title">Junior Store Assistant (Under-18)</span></span>
            </label>
            <label class="option-item ${input.aldiListingType === 'adult' ? 'risk' : ''}">
              <input type="radio" name="aldiListingType" value="adult" ${input.aldiListingType === 'adult' ? 'checked' : ''} />
              <span><span class="option-title">Standard Store Assistant (Adult)</span></span>
            </label>
          </div>
        </div>
      `
          : ''
      }
      <div class="field-group">
        <span class="field-label">Practical Setup</span>
        <div class="option-list">
          <label class="option-item ${input.hasWorkRights ? 'selected' : ''}">
            <input type="checkbox" id="chk-workrights" ${input.hasWorkRights ? 'checked' : ''} />
            <span><span class="option-title">Valid Australian working rights</span></span>
          </label>
          <label class="option-item ${input.voicemailEnabled ? 'selected' : ''}">
            <input type="checkbox" id="chk-voicemail" ${input.voicemailEnabled ? 'checked' : ''} />
            <span><span class="option-title">Polite voicemail enabled on mobile (catches school-hour manager calls)</span></span>
          </label>
          <label class="option-item ${input.quietHourFollowUp ? 'selected' : ''}">
            <input type="checkbox" id="chk-followup" ${input.quietHourFollowUp ? 'checked' : ''} />
            <span><span class="option-title">Polite &lt;20-second quiet-hour store visit (Tue–Wed 10am–2pm or Wed 3:45pm)</span></span>
          </label>
          <label class="option-item ${input.hasLiftForOffHours ? 'selected' : ''}">
            <input type="checkbox" id="chk-lift" ${input.hasLiftForOffHours ? 'checked' : ''} />
            <span><span class="option-title">Confirmed family car lift for 5am opens / midnight closes / QR trackwork</span></span>
          </label>
        </div>
      </div>
    `;
  } else if (activeTab === 1) {
    el.innerHTML = `
      <p class="stage-intro">Paste or edit your actual resume text. Both the deterministic pre-flight parser and the live Store Manager Agent read these exact words.</p>
      <div class="sample-actions">
        <button type="button" class="btn btn-sm" id="btn-cv-jordan">Load Jordan's Agent-Winning CV</button>
        <button type="button" class="btn btn-sm" id="btn-cv-liam">Load Liam's Uncoached CV</button>
        <button type="button" class="btn btn-sm" id="btn-cv-clear">Clear &amp; Paste My Own</button>
      </div>
      <div class="field-group">
        <label class="field-label" for="resume-textarea">Raw Resume Text</label>
        <textarea id="resume-textarea" class="resume-editor">${esc(input.resumeText)}</textarea>
      </div>
      <div class="parser-box" id="resume-parser-live">${renderResumeQuickChecks(resume)}</div>
    `;
  } else if (activeTab === 2) {
    el.innerHTML = `
      <p class="stage-intro">Enter your real shift start/end times. Tested against Walloon Station's real hourly T1 train clock (<code>:13</code> outbound → <code>:40</code> Riverlink; <code>:34 → :47</code> back to Walloon). Note: after a 3:00pm school bell, <code>4:45pm</code> weekday starts avoid missing the 3:13pm train.</p>
      <div class="field-group">
        <label class="option-item ${input.schoolHolidaysAvailable ? 'selected' : ''}">
          <input type="checkbox" id="chk-holidays" ${input.schoolHolidaysAvailable ? 'checked' : ''} />
          <span><span class="option-title">Available 7 days during Queensland school holidays</span></span>
        </label>
      </div>
      <div class="shift-rows">
        ${input.shifts
          .map((shift, idx) => {
            const simShift = physics.transitReport.results.find((r) => r.id === shift.id);
            const cls = shift.enabled && simShift ? simShift.status : '';
            return `
              <div class="shift-row ${cls}">
                <div class="shift-top">
                  <label class="shift-day-toggle">
                    <input type="checkbox" class="shift-enable" data-idx="${idx}" ${shift.enabled ? 'checked' : ''} />
                    <span>${shift.day}</span>
                  </label>
                  <div class="shift-times">
                    <input type="time" class="shift-start" data-idx="${idx}" value="${shift.start}" ${shift.enabled ? '' : 'disabled'} />
                    <span>to</span>
                    <input type="time" class="shift-end" data-idx="${idx}" value="${shift.end}" ${shift.enabled ? '' : 'disabled'} />
                  </div>
                </div>
                ${shift.enabled && simShift ? `<p class="shift-commute-note">[${simShift.status}] ${esc(simShift.summary)}</p>` : ''}
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  } else {
    if (physics.store.assessmentType === 'sapia') {
      el.innerHTML = `
        <p class="stage-intro">Type your real answers to 3 Sapia.ai-style prompts. The live ATS/Sapia Agent evaluates your exact wording for authentic voice, STAR depth, and HEXACO retail traits.</p>
        <div class="field-group">
          <label class="option-item ${input.completedSapiaIn48h ? 'selected' : 'risk'}">
            <input type="checkbox" id="chk-sapia-48h" ${input.completedSapiaIn48h ? 'checked' : ''} />
            <span><span class="option-title">Completed Sapia link within the 48-hour expiry window</span></span>
          </label>
        </div>
        <div class="sample-actions">
          <button type="button" class="btn btn-sm" id="btn-sapia-strong">Load Jordan's Natural STAR Answers</button>
          <button type="button" class="btn btn-sm" id="btn-sapia-weak">Load Short Generic Answers</button>
          <button type="button" class="btn btn-sm" id="btn-sapia-ai">Load AI-Buzzword Answers</button>
          <button type="button" class="btn btn-sm" id="btn-sapia-clear">Clear &amp; Write My Own</button>
        </div>
        ${SAPIA_QUESTIONS.map((q) => {
          const ev = sapia?.perQuestion.find((p) => p.questionId === q.id);
          const wc = ev ? ev.wordCount : 0;
          const st = ev ? ev.status : 'WARN';
          return `
            <div class="sapia-q-card">
              <div class="sapia-q-head">
                <span class="sapia-q-label">${esc(q.label)}</span>
                <span class="pill ${st}" id="sapia-badge-${q.id}">${wc}w · ${st}</span>
              </div>
              <p class="sapia-q-prompt">"${esc(q.prompt)}"</p>
              <textarea class="sapia-editor sapia-q-input" data-qid="${q.id}">${esc(input.sapiaAnswers[q.id] || '')}</textarea>
            </div>
          `;
        }).join('')}
      `;
    } else if (physics.store.assessmentType === 'direct-drop') {
      el.innerHTML = `
        <p class="stage-intro"><strong>IGA Walloon (2 Queen St)</strong> skips corporate AI portals. Choose when and how you walk in.</p>
        <div class="option-list">
          <label class="option-item ${input.igaDropTiming === 'quiet-midweek' ? 'selected' : ''}">
            <input type="radio" name="igaDropTiming" value="quiet-midweek" ${input.igaDropTiming === 'quiet-midweek' ? 'checked' : ''} />
            <span><span class="option-title">Tuesday 10:15am quiet-hour walk-in (alone, neat clothes, 20-sec pitch)</span></span>
          </label>
          <label class="option-item ${input.igaDropTiming === 'friday-rush' ? 'risk' : ''}">
            <input type="radio" name="igaDropTiming" value="friday-rush" ${input.igaDropTiming === 'friday-rush' ? 'checked' : ''} />
            <span><span class="option-title">Friday 5:15pm peak dinner rush drop-off</span></span>
          </label>
          <label class="option-item ${input.igaDropTiming === 'online-only' ? 'risk' : ''}">
            <input type="radio" name="igaDropTiming" value="online-only" ${input.igaDropTiming === 'online-only' ? 'checked' : ''} />
            <span><span class="option-title">Wait online only (never walk in)</span></span>
          </label>
        </div>
      `;
    } else {
      el.innerHTML = `
        <p class="stage-intro">This store uses ${esc(physics.store.portalName)}. Run the Live Multi-Agent Simulation below to let the ATS Agent and ${esc(physics.store.name)} Store Manager Agent evaluate your raw resume and shift timetable.</p>
      `;
    }
  }

  wireInputListeners();
}

function renderResumeQuickChecks(resume) {
  return `
    <strong>Raw Resume Hygiene Check (${resume.wordCount} words)</strong>
    <div class="pill-row">
      <span class="pill ${resume.hasPhone ? 'PASS' : 'FAIL'}">Mobile: ${resume.hasPhone ? 'Found' : 'Missing'}</span>
      <span class="pill ${resume.hasEmail ? 'PASS' : 'FAIL'}">Email: ${resume.hasEmail ? 'Found' : 'Missing'}</span>
      <span class="pill ${resume.negativeLicenseMatches.length === 0 ? 'PASS' : 'WARN'}">Self-Sabotage License Line: ${resume.negativeLicenseMatches.length === 0 ? 'None' : 'Found'}</span>
      <span class="pill ${resume.hasAvailabilityInResume ? 'PASS' : 'WARN'}">Hours in CV: ${resume.hasAvailabilityInResume ? 'Yes' : 'No'}</span>
    </div>
  `;
}

function updateInPlaceMetrics({ resume, sapia }) {
  const pEl = document.getElementById('resume-parser-live');
  if (pEl) pEl.innerHTML = renderResumeQuickChecks(resume);
  if (sapia && sapia.perQuestion) {
    for (const q of sapia.perQuestion) {
      const b = document.getElementById(`sapia-badge-${q.questionId}`);
      if (b) {
        b.className = `pill ${q.status}`;
        b.textContent = `${q.wordCount}w · ${q.status}`;
      }
    }
  }
}

function renderLiveAgentOutput() {
  const el = document.getElementById('live-agent-output');

  if (isRunningAgents) {
    el.innerHTML = `
      <div class="agent-card">
        <span class="verdict-badge" style="background:var(--brand)">AGENTS RUNNING LIVE</span>
        <h2 class="verdict-headline">Independent AI Agents Are Reviewing Your Application...</h2>
        <p class="verdict-summary">Agent 1 (ATS &amp; Sapia Screener) and Agent 2 (Skeptical Queensland Store Manager) are reading your raw words and Walloon train report right now.</p>
      </div>
    `;
    return;
  }

  if (liveAgentError) {
    el.innerHTML = `
      <div class="agent-card AUTO_REJECTED">
        <span class="verdict-badge">AGENT RUN ERROR</span>
        <h2 class="verdict-headline">Could Not Reach LLM Agent API</h2>
        <p class="verdict-summary">${esc(liveAgentError)}</p>
      </div>
    `;
    return;
  }

  if (!liveAgentResult) {
    el.innerHTML = `
      <div class="agent-card">
        <span class="verdict-badge" style="background:var(--ink-primary)">READY FOR LIVE AGENTS</span>
        <h2 class="verdict-headline">No Fake Scores — Run Real Independent AI Agents</h2>
        <p class="verdict-summary">
          Below are the <strong>exact real-world hard constraints</strong> (QLD age/tobacco/liquor laws + Walloon T1 train math) for your current inputs.
          To get a live, unscripted verdict from independent <strong>ATS/Sapia</strong> and <strong>Store Manager</strong> agents on YOUR own resume and answers, paste a Gemini or OpenAI API key at the bottom left and hit <strong>Run Live Multi-Agent Simulation</strong> (or inspect our completed 6-agent Walloon experiment below).
        </p>
      </div>
    `;
    return;
  }

  const { atsResult, managerResult, physics, finalOutcome } = liveAgentResult;
  el.innerHTML = `
    <div class="agent-card ${finalOutcome}">
      <span class="verdict-badge">LIVE MULTI-AGENT VERDICT: ${finalOutcome.replace(/_/g, ' ')}</span>
      <h2 class="verdict-headline">${esc(managerResult ? managerResult.headline : atsResult.headline)}</h2>
      <p class="verdict-summary">${esc(managerResult ? managerResult.vsLocalCompetition : atsResult.reasoning)}</p>
    </div>

    <div class="agent-card">
      <p class="sim-msg-label">Agent 1 · ATS &amp; Sapia.ai Screener (${esc(atsResult.verdict)})</p>
      <h3 class="event-headline">${esc(atsResult.headline)}</h3>
      <p class="event-narrative">${esc(atsResult.reasoning)}</p>
      ${atsResult.commuteAssessment ? `<div class="event-evidence"><strong>Commute check:</strong> ${esc(atsResult.commuteAssessment)}</div>` : ''}
      ${atsResult.sapiaAssessment ? `<div class="event-evidence"><strong>Sapia check:</strong> ${esc(atsResult.sapiaAssessment)}</div>` : ''}
      ${atsResult.biggestFix ? `<div class="event-fix"><strong>Highest-impact fix:</strong> ${esc(atsResult.biggestFix)}</div>` : ''}
    </div>

    ${
      managerResult
        ? `
      <div class="agent-card">
        <p class="sim-msg-label">Agent 2 · Skeptical ${esc(physics.store.name)} Store Manager (${esc(managerResult.verdict)})</p>
        <p class="event-narrative"><strong>10-Second Resume Thought:</strong> "${esc(managerResult.tenSecondReaction)}"</p>
        <div class="event-evidence"><strong>Tough Interview Grill Question:</strong> "${esc(managerResult.hardGrillQuestion)}"</div>
        <pre class="sim-msg-bubble" style="margin-top:8px">${esc(managerResult.simulatedMessage)}</pre>
        <div class="event-fix"><strong>Manager's Blunt Advice:</strong> ${esc(managerResult.bluntAdvice)}</div>
      </div>
    `
        : `
      <div class="agent-card">
        <p class="sim-msg-label">Agent 2 · ${esc(physics.store.name)} Store Manager</p>
        <p class="event-narrative">Never saw your application—Agent 1 auto-rejected it before it reached the Store Manager's desk.</p>
      </div>
    `
    }
  `;
}

function renderHardPhysics({ physics }) {
  const el = document.getElementById('hard-physics-panel');
  const { store, dept, legalFlags, transitReport } = physics;

  el.innerHTML = `
    <h3 class="section-subhead">Grounded Real-World Physics (No Guesses — Exact Law &amp; Walloon T1 Rail Clock)</h3>
    <ol class="timeline">
      <li class="timeline-event ${legalFlags.length ? 'BLOCKED' : 'INTERVIEW'}">
        <div class="event-meta">
          <span class="event-time">QLD LAW &amp; PORTAL GATES</span>
          <span class="event-actor">${legalFlags.length ? 'HARD KNOCKOUTS' : 'LEGALLY CLEARED'}</span>
        </div>
        <h4 class="event-headline">${esc(store.name)} · ${esc(dept.label)}</h4>
        <p class="event-narrative">
          ${
            legalFlags.length
              ? legalFlags.map((f) => esc(f)).join(' | ')
              : `Age 17 (MA000004 60% junior rate) is legally cleared for ${dept.label}; no driver's license required in-store.`
          }
        </p>
      </li>
      <li class="timeline-event ${transitReport.failedShifts.length ? 'BLOCKED' : transitReport.warnShifts.length ? 'FRICTION' : 'INTERVIEW'}">
        <div class="event-meta">
          <span class="event-time">WALLOON T1 RAIL CLOCK</span>
          <span class="event-actor">${transitReport.results.length} shifts · ${transitReport.totalWeeklyHours}h/wk · $${store.commute.fareAud.toFixed(2)}/trip</span>
        </div>
        <h4 class="event-headline">${esc(store.commute.mode)}</h4>
        <div class="event-evidence">
          ${
            transitReport.results.length
              ? transitReport.results.map((r) => `${r.day} ${r.start}-${r.end}: [${r.status}] ${esc(r.summary)}`).join('<br />')
              : 'No weekly shifts enabled.'
          }
        </div>
      </li>
    </ol>
  `;
}

function renderExperimentPanel() {
  const el = document.getElementById('experiment-panel');
  el.innerHTML = `
    <p class="stage-intro">${esc(LIVE_AGENT_EXPERIMENT.summary)}</p>
    <div class="exp-grid">
      ${LIVE_AGENT_EXPERIMENT.candidates
        .map(
          (c) => `
        <article class="exp-card">
          <h3>${esc(c.name)}</h3>
          <p class="exp-meta">${esc(c.profile)}</p>
          <span class="verdict-pill ${c.atsVerdict === 'AUTO_REJECTED' ? 'AUTO_REJECTED' : 'INTERVIEW_INVITE'}">ATS: ${c.atsVerdict}</span>
          <p class="exp-meta">${esc(c.atsSummary)}</p>
          <ul class="exp-list">
            ${c.storeOutcomes.map((o) => `<li><strong>${esc(o.store)}: ${esc(o.verdict)}</strong> — ${esc(o.note)}</li>`).join('')}
          </ul>
        </article>
      `
        )
        .join('')}
    </div>
    <h3 class="section-subhead">4 Real-World Traps Uncovered by the Independent Agents</h3>
    <div class="discovery-grid">
      ${LIVE_AGENT_EXPERIMENT.emergentDiscoveries
        .map(
          (d) => `
        <div class="discovery-item">
          <strong>${esc(d.title)}</strong>
          <span>${esc(d.detail)}</span>
        </div>
      `
        )
        .join('')}
    </div>
  `;
}

function wireInputListeners() {
  const selStore = document.getElementById('sel-store');
  if (selStore) {
    selStore.addEventListener('change', (e) => {
      input.storeId = e.target.value;
      if (input.storeId === 'bws-trap') input.departmentId = 'liquor';
      else if (input.departmentId === 'liquor') input.departmentId = 'checkout';
      renderAll();
    });
  }
  const selDept = document.getElementById('sel-dept');
  if (selDept) selDept.addEventListener('change', (e) => { input.departmentId = e.target.value; renderAll(); });

  document.querySelectorAll('input[name="transportAnswer"]').forEach((r) =>
    r.addEventListener('change', (e) => { input.transportAnswer = e.target.value; renderAll(); })
  );
  document.querySelectorAll('input[name="aldiListingType"]').forEach((r) =>
    r.addEventListener('change', (e) => { input.aldiListingType = e.target.value; renderAll(); })
  );
  document.querySelectorAll('input[name="igaDropTiming"]').forEach((r) =>
    r.addEventListener('change', (e) => { input.igaDropTiming = e.target.value; renderAll(); })
  );

  const bindCheck = (id, key) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('change', (e) => { input[key] = e.target.checked; renderAll(); });
  };
  bindCheck('chk-workrights', 'hasWorkRights');
  bindCheck('chk-voicemail', 'voicemailEnabled');
  bindCheck('chk-followup', 'quietHourFollowUp');
  bindCheck('chk-lift', 'hasLiftForOffHours');
  bindCheck('chk-holidays', 'schoolHolidaysAvailable');
  bindCheck('chk-sapia-48h', 'completedSapiaIn48h');

  const resumeTa = document.getElementById('resume-textarea');
  if (resumeTa) {
    resumeTa.addEventListener('input', (e) => {
      input.resumeText = e.target.value;
      renderAll(true);
    });
  }

  const bindBtn = (id, fn) => {
    const b = document.getElementById(id);
    if (b) b.addEventListener('click', fn);
  };
  bindBtn('btn-cv-jordan', () => { input.resumeText = SAMPLE_RESUMES.jordanWalloon17; renderAll(); });
  bindBtn('btn-cv-liam', () => { input.resumeText = SAMPLE_RESUMES.liamUncoached17; renderAll(); });
  bindBtn('btn-cv-clear', () => { input.resumeText = ''; renderAll(); });

  document.querySelectorAll('.shift-enable').forEach((cb) => {
    cb.addEventListener('change', (e) => {
      input.shifts[Number(e.target.dataset.idx)].enabled = e.target.checked;
      renderAll();
    });
  });
  document.querySelectorAll('.shift-start').forEach((inp) => {
    inp.addEventListener('change', (e) => {
      input.shifts[Number(e.target.dataset.idx)].start = e.target.value;
      renderAll();
    });
  });
  document.querySelectorAll('.shift-end').forEach((inp) => {
    inp.addEventListener('change', (e) => {
      input.shifts[Number(e.target.dataset.idx)].end = e.target.value;
      renderAll();
    });
  });

  document.querySelectorAll('.sapia-q-input').forEach((ta) => {
    ta.addEventListener('input', (e) => {
      input.sapiaAnswers[e.target.dataset.qid] = e.target.value;
      renderAll(true);
    });
  });
  bindBtn('btn-sapia-strong', () => { input.sapiaAnswers = { ...SAPIA_PRESET_ANSWERS.strong }; renderAll(); });
  bindBtn('btn-sapia-weak', () => { input.sapiaAnswers = { ...SAPIA_PRESET_ANSWERS.weak }; renderAll(); });
  bindBtn('btn-sapia-ai', () => { input.sapiaAnswers = { ...SAPIA_PRESET_ANSWERS.aiPasted }; renderAll(); });
  bindBtn('btn-sapia-clear', () => {
    input.sapiaAnswers = { 'q1-customer': '', 'q2-teamwork': '', 'q3-mistake': '' };
    renderAll();
  });
}

document.getElementById('btn-run-agents').addEventListener('click', async () => {
  const provider = document.getElementById('llm-provider').value;
  const apiKey = document.getElementById('llm-api-key').value.trim();
  const statusLine = document.getElementById('agent-status-line');

  if (!apiKey) {
    liveAgentError = 'Paste a Google Gemini or OpenAI API key into the key box to invoke live independent AI agents (your key stays in your browser and is never saved). Or run via terminal: GEMINI_API_KEY=... npm run agents.';
    liveAgentResult = null;
    renderLiveAgentOutput();
    return;
  }

  isRunningAgents = true;
  liveAgentError = null;
  renderLiveAgentOutput();

  try {
    liveAgentResult = await runLiveMultiAgentSimulation(
      input,
      { provider, apiKey },
      (msg) => {
        statusLine.textContent = msg;
      }
    );
    statusLine.textContent = 'Live multi-agent simulation complete.';
  } catch (err) {
    liveAgentError = err?.message || String(err);
    statusLine.textContent = 'Agent run failed—check API key or network.';
  } finally {
    isRunningAgents = false;
    renderLiveAgentOutput();
  }
});

renderExperimentPanel();
renderAll();
