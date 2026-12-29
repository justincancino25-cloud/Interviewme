import {
  STORES,
  DEPARTMENTS,
  AVAILABILITY_SLOTS,
  RESUME_CHECKLIST,
  SAPIA_PROMPT,
} from './data/walloonRetailData.js';
import {
  createDefaultState,
  runSimulation,
  compareAllWalloonPaths,
  analyzeSapiaResponse,
  getStoreById,
} from './engine/simulatorEngine.js';

const STAGE_LABELS = [
  { id: 0, short: 'Store & Transit' },
  { id: 1, short: 'ATS & Shifts' },
  { id: 2, short: 'Resume Scan' },
  { id: 3, short: 'Portal Screen' },
  { id: 4, short: 'Get Invited' },
];

let state = {
  ...createDefaultState(),
  sapiaText: SAPIA_PROMPT.samples.strong,
};
let activeStage = 0;

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderAll() {
  const sim = runSimulation(state);
  renderTabs(sim);
  renderStageContent(sim);
  renderVerdictAndAudit(sim);
  renderComparisonTable();
}

function renderTabs(sim) {
  const container = document.getElementById('stage-tabs');
  container.innerHTML = STAGE_LABELS.map((tab, idx) => {
    const gate = sim.gates[idx];
    const isActive = idx === activeStage;
    return `
      <button
        type="button"
        id="tab-stage-${idx}"
        class="step-tab ${isActive ? 'active' : ''}"
        aria-current="${isActive ? 'step' : 'false'}"
        data-stage="${idx}"
      >
        <span class="step-tab-top">
          <span class="step-num">GATE ${idx + 1}</span>
          <span class="status-dot ${gate.status}" title="${gate.status}"></span>
        </span>
        <span class="step-name">${escapeHtml(tab.short)}</span>
      </button>
    `;
  }).join('');

  container.querySelectorAll('.step-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeStage = Number(btn.dataset.stage);
      renderAll();
    });
  });
}

