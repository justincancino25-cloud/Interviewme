import { STORES, DEPARTMENTS } from './data/walloonRetailData.js';
import { SAPIA_QUESTIONS, SAPIA_PRESET_ANSWERS } from './engine/sapiaSimulator.js';
import {
  SAMPLE_RESUMES,
  createDefaultShifts,
  createDefaultSimInput,
  runHiringSimulation,
} from './engine/hiringSimulation.js';

const INPUT_TABS = [
  { id: 0, label: 'Store & Setup' },
  { id: 1, label: 'Your Resume' },
  { id: 2, label: 'Shift Clock' },
  { id: 3, label: 'Portal Answers' },
];

let input = createDefaultSimInput();
let activeTab = 0;
let runHistory = [];

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getTabStatuses(sim) {
  // Tab 0: Store & Setup
  const tab0Blocked = sim.events.some((e) => e.actor === 'Portal Knockout Filter' && e.status === 'BLOCKED');
  const tab0 = tab0Blocked ? 'FAIL' : !input.voicemailEnabled ? 'WARN' : 'PASS';

  // Tab 1: Resume
  const tab1 = sim.resume.grade === 'FAIL' ? 'FAIL' : sim.resume.grade === 'STRONG' ? 'PASS' : 'WARN';

  // Tab 2: Shift Clock
  const tab2 =
    sim.timetable.results.length === 0 || sim.timetable.failedShifts.length > 0
      ? 'FAIL'
      : sim.timetable.peakHits < 2 || sim.timetable.warnShifts.length > 0
      ? 'WARN'
      : 'PASS';

  // Tab 3: Portal Answers
  let tab3 = 'PASS';
  if (sim.store.assessmentType === 'sapia') {
    tab3 = sim.sapia.status;
  } else if (sim.store.assessmentType === 'direct-drop') {
    tab3 = input.igaDropTiming === 'quiet-midweek' ? 'PASS' : input.igaDropTiming === 'friday-rush' ? 'FAIL' : 'WARN';
  } else if (sim.store.assessmentType === 'coles-eoi') {
    tab3 = input.colesMultiStore ? 'PASS' : 'WARN';
  }

  return [tab0, tab1, tab2, tab3];
}

function logRun(sim, label = null) {
  const runNum = runHistory.length + 1;
  runHistory.unshift({
    runNum,
    label,
    storeName: sim.store.name,
    deptLabel: sim.dept.label,
    outcome: sim.outcome,
    turningPoint: sim.turningPoint,
    rankText: sim.queueRanking
      ? `#${sim.queueRanking.myRank} of ${sim.queueRanking.totalInCohort}${sim.queueRanking.rescuedByFollowUp ? ' (rescued by walk-in)' : ''}`
      : 'Stopped before shortlist',
  });
  if (runHistory.length > 10) runHistory.pop();
}

function renderAll(preserveFocus = false) {
  const sim = runHiringSimulation(input);
  renderTabs(sim);
  if (!preserveFocus) {
    renderInputPanel(sim);
  } else {
    updateLiveInPlaceMetrics(sim);
  }
  renderReplay(sim);
  renderHistory();
}