function renderStageContent(sim) {
  const container = document.getElementById('stage-content');
  const store = sim.store;
  let bodyHtml = '';

  if (activeStage === 0) {
    bodyHtml = `
      <p class="stage-intro">
        Choose a real retail store reachable from <strong>Walloon, QLD (4306)</strong> without a car, plus the department you apply for. The engine checks real Queensland age laws (17yo), license rules, and Walloon T1 train constraints.
      </p>

      <div class="field-group">
        <label class="field-label" for="select-store">1. Real Local Retail Store</label>
        <span class="field-hint">Every option below is an actual store on the Walloon → Ipswich rail corridor or walking distance in Walloon.</span>
        <select id="select-store">
          ${STORES.map(
            (s) =>
              `<option value="${s.id}" ${s.id === state.storeId ? 'selected' : ''}>${escapeHtml(s.name)} — ${escapeHtml(s.hub)} (${s.commute.durationMinutes} min · $${s.commute.fareAud.toFixed(2)})</option>`
          ).join('')}
        </select>
      </div>

      <div class="field-group">
        <label class="field-label" for="select-department">2. Department / Role Applied For</label>
        <span class="field-hint">Try selecting Tobacco Counter, Bottle Shop, Delivery Driver, or Late Nightfill to test real automatic rejections.</span>
        <select id="select-department">
          ${DEPARTMENTS.map(
            (d) =>
              `<option value="${d.id}" ${d.id === state.departmentId ? 'selected' : ''}>${escapeHtml(d.label)}</option>`
          ).join('')}
        </select>
      </div>

      <div class="field-group">
        <span class="field-label">3. Eligibility &amp; Off-Hours Lift Check</span>
        <div class="option-list">
          <label class="option-item ${state.hasWorkRights ? 'selected' : ''}">
            <input type="checkbox" id="chk-work-rights" ${state.hasWorkRights ? 'checked' : ''} />
            <span class="option-content">
              <span class="option-title">Valid Australian working rights (Citizen, PR, or work-permitted visa)</span>
              <span class="option-desc">Verified via birth certificate, passport, or VEVO during onboarding.</span>
            </span>
          </label>
          <label class="option-item ${state.hasConfirmedLiftForOffHours ? 'selected' : ''}">
            <input type="checkbox" id="chk-lift" ${state.hasConfirmedLiftForOffHours ? 'checked' : ''} />
            <span class="option-content">
              <span class="option-title">I have a guaranteed parent/family car lift for 5:00 AM opens or midnight finishes</span>
              <span class="option-desc">Leave unchecked if you rely strictly on walking or Walloon Station's hourly T1 train.</span>
            </span>
          </label>
        </div>
      </div>
    `;
  } else if (activeStage === 1) {
    bodyHtml = `
      <p class="stage-intro">
        This stage replicates the exact online knockout questions and availability matrix that silently filter out most 17-year-old applicants before a human ever reads their name.
      </p>

      <div class="field-group">
        <span class="field-label">1. Portal Question: "Do you have reliable transport to get to your shifts?"</span>
        <div class="option-list">
          <label class="option-item ${state.transportAnswer === 'yes-public-transport' ? 'selected' : ''}">
            <input type="radio" name="transportAnswer" id="radio-transport-yes" value="yes-public-transport" ${state.transportAnswer === 'yes-public-transport' ? 'checked' : ''} />
            <span class="option-content">
              <span class="option-title">Yes — backed by Walloon Station T1 train ($0.50) / walking to IGA Walloon</span>
              <span class="option-desc">Truthful answer when your selected shift windows match train or walking hours.</span>
            </span>
          </label>
          <label class="option-item ${state.transportAnswer === 'no-no-car' ? 'risk' : ''}">
            <input type="radio" name="transportAnswer" id="radio-transport-no" value="no-no-car" ${state.transportAnswer === 'no-no-car' ? 'checked' : ''} />
            <span class="option-content">
              <span class="option-title">No — I clicked "No" because I don't have a driver's license or car yet</span>
              <span class="option-desc">Common 17-year-old mistake that triggers an instant automatic ATS rejection.</span>
            </span>
          </label>
        </div>
      </div>

      ${
        store.agePolicy.juniorListingRequired
          ? `
        <div class="field-group">
          <span class="field-label">ALDI Specific Check: Which ALDI job ad did you apply to?</span>
          <div class="option-list">
            <label class="option-item ${state.aldiListingType === 'junior' ? 'selected' : ''}">
              <input type="radio" name="aldiListingType" id="radio-aldi-junior" value="junior" ${state.aldiListingType === 'junior' ? 'checked' : ''} />
              <span class="option-content">
                <span class="option-title">Junior Store Assistant (Under-18 pipeline)</span>
                <span class="option-desc">Designed for teens; allows parent/guardian support under 18.</span>
              </span>
            </label>
            <label class="option-item ${state.aldiListingType === 'adult' ? 'risk' : ''}">
              <input type="radio" name="aldiListingType" id="radio-aldi-adult" value="adult" ${state.aldiListingType === 'adult' ? 'checked' : ''} />
              <span class="option-content">
                <span class="option-title">Standard Store Assistant (Adult flat-rate listing)</span>
                <span class="option-desc">Screens for full adult-tier availability and responsibilities.</span>
              </span>
            </label>
          </div>
        </div>
      `
          : ''
      }

      ${
        store.id !== 'iga-walloon' && store.assessmentType !== 'coles-eoi'
          ? `
        <div class="field-group">
          <span class="field-label">2. Application Channel Strategy</span>
          <div class="option-list">
            <label class="option-item ${state.applicationChannel === 'live-vacancy' ? 'selected' : ''}">
              <input type="radio" name="applicationChannel" id="radio-channel-live" value="live-vacancy" ${state.applicationChannel === 'live-vacancy' ? 'checked' : ''} />
              <span class="option-content">
                <span class="option-title">Apply to active store vacancies first (plus EOI as backup)</span>
                <span class="option-desc">Routes straight into a store manager's active shortlist.</span>
              </span>
            </label>
            <label class="option-item ${state.applicationChannel === 'eoi-only' ? 'risk' : ''}">
              <input type="radio" name="applicationChannel" id="radio-channel-eoi" value="eoi-only" ${state.applicationChannel === 'eoi-only' ? 'checked' : ''} />
              <span class="option-content">
                <span class="option-title">Join general Talent Community / EOI only and wait</span>
                <span class="option-desc">Often sits untouched until seasonal hiring opens.</span>
              </span>
            </label>
          </div>
        </div>
      `
          : ''
      }

      <div class="field-group">
        <span class="field-label">3. Your 7-Day Availability Matrix</span>
        <span class="field-hint">Tick the shift windows you honestly enter on the online portal. Peak retail blocks + train-safe hours are checked live.</span>
        <div class="option-list">
          ${AVAILABILITY_SLOTS.map((slot) => {
            const checked = state.availability.includes(slot.id);
            const itemClass = checked ? (slot.trainSafe ? 'selected' : 'risk') : '';
            return `
              <label class="option-item ${itemClass}">
                <input type="checkbox" class="chk-avail" id="avail-${slot.id}" value="${slot.id}" ${checked ? 'checked' : ''} />
                <span class="option-content">
                  <span class="option-title">${escapeHtml(slot.label)}</span>
                  <span class="option-desc">${escapeHtml(slot.detail)}</span>
                </span>
              </label>
            `;
          }).join('')}
        </div>
      </div>
    `;
  } else if (activeStage === 2) {
    bodyHtml = `
      <p class="stage-intro">
        Retail store managers spend roughly 10 seconds scanning a first-job resume. Toggle each real element below to simulate what gets a 17-year-old from Walloon shortlisted versus skipped.
      </p>

      <div class="field-group">
        <span class="field-label">1-Page Walloon First-Job Resume Audit</span>
        <div class="option-list">
          ${RESUME_CHECKLIST.map((item) => {
            const checked = Boolean(state.resumeChecks[item.id]);
            return `
              <label class="option-item ${checked ? 'selected' : ''}">
                <input type="checkbox" class="chk-resume" id="resume-${item.id}" value="${item.id}" ${checked ? 'checked' : ''} />
                <span class="option-content">
                  <span class="option-title">${escapeHtml(item.label)}</span>
                  <span class="option-desc">${escapeHtml(item.why)}</span>
                </span>
              </label>
            `;
          }).join('')}
        </div>
      </div>
    `;
  } else if (activeStage === 3) {
    if (store.assessmentType === 'sapia') {
      const analysis = analyzeSapiaResponse(state.sapiaText);
      const wcStatus =
        analysis.wordCount === 0 || analysis.wordCount < 45
          ? 'FAIL'
          : analysis.wordCount > 180
          ? 'WARN'
          : 'PASS';

      bodyHtml = `
        <p class="stage-intro">
          <strong>${escapeHtml(store.brand)}</strong> uses <strong>Sapia.ai</strong> for its online interactive chat interview (5 written behavioural questions, untimed, 48-hour deadline). Type your own real answer below—or load the sample presets to see how the rubric responds.
        </p>

        <div class="sapia-prompt-box">
          <p class="sapia-prompt-q">Simulated Sapia Prompt: "${escapeHtml(SAPIA_PROMPT.question)}"</p>
          <ul class="sapia-rules">
            ${SAPIA_PROMPT.officialRules.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
          </ul>
        </div>

        <div class="sample-actions">
          <button type="button" class="btn btn-sm" id="btn-sample-strong">Load Strong 17yo Answer</button>
          <button type="button" class="btn btn-sm" id="btn-sample-weak">Load Weak Generic Answer</button>
          <button type="button" class="btn btn-sm" id="btn-sample-ai">Load AI-Buzzword Answer (Flagged)</button>
          <button type="button" class="btn btn-sm" id="btn-sample-clear">Clear &amp; Write Your Own</button>
        </div>

        <div class="field-group">
          <label class="field-label" for="sapia-textarea">Your Written Chat Interview Response</label>
          <textarea id="sapia-textarea" placeholder="Write a 50–150 word real example from school, sport, volunteering, or home...">${escapeHtml(state.sapiaText)}</textarea>
          <div class="word-meter">
            <span>Word count: <strong id="sapia-word-count">${analysis.wordCount}</strong> (target: 50–150 words)</span>
            <span>AI buzzwords: <strong>${analysis.matchedBuzzwords.length}</strong></span>
          </div>
          <div class="rubric-pills">
            <span class="rubric-pill ${wcStatus}">Length: ${analysis.wordCount}w</span>
            <span class="rubric-pill ${analysis.matchedBuzzwords.length === 0 ? 'PASS' : 'FAIL'}">Human Voice</span>
            <span class="rubric-pill ${analysis.hasSpecificEvent && !analysis.genericOnly ? 'PASS' : 'FAIL'}">Real Event (S)</span>
            <span class="rubric-pill ${analysis.hasPersonalAction ? 'PASS' : 'WARN'}">"I" Action (A)</span>
            <span class="rubric-pill ${analysis.hasResult ? 'PASS' : 'WARN'}">Outcome (R)</span>
          </div>
        </div>
      `;
    } else if (store.assessmentType === 'coles-eoi') {
      bodyHtml = `
        <p class="stage-intro">
          <strong>Coles</strong> recruits Store Team Members via its <strong>Expression of Interest (EOI)</strong> Talent Pool and matches candidates based on official "matchability" before inviting them to an onsite <strong>walkaround group interview</strong> (up to 3 candidates).
        </p>

        <div class="field-group">
          <span class="field-label">Coles EOI Matchability &amp; Walkaround Simulation</span>
          <div class="option-list">
            <label class="option-item ${state.colesMultiStore ? 'selected' : ''}">
              <input type="checkbox" id="chk-coles-multi" ${state.colesMultiStore ? 'checked' : ''} />
              <span class="option-content">
                <span class="option-title">Select BOTH Coles Riverlink AND Coles Redbank Plaza in EOI</span>
                <span class="option-desc">Both sit directly on the $0.50 Ipswich train line—doubling matchability without needing a car.</span>
              </span>
            </label>
            <label class="option-item ${state.colesWalkaroundReady ? 'selected' : ''}">
              <input type="checkbox" id="chk-coles-walkaround" ${state.colesWalkaroundReady ? 'checked' : ''} />
              <span class="option-content">
                <span class="option-title">Prepared for Coles onsite walkaround interview (neat shoes, 2 short teamwork stories)</span>
                <span class="option-desc">Coles previews store duties on the shop floor with up to 3 candidates at once.</span>
              </span>
            </label>
          </div>
        </div>
      `;
    } else if (store.assessmentType === 'aldi-video') {
      bodyHtml = `
        <p class="stage-intro">
          <strong>ALDI</strong> screens Junior Store Assistants via a recruiter resume check followed by a short phone or one-way recorded <strong>video interview</strong> before inviting candidates to meet the Store Manager.
        </p>

        <div class="field-group">
          <span class="field-label">ALDI Phone / Video Screen Readiness</span>
          <div class="option-list">
            <label class="option-item ${state.aldiVideoReady ? 'selected' : ''}">
              <input type="checkbox" id="chk-aldi-video" ${state.aldiVideoReady ? 'checked' : ''} />
              <span class="option-content">
                <span class="option-title">Rehearsed crisp 60-second answers on fast pace, multitasking, and Walloon train punctuality</span>
                <span class="option-desc">ALDI looks for high energy, efficiency, and willingness to switch between registers and stock quickly.</span>
              </span>
            </label>
          </div>
        </div>
      `;
    } else {
      bodyHtml = `
        <p class="stage-intro">
          <strong>IGA Walloon (2 Queen St)</strong> is an independent local supermarket right in Walloon. Instead of a corporate Sapia queue, <em>how and when</em> you introduce yourself to the Store Manager decides whether you get interviewed.
        </p>

        <div class="field-group">
          <span class="field-label">Choose Your IGA Walloon Application Move</span>
          <div class="option-list">
            <label class="option-item ${state.igaDropTiming === 'quiet-midweek' ? 'selected' : ''}">
              <input type="radio" name="igaDropTiming" id="radio-iga-quiet" value="quiet-midweek" ${state.igaDropTiming === 'quiet-midweek' ? 'checked' : ''} />
              <span class="option-content">
                <span class="option-title">Walk in Tue–Wed 10:00 AM – 2:00 PM (quiet hours), dressed neatly, ask for Store Manager</span>
                <span class="option-desc">Say: "Hi, I'm 17, I live locally in Walloon so I can walk here for shifts—are you taking resumes for junior checkout or stocking?"</span>
              </span>
            </label>
            <label class="option-item ${state.igaDropTiming === 'online-only' ? 'risk' : ''}">
              <input type="radio" name="igaDropTiming" id="radio-iga-online" value="online-only" ${state.igaDropTiming === 'online-only' ? 'checked' : ''} />
              <span class="option-content">
                <span class="option-title">Only wait for an online Seek/Indeed listing without ever visiting</span>
                <span class="option-desc">Many local IGAs fill junior casual spots from walk-in resumes before paying for a job ad.</span>
              </span>
            </label>
            <label class="option-item ${state.igaDropTiming === 'friday-rush' ? 'risk' : ''}">
              <input type="radio" name="igaDropTiming" id="radio-iga-rush" value="friday-rush" ${state.igaDropTiming === 'friday-rush' ? 'checked' : ''} />
              <span class="option-content">
                <span class="option-title">Drop resume at the register during Friday 5:00 PM / Saturday rush</span>
                <span class="option-desc">Managers are slammed during peak trade—resumes dropped then usually get buried.</span>
              </span>
            </label>
          </div>
        </div>
      `;
    }
  } else {
    bodyHtml = `
      <p class="stage-intro">
        Passing online filters is only half the game—many qualified 17-year-olds still miss interviews because of unanswered callbacks, expired 48-hour links, or sitting passively in a talent pool.
      </p>

      <div class="field-group">
        <span class="field-label">Post-Application Conversion Moves</span>
        <div class="option-list">
          <label class="option-item ${state.voicemailReady ? 'selected' : ''}">
            <input type="checkbox" id="chk-voicemail" ${state.voicemailReady ? 'checked' : ''} />
            <span class="option-content">
              <span class="option-title">Polite phone voicemail enabled + check email &amp; spam daily (for 48h Sapia invites)</span>
              <span class="option-desc">Store managers frequently call once during school hours—a clear voicemail lets them leave an interview callback number.</span>
            </span>
          </label>
          ${
            store.id !== 'iga-walloon'
              ? `
            <label class="option-item ${state.followUpInStore ? 'selected' : ''}">
              <input type="checkbox" id="chk-followup" ${state.followUpInStore ? 'checked' : ''} />
              <span class="option-content">
                <span class="option-title">Quiet-hour in-store follow-up with 1-page resume + Online Application Reference #</span>
                <span class="option-desc">After submitting online, visit Riverlink/Booval Tue–Wed quiet hours (or ~3:45 PM) so the duty manager can pull your profile out of the pool.</span>
              </span>
            </label>
          `
              : ''
          }
        </div>
      </div>

      <div class="sapia-prompt-box">
        <p class="sapia-prompt-q">Recommended Weekly Walloon Action Plan (No Car Required)</p>
        <ul class="sapia-rules">
          <li><strong>Day 1 (Walloon):</strong> Walk into <strong>IGA Walloon</strong> (2 Queen St) Tue–Wed 10am–2pm with a 1-page resume.</li>
          <li><strong>Day 1–2 (Online — Riverlink):</strong> Apply simultaneously to <strong>Kmart</strong>, <strong>Target</strong>, <strong>Woolworths</strong>, <strong>Coles EOI</strong> (Riverlink + Redbank), and <strong>ALDI Junior Store Assistant</strong>.</li>
          <li><strong>Within 24 hours of Sapia email:</strong> Complete Sapia chat answers in your own 50–150 word STAR voice (never copy-paste AI text).</li>
          <li><strong>Day 4–5 ($1.00 return train):</strong> Catch the 13-min T1 train from Walloon Station to Ipswich, walk to Riverlink during quiet afternoon hours, and introduce yourself cleanly with your online reference numbers.</li>
        </ul>
      </div>
    `;
  }

  const navHtml = `
    <div class="stage-nav">
      <button type="button" class="btn" id="btn-prev-stage" ${activeStage === 0 ? 'disabled' : ''}>← Back</button>
      <span class="meta-chip">Gate ${activeStage + 1} of 5</span>
      <button type="button" class="btn btn-primary" id="btn-next-stage" ${activeStage === 4 ? 'disabled' : ''}>Next Gate →</button>
    </div>
  `;

  container.innerHTML = bodyHtml + navHtml;
  wireStageListeners();
}