function renderTabs(sim) {
  const statuses = getTabStatuses(sim);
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

function renderInputPanel(sim) {
  const el = document.getElementById('input-panel');

  if (activeTab === 0) {
    el.innerHTML = `
      <p class="stage-intro">Pick the real Walloon / Ipswich store and role you are applying for, plus how you answer the portal's setup questions.</p>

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
        <label class="field-label" for="sel-dept">Department / Job Title Applied For</label>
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
            <input type="radio" name="transportAnswer" id="opt-transport-yes" value="yes-public-transport" ${input.transportAnswer === 'yes-public-transport' ? 'checked' : ''} />
            <span>
              <span class="option-title">Yes (backed by Walloon T1 train / walking)</span>
              <span class="option-desc">Clears ATS filter truthfully when your shift hours fit the train timetable.</span>
            </span>
          </label>
          <label class="option-item ${input.transportAnswer === 'no-no-car' ? 'risk' : ''}">
            <input type="radio" name="transportAnswer" id="opt-transport-no" value="no-no-car" ${input.transportAnswer === 'no-no-car' ? 'checked' : ''} />
            <span>
              <span class="option-title">No (clicked No because I have no car/license)</span>
              <span class="option-desc">Triggers an instant automated portal knockout.</span>
            </span>
          </label>
        </div>
      </div>

      ${
        sim.store.agePolicy.juniorListingRequired
          ? `
        <div class="field-group">
          <span class="field-label">ALDI Job Ad Selected</span>
          <div class="option-list">
            <label class="option-item ${input.aldiListingType === 'junior' ? 'selected' : ''}">
              <input type="radio" name="aldiListingType" value="junior" ${input.aldiListingType === 'junior' ? 'checked' : ''} />
              <span><span class="option-title">Junior Store Assistant (Under-18)</span></span>
            </label>
            <label class="option-item ${input.aldiListingType === 'adult' ? 'risk' : ''}">
              <input type="radio" name="aldiListingType" value="adult" ${input.aldiListingType === 'adult' ? 'checked' : ''} />
              <span><span class="option-title">Standard Store Assistant (Adult flat rate)</span></span>
            </label>
          </div>
        </div>
      `
          : ''
      }

      ${
        sim.store.id !== 'iga-walloon'
          ? `
        <div class="field-group">
          <label class="field-label" for="sel-timing">When Are You Applying?</label>
          <select id="sel-timing">
            <option value="day-1-live" ${input.postingTiming === 'day-1-live' ? 'selected' : ''}>Day 1 of a live store job ad (fresh shortlist)</option>
            <option value="day-12-late" ${input.postingTiming === 'day-12-late' ? 'selected' : ''}>Day 12 of an old ad (shortlist nearly full)</option>
            <option value="cold-eoi" ${input.postingTiming === 'cold-eoi' ? 'selected' : ''}>General Expression of Interest (EOI) talent pool</option>
          </select>
        </div>
      `
          : ''
      }

      <div class="field-group">
        <span class="field-label">Real-Life Practical Details</span>
        <div class="option-list">
          <label class="option-item ${input.hasWorkRights ? 'selected' : ''}">
            <input type="checkbox" id="chk-workrights" ${input.hasWorkRights ? 'checked' : ''} />
            <span><span class="option-title">Valid Australian working rights</span></span>
          </label>
          <label class="option-item ${input.voicemailEnabled ? 'selected' : ''}">
            <input type="checkbox" id="chk-voicemail" ${input.voicemailEnabled ? 'checked' : ''} />
            <span>
              <span class="option-title">Polite voicemail enabled on my mobile (for school-hour callbacks)</span>
              <span class="option-desc">Managers often call once at 1–2 PM while you are in class.</span>
            </span>
          </label>
          ${
            sim.store.id !== 'iga-walloon'
              ? `
            <label class="option-item ${input.quietHourFollowUp ? 'selected' : ''}">
              <input type="checkbox" id="chk-followup" ${input.quietHourFollowUp ? 'checked' : ''} />
              <span>
                <span class="option-title">Visit the store during quiet hours (Tue–Wed 10am–2pm) with online Application ID</span>
                <span class="option-desc">Can rescue a borderline Talent Pool ranking (#3 → callback list).</span>
              </span>
            </label>
          `
              : ''
          }
          <label class="option-item ${input.hasLiftForOffHours ? 'selected' : ''}">
            <input type="checkbox" id="chk-lift" ${input.hasLiftForOffHours ? 'checked' : ''} />
            <span><span class="option-title">I have a guaranteed family car lift for 5am opens / midnight closes</span></span>
          </label>
        </div>
      </div>
    `;
  } else if (activeTab === 1) {
    el.innerHTML = `
      <p class="stage-intro">
        Paste or edit <strong>your actual resume text</strong> below. The simulator parses your raw words—just like an ATS and a busy Store Manager doing a 10-second scan.
      </p>

      <div class="sample-actions">
        <button type="button" class="btn btn-sm" id="btn-cv-strong">Load Strong Walloon 17yo CV</button>
        <button type="button" class="btn btn-sm" id="btn-cv-weak">Load Rookie Mistake CV</button>
        <button type="button" class="btn btn-sm" id="btn-cv-clear">Clear &amp; Paste My Own</button>
      </div>

      <div class="field-group">
        <label class="field-label" for="resume-textarea">Raw Resume Text</label>
        <textarea id="resume-textarea" class="resume-editor" placeholder="Paste your actual resume text here...">${esc(input.resumeText)}</textarea>
      </div>

      <div class="parser-box" id="resume-parser-live">
        ${renderResumeParserHtml(sim.resume)}
      </div>
    `;
  } else if (activeTab === 2) {
    el.innerHTML = `
      <p class="stage-intro">
        Set your <strong>real weekly availability clock times</strong>. Every ticked day is tested against Walloon Station's real hourly T1 train times (<code>:13</code> outbound to Ipswich, <code>:34 → :47</code> back to Walloon) and store peak demand.
      </p>

      <div class="field-group">
        <label class="option-item ${input.schoolHolidaysAvailable ? 'selected' : ''}">
          <input type="checkbox" id="chk-holidays" ${input.schoolHolidaysAvailable ? 'checked' : ''} />
          <span>
            <span class="option-title">Available full weekdays during Queensland school holidays</span>
            <span class="option-desc">Major advantage for casual junior rosters.</span>
          </span>
        </label>
      </div>

      <div class="shift-rows">
        ${input.shifts
          .map((shift, idx) => {
            const simShift = sim.timetable.results.find((r) => r.id === shift.id);
            const cls = shift.enabled && simShift ? simShift.status : '';
            return `
              <div class="shift-row ${cls}">
                <div class="shift-top">
                  <label class="shift-day-toggle">
                    <input type="checkbox" class="shift-enable" data-idx="${idx}" id="shift-en-${shift.id}" ${shift.enabled ? 'checked' : ''} />
                    <span>${shift.day}</span>
                  </label>
                  <div class="shift-times">
                    <input type="time" class="shift-start" data-idx="${idx}" id="shift-start-${shift.id}" value="${shift.start}" ${shift.enabled ? '' : 'disabled'} />
                    <span>to</span>
                    <input type="time" class="shift-end" data-idx="${idx}" id="shift-end-${shift.id}" value="${shift.end}" ${shift.enabled ? '' : 'disabled'} />
                  </div>
                </div>
                ${
                  shift.enabled && simShift
                    ? `<p class="shift-commute-note">[${simShift.status}] ${esc(simShift.summary)}</p>`
                    : ''
                }
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  } else {
    // Tab 3: Portal-Specific Answers
    if (sim.store.assessmentType === 'sapia') {
      el.innerHTML = `
        <p class="stage-intro">
          <strong>${esc(sim.store.brand)}</strong> sends a <strong>Sapia.ai</strong> written chat interview right after you apply (48-hour expiry). Type your actual responses to these 3 behavioural prompts—scored live on STAR depth, HEXACO retail traits, word count (50–150w), and AI-buzzword detection.
        </p>

        <div class="field-group">
          <label class="option-item ${input.completedSapiaIn48h ? 'selected' : 'risk'}">
            <input type="checkbox" id="chk-sapia-48h" ${input.completedSapiaIn48h ? 'checked' : ''} />
            <span>
              <span class="option-title">Completed Sapia chat link within the 48-hour deadline</span>
              <span class="option-desc">Uncheck to simulate missing the email in your spam folder.</span>
            </span>
          </label>
        </div>

        <div class="sample-actions">
          <button type="button" class="btn btn-sm" id="btn-sapia-strong">Load Strong 17yo Answers</button>
          <button type="button" class="btn btn-sm" id="btn-sapia-weak">Load Short Generic Answers</button>
          <button type="button" class="btn btn-sm" id="btn-sapia-ai">Load AI-Pasted Answers (Flagged)</button>
          <button type="button" class="btn btn-sm" id="btn-sapia-clear">Clear &amp; Type My Own</button>
        </div>

        ${SAPIA_QUESTIONS.map((q) => {
          const evalQ = sim.sapia?.perQuestion.find((p) => p.questionId === q.id);
          const badgeCls = evalQ ? evalQ.status : 'WARN';
          const wc = evalQ ? evalQ.wordCount : 0;
          return `
            <div class="sapia-q-card">
              <div class="sapia-q-head">
                <span class="sapia-q-label">${esc(q.label)}</span>
                <span class="pill ${badgeCls}" id="sapia-badge-${q.id}">${wc}w · ${badgeCls}</span>
              </div>
              <p class="sapia-q-prompt">"${esc(q.prompt)}"</p>
              <textarea class="sapia-editor sapia-q-input" id="sapia-in-${q.id}" data-qid="${q.id}" placeholder="Write 50–150 words about ONE real moment from school, sport, volunteering, or home...">${esc(input.sapiaAnswers[q.id] || '')}</textarea>
              <div class="pill-row" id="sapia-notes-${q.id}">
                ${
                  evalQ && evalQ.notes.length
                    ? evalQ.notes.map((n) => `<span class="pill ${evalQ.status}">${esc(n)}</span>`).join('')
                    : `<span class="pill PASS">Natural voice · Real event · Clear "I" action · Outcome</span>`
                }
              </div>
            </div>
          `;
        }).join('')}
      `;
    } else if (sim.store.assessmentType === 'coles-eoi') {
      el.innerHTML = `
        <p class="stage-intro"><strong>Coles</strong> matches candidates directly from your Expression of Interest (EOI) into an onsite <strong>walkaround group interview</strong>.</p>
        <div class="option-list">
          <label class="option-item ${input.colesMultiStore ? 'selected' : ''}">
            <input type="checkbox" id="chk-coles-multi" ${input.colesMultiStore ? 'checked' : ''} />
            <span>
              <span class="option-title">Select BOTH Coles Riverlink and Coles Redbank Plaza in EOI</span>
              <span class="option-desc">Both sit on the $0.50 Ipswich rail line—doubles matchability without a car.</span>
            </span>
          </label>
        </div>
      `;
    } else if (sim.store.assessmentType === 'direct-drop') {
      el.innerHTML = `
        <p class="stage-intro"><strong>IGA Walloon (2 Queen St)</strong> skips corporate AI portals—timing your in-person walk-in decides whether the Store Manager sees your resume.</p>
        <div class="option-list">
          <label class="option-item ${input.igaDropTiming === 'quiet-midweek' ? 'selected' : ''}">
            <input type="radio" name="igaDropTiming" value="quiet-midweek" ${input.igaDropTiming === 'quiet-midweek' ? 'checked' : ''} />
            <span>
              <span class="option-title">Walk in Tue–Wed 10:00 AM – 2:00 PM (quiet hours) &amp; ask for Store Manager</span>
              <span class="option-desc">Hands your 1-page resume straight to the decision-maker.</span>
            </span>
          </label>
          <label class="option-item ${input.igaDropTiming === 'online-only' ? 'risk' : ''}">
            <input type="radio" name="igaDropTiming" value="online-only" ${input.igaDropTiming === 'online-only' ? 'checked' : ''} />
            <span><span class="option-title">Wait online without walking in locally</span></span>
          </label>
          <label class="option-item ${input.igaDropTiming === 'friday-rush' ? 'risk' : ''}">
            <input type="radio" name="igaDropTiming" value="friday-rush" ${input.igaDropTiming === 'friday-rush' ? 'checked' : ''} />
            <span><span class="option-title">Drop resume at the register during Friday 5:15 PM peak rush</span></span>
          </label>
        </div>
      `;
    } else {
      el.innerHTML = `
        <p class="stage-intro"><strong>ALDI</strong> screens Junior Store Assistants via your resume + availability, followed by a short phone/one-way video interview and Store Manager meet.</p>
        <p class="stage-intro">Make sure Step 1 has <strong>Junior Store Assistant</strong> selected and your resume + shift timetable cover peak weekends cleanly.</p>
      `;
    }
  }

  wireInputListeners();
}

function renderResumeParserHtml(resume) {
  return `
    <strong>Live ATS &amp; 10-Second Store Manager Parse (${resume.wordCount} words · Grade: ${resume.grade})</strong>
    <p class="parser-quote">Manager thinks: ${esc(resume.managerMonologue)}</p>
    <div class="pill-row">
      <span class="pill ${resume.hasPhone ? 'PASS' : 'FAIL'}">Mobile: ${resume.hasPhone ? 'Found' : 'Missing'}</span>
      <span class="pill ${resume.hasEmail && !resume.unprofessionalEmail ? 'PASS' : 'WARN'}">Email: ${resume.hasEmail ? (resume.unprofessionalEmail ? 'Casual' : 'Clean') : 'Missing'}</span>
      <span class="pill ${resume.negativeLicenseMatches.length === 0 ? 'PASS' : 'WARN'}">License Trap: ${resume.negativeLicenseMatches.length === 0 ? 'Clean' : 'Flagged'}</span>
      <span class="pill ${resume.hasAvailabilityInResume ? 'PASS' : 'WARN'}">Hours in CV: ${resume.hasAvailabilityInResume ? 'Yes' : 'No'}</span>
      <span class="pill ${resume.hasTransferableProof ? 'PASS' : 'WARN'}">Real Proof: ${resume.hasTransferableProof ? 'Yes' : 'Thin'}</span>
    </div>
  `;
}

function updateLiveInPlaceMetrics(sim) {
  const parserEl = document.getElementById('resume-parser-live');
  if (parserEl) {
    parserEl.innerHTML = renderResumeParserHtml(sim.resume);
  }
  if (sim.sapia && sim.sapia.perQuestion) {
    for (const q of sim.sapia.perQuestion) {
      const badge = document.getElementById(`sapia-badge-${q.questionId}`);
      if (badge) {
        badge.className = `pill ${q.status}`;
        badge.textContent = `${q.wordCount}w · ${q.status}`;
      }
      const notes = document.getElementById(`sapia-notes-${q.questionId}`);
      if (notes) {
        notes.innerHTML = q.notes.length
          ? q.notes.map((n) => `<span class="pill ${q.status}">${esc(n)}</span>`).join('')
          : `<span class="pill PASS">Natural voice · Real event · Clear "I" action · Outcome</span>`;
      }
    }
  }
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

  const selTiming = document.getElementById('sel-timing');
  if (selTiming) selTiming.addEventListener('change', (e) => { input.postingTiming = e.target.value; renderAll(); });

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
  bindCheck('chk-coles-multi', 'colesMultiStore');

  // Raw resume textarea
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
  bindBtn('btn-cv-strong', () => { input.resumeText = SAMPLE_RESUMES.strongWalloon17; renderAll(); });
  bindBtn('btn-cv-weak', () => { input.resumeText = SAMPLE_RESUMES.weakMistake17; renderAll(); });
  bindBtn('btn-cv-clear', () => { input.resumeText = ''; renderAll(); });

  // Shift clock inputs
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

  // Sapia textareas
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

function renderReplay(sim) {
  const banner = document.getElementById('outcome-banner');
  const badgeText =
    sim.outcome === 'INTERVIEW_INVITE'
      ? 'OUTCOME: INTERVIEW INVITE'
      : sim.outcome === 'GHOSTED_IN_POOL'
      ? 'OUTCOME: GHOSTED / STUCK IN POOL'
      : 'OUTCOME: AUTO-REJECTED';

  banner.className = `verdict-card ${sim.outcome}`;
  banner.innerHTML = `
    <span class="verdict-badge">${badgeText}</span>
    <h2 class="verdict-headline">${esc(sim.outcomeTitle)}</h2>
    <p class="verdict-summary">${esc(sim.outcomeNarrative)}</p>
  `;

  const msgBox = document.getElementById('simulated-msg-box');
  msgBox.innerHTML = `
    <p class="sim-msg-label">Simulated Message / Result You Receive</p>
    <pre class="sim-msg-bubble">${esc(sim.simulatedMessage)}</pre>
  `;

  const tl = document.getElementById('timeline-container');
  tl.innerHTML = `
    <h3 class="section-subhead">14-Day Event Replay — How It Actually Went</h3>
    <ol class="timeline">
      ${sim.events
        .map(
          (ev) => `
        <li class="timeline-event ${ev.status}">
          <div class="event-meta">
            <span class="event-time">${esc(ev.time)}</span>
            <span class="event-actor">${esc(ev.actor)} · ${ev.status}</span>
          </div>
          <h4 class="event-headline">${esc(ev.headline)}</h4>
          <p class="event-narrative">${esc(ev.narrative)}</p>
          ${ev.evidence ? `<div class="event-evidence">${esc(ev.evidence)}</div>` : ''}
          ${ev.fix ? `<div class="event-fix"><strong>What changes this:</strong> ${esc(ev.fix)}</div>` : ''}
        </li>
      `
        )
        .join('')}
    </ol>
  `;

  const qEl = document.getElementById('queue-container');
  if (!sim.queueRanking) {
    qEl.innerHTML = `
      <h3 class="section-subhead">Store Manager Shortlist Queue</h3>
      <p class="stage-intro">Your application was stopped before reaching the Store Manager's shortlist queue. Fix the red blocked event above and re-run.</p>
    `;
  } else {
    qEl.innerHTML = `
      <h3 class="section-subhead">Inside ${esc(sim.store.name)}'s Shortlist Queue (Cut-off: Top ${sim.queueRanking.shortlistCutoff})</h3>
      <div class="queue-list">
        ${sim.queueRanking.rankedPool
          .map(
            (cand, idx) => `
          <div class="queue-row ${cand.isUser ? 'is-user' : ''}">
            <span class="queue-rank">#${idx + 1}</span>
            <div class="queue-info">
              <span>${esc(cand.label)}</span>
              <span class="queue-sub">${esc(cand.wageBand)} · ${esc(cand.availabilityNote)}</span>
            </div>
            <span class="queue-pts">${cand.rosterScore} pts</span>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  }
}

function renderHistory() {
  const tbody = document.getElementById('history-tbody');
  if (runHistory.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5">Press <strong>Run 14-Day Simulation</strong> to record a run, then tweak your resume, shift hours, or answers to compare before vs. after.</td></tr>`;
    return;
  }

  tbody.innerHTML = runHistory
    .map(
      (r) => `
      <tr>
        <td><strong>Run #${r.runNum}</strong>${r.label ? `<br /><span class="queue-sub">${esc(r.label)}</span>` : ''}</td>
        <td><strong>${esc(r.storeName)}</strong><br /><span class="queue-sub">${esc(r.deptLabel)}</span></td>
        <td><span class="verdict-pill ${r.outcome}">${r.outcome.replace(/_/g, ' ')}</span></td>
        <td>${esc(r.turningPoint)}</td>
        <td>${esc(r.rankText)}</td>
      </tr>
    `
    )
    .join('');
}

function wireGlobalButtons() {
  document.getElementById('btn-run-sim').addEventListener('click', () => {
    const sim = runHiringSimulation(input);
    logRun(sim);
    renderAll();
  });

  document.getElementById('btn-clear-history').addEventListener('click', () => {
    runHistory = [];
    renderHistory();
  });

  const applyPreset = (label, patchFn, tab = 0) => {
    input = createDefaultSimInput();
    patchFn(input);
    activeTab = tab;
    const sim = runHiringSimulation(input);
    logRun(sim, label);
    renderAll();
  };

  document.getElementById('preset-win-kmart').addEventListener('click', () =>
    applyPreset('Winning Kmart Run', () => {}, 0)
  );

  document.getElementById('preset-win-iga').addEventListener('click', () =>
    applyPreset(
      'Walkable IGA Walloon',
      (s) => {
        s.storeId = 'iga-walloon';
        s.departmentId = 'checkout';
        s.igaDropTiming = 'quiet-midweek';
      },
      3
    )
  );

  document.getElementById('preset-fail-rookie').addEventListener('click', () =>
    applyPreset(
      'Rookie Mistakes',
      (s) => {
        s.storeId = 'woolworths-riverlink';
        s.transportAnswer = 'no-no-car';
        s.resumeText = SAMPLE_RESUMES.weakMistake17;
        s.sapiaAnswers = { ...SAPIA_PRESET_ANSWERS.weak };
      },
      1
    )
  );

  document.getElementById('preset-fail-train').addEventListener('click', () =>
    applyPreset(
      'Walloon Train Clash',
      (s) => {
        s.storeId = 'woolworths-riverlink';
        s.departmentId = 'fresh';
        s.shifts = createDefaultShifts().map((sh) =>
          sh.day === 'Sat' ? { ...sh, enabled: true, start: '05:30', end: '13:00' } : sh
        );
      },
      2
    )
  );

  document.getElementById('preset-fail-sapia-ai').addEventListener('click', () =>
    applyPreset(
      'AI-Pasted Sapia',
      (s) => {
        s.storeId = 'kmart-riverlink';
        s.sapiaAnswers = { ...SAPIA_PRESET_ANSWERS.aiPasted };
      },
      3
    )
  );

  document.getElementById('preset-fail-voicemail').addEventListener('click', () =>
    applyPreset(
      'Missed Call (No Voicemail)',
      (s) => {
        s.storeId = 'kmart-riverlink';
        s.voicemailEnabled = false;
      },
      0
    )
  );
}

wireGlobalButtons();
const initialSim = runHiringSimulation(input);
logRun(initialSim, 'Initial Run');
renderAll();