function wireStageListeners() {
  const prevBtn = document.getElementById('btn-prev-stage');
  const nextBtn = document.getElementById('btn-next-stage');
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      if (activeStage > 0) {
        activeStage -= 1;
        renderAll();
      }
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (activeStage < 4) {
        activeStage += 1;
        renderAll();
      }
    });
  }

  // Stage 0 controls
  const selectStore = document.getElementById('select-store');
  if (selectStore) {
    selectStore.addEventListener('change', (e) => {
      state.storeId = e.target.value;
      const store = getStoreById(state.storeId);
      if (store.id === 'bws-trap') {
        state.departmentId = 'liquor';
      } else if (state.departmentId === 'liquor') {
        state.departmentId = 'checkout';
      }
      renderAll();
    });
  }

  const selectDept = document.getElementById('select-department');
  if (selectDept) {
    selectDept.addEventListener('change', (e) => {
      state.departmentId = e.target.value;
      renderAll();
    });
  }

  const chkWorkRights = document.getElementById('chk-work-rights');
  if (chkWorkRights) {
    chkWorkRights.addEventListener('change', (e) => {
      state.hasWorkRights = e.target.checked;
      renderAll();
    });
  }

  const chkLift = document.getElementById('chk-lift');
  if (chkLift) {
    chkLift.addEventListener('change', (e) => {
      state.hasConfirmedLiftForOffHours = e.target.checked;
      renderAll();
    });
  }

  // Stage 1 controls
  document.querySelectorAll('input[name="transportAnswer"]').forEach((el) => {
    el.addEventListener('change', (e) => {
      state.transportAnswer = e.target.value;
      renderAll();
    });
  });

  document.querySelectorAll('input[name="aldiListingType"]').forEach((el) => {
    el.addEventListener('change', (e) => {
      state.aldiListingType = e.target.value;
      renderAll();
    });
  });

  document.querySelectorAll('input[name="applicationChannel"]').forEach((el) => {
    el.addEventListener('change', (e) => {
      state.applicationChannel = e.target.value;
      renderAll();
    });
  });

  document.querySelectorAll('.chk-avail').forEach((el) => {
    el.addEventListener('change', () => {
      const checked = Array.from(document.querySelectorAll('.chk-avail:checked')).map((c) => c.value);
      state.availability = checked;
      renderAll();
    });
  });

  // Stage 2 controls
  document.querySelectorAll('.chk-resume').forEach((el) => {
    el.addEventListener('change', (e) => {
      state.resumeChecks[e.target.value] = e.target.checked;
      renderAll();
    });
  });

  // Stage 3 controls (Sapia / Coles / ALDI / IGA)
  const sapiaTextarea = document.getElementById('sapia-textarea');
  if (sapiaTextarea) {
    sapiaTextarea.addEventListener('input', (e) => {
      state.sapiaText = e.target.value;
      // Update live metrics & right panel without destroying textarea focus
      const sim = runSimulation(state);
      renderTabs(sim);
      renderVerdictAndAudit(sim);
      renderComparisonTable();
      const analysis = analyzeSapiaResponse(state.sapiaText);
      const wcEl = document.getElementById('sapia-word-count');
      if (wcEl) wcEl.textContent = String(analysis.wordCount);
      const pillsEl = document.querySelector('.rubric-pills');
      if (pillsEl) {
        const wcStatus =
          analysis.wordCount === 0 || analysis.wordCount < 45
            ? 'FAIL'
            : analysis.wordCount > 180
            ? 'WARN'
            : 'PASS';
        pillsEl.innerHTML = `
          <span class="rubric-pill ${wcStatus}">Length: ${analysis.wordCount}w</span>
          <span class="rubric-pill ${analysis.matchedBuzzwords.length === 0 ? 'PASS' : 'FAIL'}">Human Voice</span>
          <span class="rubric-pill ${analysis.hasSpecificEvent && !analysis.genericOnly ? 'PASS' : 'FAIL'}">Real Event (S)</span>
          <span class="rubric-pill ${analysis.hasPersonalAction ? 'PASS' : 'WARN'}">"I" Action (A)</span>
          <span class="rubric-pill ${analysis.hasResult ? 'PASS' : 'WARN'}">Outcome (R)</span>
        `;
      }
    });
  }

  const bindSampleBtn = (id, text) => {
    const btn = document.getElementById(id);
    if (btn) {
      btn.addEventListener('click', () => {
        state.sapiaText = text;
        renderAll();
      });
    }
  };
  bindSampleBtn('btn-sample-strong', SAPIA_PROMPT.samples.strong);
  bindSampleBtn('btn-sample-weak', SAPIA_PROMPT.samples.weak);
  bindSampleBtn('btn-sample-ai', SAPIA_PROMPT.samples.aiBuzzword);
  bindSampleBtn('btn-sample-clear', '');

  const chkColesMulti = document.getElementById('chk-coles-multi');
  if (chkColesMulti) {
    chkColesMulti.addEventListener('change', (e) => {
      state.colesMultiStore = e.target.checked;
      renderAll();
    });
  }

  const chkColesWalk = document.getElementById('chk-coles-walkaround');
  if (chkColesWalk) {
    chkColesWalk.addEventListener('change', (e) => {
      state.colesWalkaroundReady = e.target.checked;
      renderAll();
    });
  }

  const chkAldiVideo = document.getElementById('chk-aldi-video');
  if (chkAldiVideo) {
    chkAldiVideo.addEventListener('change', (e) => {
      state.aldiVideoReady = e.target.checked;
      renderAll();
    });
  }

  document.querySelectorAll('input[name="igaDropTiming"]').forEach((el) => {
    el.addEventListener('change', (e) => {
      state.igaDropTiming = e.target.value;
      renderAll();
    });
  });

  // Stage 4 controls
  const chkVoicemail = document.getElementById('chk-voicemail');
  if (chkVoicemail) {
    chkVoicemail.addEventListener('change', (e) => {
      state.voicemailReady = e.target.checked;
      renderAll();
    });
  }

  const chkFollowup = document.getElementById('chk-followup');
  if (chkFollowup) {
    chkFollowup.addEventListener('change', (e) => {
      state.followUpInStore = e.target.checked;
      renderAll();
    });
  }
}

function renderVerdictAndAudit(sim) {
  const verdictEl = document.getElementById('verdict-banner');
  const verdictLabel =
    sim.verdict === 'INTERVIEW_READY'
      ? 'INTERVIEW-READY'
      : sim.verdict === 'TALENT_POOL_HOLD'
      ? 'TALENT POOL HOLD'
      : 'AUTO-REJECTED';

  verdictEl.className = `verdict-card ${sim.verdict}`;
  verdictEl.innerHTML = `
    <span class="verdict-badge">${verdictLabel}</span>
    <h2 class="verdict-headline">${escapeHtml(sim.verdictHeadline)}</h2>
    <p class="verdict-summary">${escapeHtml(sim.verdictSummary)}</p>
  `;

  const intelEl = document.getElementById('store-intel');
  const store = sim.store;
  intelEl.innerHTML = `
    <h3 class="panel-title">${escapeHtml(store.name)}</h3>
    <div class="intel-meta">
      <span class="meta-chip">${escapeHtml(store.hub)}</span>
      <span class="meta-chip">${store.commute.durationMinutes} min · $${store.commute.fareAud.toFixed(2)}</span>
      <span class="meta-chip"><a href="${escapeHtml(store.portalUrl)}" target="_blank" rel="noopener noreferrer">Official Portal ↗</a></span>
    </div>
    <ul class="route-list">
      ${store.commute.routeSteps.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}
      <li><strong>Why it fits:</strong> ${escapeHtml(store.whyGoodForWalloon17)}</li>
    </ul>
  `;

  const auditEl = document.getElementById('gate-audit');
  auditEl.innerHTML = sim.gates
    .map(
      (gate) => `
      <div class="gate-block">
        <div class="gate-header">
          <h4 class="gate-title">${escapeHtml(gate.name)}</h4>
          <span class="gate-tag ${gate.status}">${gate.status}</span>
        </div>
        <ul class="rule-items">
          ${gate.rules
            .map(
              (r) => `
            <li class="rule-item">
              <div class="rule-head">
                <span class="rule-code ${r.status}">[${r.status}]</span>
                <span class="rule-title">${escapeHtml(r.title)}</span>
              </div>
              <p class="rule-reason">${escapeHtml(r.reason)}</p>
              ${r.fix ? `<p class="rule-fix"><strong>Fix:</strong> ${escapeHtml(r.fix)}</p>` : ''}
            </li>
          `
            )
            .join('')}
        </ul>
      </div>
    `
    )
    .join('');
}

function renderComparisonTable() {
  const rows = compareAllWalloonPaths(state);
  const tbody = document.getElementById('compare-tbody');

  tbody.innerHTML = rows
    .map((row) => {
      const isCurrent = row.store.id === state.storeId;
      const verdictText =
        row.verdict === 'INTERVIEW_READY'
          ? 'INTERVIEW-READY'
          : row.verdict === 'TALENT_POOL_HOLD'
          ? `POOL HOLD (${row.totalWarns} warn)`
          : `REJECTED (${row.totalFails} fail)`;

      const noteHtml = row.firstBlocker
        ? `<strong>${escapeHtml(row.firstBlocker.title)}</strong><br /><span class="store-cell-sub">${escapeHtml(row.firstBlocker.fix)}</span>`
        : `<span class="store-cell-sub">${escapeHtml(row.store.whyGoodForWalloon17)}</span>`;

      return `
        <tr class="${isCurrent ? 'current-row' : ''}">
          <td>
            <span class="store-cell-name">${escapeHtml(row.store.name)}</span>
            <span class="store-cell-sub">${escapeHtml(row.store.address)}</span>
          </td>
          <td>
            <strong>${row.store.commute.durationMinutes} min · $${row.store.commute.fareAud.toFixed(2)}</strong><br />
            <span class="store-cell-sub">${escapeHtml(row.store.commute.mode)}</span>
          </td>
          <td>
            <span>${escapeHtml(row.store.portalName)}</span>
          </td>
          <td>
            <span class="verdict-pill ${row.verdict}">${verdictText}</span>
          </td>
          <td>${noteHtml}</td>
          <td>
            <button type="button" class="compare-select-btn" data-store-id="${row.store.id}">
              ${isCurrent ? 'Inspecting' : 'Simulate →'}
            </button>
          </td>
        </tr>
      `;
    })
    .join('');

  tbody.querySelectorAll('.compare-select-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.storeId;
      state.storeId = targetId;
      if (targetId === 'bws-trap') {
        state.departmentId = 'liquor';
      } else if (state.departmentId === 'liquor') {
        state.departmentId = 'checkout';
      }
      renderAll();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

function wirePresets() {
  document.getElementById('preset-optimal').addEventListener('click', () => {
    state = {
      ...createDefaultState(),
      storeId: 'kmart-riverlink',
      departmentId: 'checkout',
      sapiaText: SAPIA_PROMPT.samples.strong,
    };
    activeStage = 0;
    renderAll();
  });

  document.getElementById('preset-local-iga').addEventListener('click', () => {
    state = {
      ...createDefaultState(),
      storeId: 'iga-walloon',
      departmentId: 'checkout',
      igaDropTiming: 'quiet-midweek',
      sapiaText: SAPIA_PROMPT.samples.strong,
    };
    activeStage = 3;
    renderAll();
  });

  document.getElementById('preset-common-mistakes').addEventListener('click', () => {
    state = {
      ...createDefaultState(),
      storeId: 'woolworths-riverlink',
      departmentId: 'checkout',
      transportAnswer: 'no-no-car',
      availability: ['weekday-after-school', 'late-midnight'],
      resumeChecks: {
        'commute-clarity': false,
        'no-negative-license': false,
        'availability-table': false,
        'transferable-proof': true,
        'clean-ats-format': false,
      },
      sapiaText: SAPIA_PROMPT.samples.weak,
      followUpInStore: false,
      voicemailReady: false,
    };
    activeStage = 1;
    renderAll();
  });

  document.getElementById('preset-legal-trap').addEventListener('click', () => {
    state = {
      ...createDefaultState(),
      storeId: 'woolworths-riverlink',
      departmentId: 'tobacco-desk',
      sapiaText: SAPIA_PROMPT.samples.aiBuzzword,
    };
    activeStage = 0;
    renderAll();
  });

  document.getElementById('preset-coles-eoi').addEventListener('click', () => {
    state = {
      ...createDefaultState(),
      storeId: 'coles-riverlink',
      departmentId: 'online-picking',
      colesMultiStore: true,
      colesWalkaroundReady: true,
      sapiaText: SAPIA_PROMPT.samples.strong,
    };
    activeStage = 3;
    renderAll();
  });
}

wirePresets();
renderAll();
