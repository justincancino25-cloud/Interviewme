// Discrete-Event 14-Day Hiring Pipeline & Competing-Pool Simulator
// Answers: "If I apply for THIS Walloon/Ipswich retail store with THIS actual resume,
// THESE actual shift times, THESE actual portal answers, and THIS follow-up—HOW DID IT ACTUALLY GO?"

import { STORES, DEPARTMENTS } from '../data/walloonRetailData.js';
import { parseResumeText } from './resumeParser.js';
import { simulateWeeklyTimetable } from './transitSimulator.js';
import { evaluateSapiaInterview, SAPIA_PRESET_ANSWERS } from './sapiaSimulator.js';

export const SAMPLE_RESUMES = {
  strongWalloon17: `ALEX CHEN
Walloon QLD 4306 (Direct 13-min T1 train from Walloon Station to Ipswich / Riverlink)
Mobile: 0412 345 678 | Email: alex.chen.qld@gmail.com

AVAILABILITY (100% Train-Compatible)
- Mon–Wed, Fri: 4:00 PM – 8:00 PM (after school)
- Thursday Late-Night: 4:30 PM – 9:00 PM
- Saturday: 8:30 AM – 5:30 PM | Sunday: 9:30 AM – 5:00 PM
- School Holidays: Full weekday & weekend flexibility

SUMMARY
Reliable Year 12 student (age 17) living in Walloon with direct rail access to Riverlink and walking access to local Walloon shops. Known for punctuality, friendly customer manners, and keeping calm during busy rushes.

EXPERIENCE & COMMUNITY
School Sports Carnival Canteen Volunteer (2025–2026)
- Served students and parents during busy lunch rushes, packed orders accurately, and kept the counter clean and stocked.
- Helped reorganise the queue into order/pack stations so lines cleared quickly with zero wrong orders.

Local Library After-School Helper (2025)
- Assisted older community visitors with printing forms and finding books patiently and clearly.

Ipswich Junior Netball Club — Team Vice-Captain (2024–2026)
- Organised warm-up gear, welcomed new players, and arrived 20 minutes early to every Saturday match.

EDUCATION
Year 12 Student — Ipswich State High School (Expected 2026)`,

  weakMistake17: `Alex
Walloon QLD
No driver's license yet so I don't have a car.
Email: gamerboi420@gmail.com

Objective: Looking for my first job. I am a hard worker and fast learner.`,
};

export function createDefaultShifts() {
  return [
    { id: 'mon', day: 'Mon', enabled: false, start: '16:00', end: '20:00' },
    { id: 'tue', day: 'Tue', enabled: true, start: '16:00', end: '20:00' },
    { id: 'wed', day: 'Wed', enabled: false, start: '16:00', end: '20:00' },
    { id: 'thu', day: 'Thu', enabled: true, start: '16:30', end: '21:00' },
    { id: 'fri', day: 'Fri', enabled: true, start: '16:00', end: '20:00' },
    { id: 'sat', day: 'Sat', enabled: true, start: '09:00', end: '17:00' },
    { id: 'sun', day: 'Sun', enabled: true, start: '10:00', end: '16:30' },
  ];
}

export function createDefaultSimInput() {
  return {
    storeId: 'kmart-riverlink',
    departmentId: 'checkout',
    hasWorkRights: true,
    hasLiftForOffHours: false,
    transportAnswer: 'yes-public-transport', // 'yes-public-transport' | 'no-no-car'
    postingTiming: 'day-1-live', // 'day-1-live' | 'day-12-late' | 'cold-eoi'
    aldiListingType: 'junior', // 'junior' | 'adult'
    colesMultiStore: true,
    igaDropTiming: 'quiet-midweek', // 'quiet-midweek' | 'friday-rush' | 'online-only'
    completedSapiaIn48h: true,
    voicemailEnabled: true,
    quietHourFollowUp: true,
    schoolHolidaysAvailable: true,
    shifts: createDefaultShifts(),
    resumeText: SAMPLE_RESUMES.strongWalloon17,
    sapiaAnswers: { ...SAPIA_PRESET_ANSWERS.strong },
  };
}

// Realistic competing applicants inside a typical Ipswich / Walloon store requisition queue
// Used transparently to show WHY a manager ranks you #1–#2 vs buried at #4–#5
function buildStoreCompetitors(store) {
  return [
    {
      label: 'Competing Applicant A (16yo Ipswich local)',
      wageBand: '50% junior (MA000004)',
      availabilityNote: 'Sat + Sun + Thu 5–9pm',
      portalTier: 'TOP_SHORTLIST',
      commuteClear: true,
      rosterScore: 86,
      why: 'Lives 10 min away, covers all 3 peak blocks, strong portal answers.',
    },
    {
      label: 'Competing Applicant B (19yo Uni student with car)',
      wageBand: '80–85% junior/stepping up (Dec 2026)',
      availabilityNote: 'Weekdays + Sat only (no Sun)',
      portalTier: 'TOP_SHORTLIST',
      commuteClear: true,
      rosterScore: 76,
      why: 'Has a car, but costs ~20–25% more per hour than a 17yo and unavailable Sundays.',
    },
    {
      label: 'Competing Applicant C (17yo with narrow hours)',
      wageBand: '60% junior (MA000004)',
      availabilityNote: 'Sunday afternoon only',
      portalTier: 'MID_POOL',
      commuteClear: false,
      rosterScore: 48,
      why: 'Too narrow for a casual roster and thin portal answers.',
    },
    {
      label: 'Competing Applicant D (23yo Adult casual)',
      wageBand: '100% adult rate',
      availabilityNote: 'Full weekdays, no weekends',
      portalTier: 'MID_POOL',
      commuteClear: true,
      rosterScore: store.id === 'aldi-riverlink' ? 74 : 58,
      why: 'Highest hourly wage cost for basic weekend/Thu-night casual fill.',
    },
  ];
}

/**
 * Computes candidate's transparent deterministic shortlist priority inside the store requisition
 * (derived strictly from real factors—no random numbers!).
 */
function computeShortlistScore({ store, timetable, resume, sapia, input }) {
  let points = 0;
  const breakdown = [];

  // 1. Wage-budget fit (17yo = 60% MA000004)
  points += 20;
  breakdown.push({ factor: '17yo MA000004 Junior Rate (60%)', delta: '+20', note: 'Budget-friendly casual rate vs 18–21+ applicants.' });

  // 2. Peak shift coverage (Thu late, Sat, Sun, holidays)
  const peakPts = timetable.peakHits * 10 + (input.schoolHolidaysAvailable ? 6 : 0) + (timetable.coversWeekdayAfterSchool ? 4 : 0);
  points += peakPts;
  breakdown.push({
    factor: `Peak Shift Coverage (${timetable.peakHits}/3 peak blocks · ${timetable.totalWeeklyHours}h/wk)`,
    delta: `+${peakPts}`,
    note: `${timetable.coversThuLate ? 'Thu 9pm ✓' : 'No Thu 9pm'} · ${timetable.coversSaturday ? 'Sat ✓' : 'No Sat'} · ${timetable.coversSunday ? 'Sun ✓' : 'No Sun'}`,
  });

  // 3. Portal assessment tier
  if (store.assessmentType === 'sapia') {
    const sapiaPts = sapia.tier === 'TOP_SHORTLIST' ? 28 : sapia.tier === 'MID_POOL' ? 14 : 0;
    points += sapiaPts;
    breakdown.push({ factor: `Sapia.ai Shortlist Band (${sapia.tier})`, delta: `+${sapiaPts}`, note: sapia.summary });
  } else if (store.assessmentType === 'coles-eoi') {
    const eoiPts = (input.colesMultiStore ? 16 : 8) + (timetable.peakHits >= 2 ? 12 : 4);
    points += eoiPts;
    breakdown.push({ factor: 'Coles EOI Matchability Width', delta: `+${eoiPts}`, note: input.colesMultiStore ? 'Riverlink + Redbank Plaza rail corridor selected.' : 'Single store only.' });
  } else if (store.assessmentType === 'direct-drop') {
    const igaPts = input.igaDropTiming === 'quiet-midweek' ? 30 : input.igaDropTiming === 'online-only' ? 12 : 0;
    points += igaPts;
    breakdown.push({ factor: 'IGA Walloon Manager Drop', delta: `+${igaPts}`, note: input.igaDropTiming === 'quiet-midweek' ? 'Direct quiet-hour introduction in Walloon.' : 'Missed quiet-hour face-to-face advantage.' });
  } else {
    const aldiPts = input.aldiListingType === 'junior' ? 24 : 0;
    points += aldiPts;
    breakdown.push({ factor: 'ALDI Junior Store Assistant Track', delta: `+${aldiPts}`, note: 'Matched to under-18 store pipeline.' });
  }

  // 4. Resume 10-second manager scan
  const resumePts = resume.grade === 'STRONG' ? 16 : resume.grade === 'OK' ? 11 : resume.grade === 'WEAK' ? 4 : 0;
  points += resumePts;
  breakdown.push({ factor: `10-Second Resume Scan (${resume.grade})`, delta: `+${resumePts}`, note: resume.managerMonologue });

  // 5. Queue timing & quiet-hour follow-up
  if (store.id !== 'iga-walloon') {
    const timingPts =
      input.postingTiming === 'day-1-live' ? 8 : input.postingTiming === 'cold-eoi' ? (store.assessmentType === 'coles-eoi' ? 6 : -6) : -8;
    const followPts = input.quietHourFollowUp ? 6 : 0;
    points += timingPts + followPts;
    breakdown.push({
      factor: 'Queue Timing & Store Follow-Up',
      delta: `${timingPts + followPts >= 0 ? '+' : ''}${timingPts + followPts}`,
      note: `${input.postingTiming === 'day-1-live' ? 'Applied early on active vacancy' : input.postingTiming === 'day-12-late' ? 'Applied late (Day 12, shortlist nearly full)' : 'Cold EOI talent pool'}${input.quietHourFollowUp ? ' + quiet-hour store check-in' : ''}.`,
    });
  }

  return { points, breakdown };
}

/**
 * Runs the full chronological 14-day discrete-event simulation.
 */
export function runHiringSimulation(input) {
  const store = STORES.find((s) => s.id === input.storeId) || STORES[0];
  const dept = DEPARTMENTS.find((d) => d.id === input.departmentId) || DEPARTMENTS[0];
  const resume = parseResumeText(input.resumeText, store);
  const timetable = simulateWeeklyTimetable(input.shifts, store, input.hasLiftForOffHours);
  const sapia = store.assessmentType === 'sapia' ? evaluateSapiaInterview(input.sapiaAnswers, input.completedSapiaIn48h) : null;

  const events = [];
  let halted = false;
  let outcome = 'INTERVIEW_INVITE'; // 'INTERVIEW_INVITE' | 'GHOSTED_IN_POOL' | 'AUTO_REJECTED'
  let outcomeTitle = '';
  let outcomeNarrative = '';
  let simulatedMessage = '';
  let turningPoint = null;

  const pushEvent = (time, actor, status, headline, narrative, evidence = null, fix = null) => {
    events.push({ time, actor, status, headline, narrative, evidence, fix });
  };

  // =========================================================================
  // EVENT 1: DAY 0 · 4:15 PM — APPLICATION SUBMITTED & RESUME PARSED
  // =========================================================================
  if (resume.grade === 'FAIL') {
    const firstFail = resume.issues.find((i) => i.severity === 'FAIL');
    pushEvent(
      'Day 0 · 4:15 PM',
      'ATS Resume Parser',
      'BLOCKED',
      'Application Rejected at Upload / Resume Parse',
      `You submitted your application to ${store.name}, but the portal parser rejected/stalled on your resume immediately: ${firstFail.detail}`,
      `Parsed words: ${resume.wordCount} | Mobile found: ${resume.hasPhone ? 'Yes' : 'No'} | Email found: ${resume.hasEmail ? 'Yes' : 'No'}`,
      firstFail.fix
    );
    halted = true;
    outcome = 'AUTO_REJECTED';
    turningPoint = 'Day 0 · 4:15 PM — Broken or incomplete resume text';
    outcomeTitle = 'Stopped Immediately — Incomplete Resume';
    outcomeNarrative = 'Your application never reached screening because your resume was missing basic contact details or content.';
    simulatedMessage = `From: ${store.brand} Recruitment\n"Thank you for your interest. We were unable to progress your incomplete application at this time."`;
  } else {
    const warnSummary = resume.issues.map((i) => i.detail).join(' ');
    pushEvent(
      'Day 0 · 4:15 PM',
      'ATS Resume Parser',
      resume.issues.length > 0 ? 'FRICTION' : 'CLEARED',
      resume.issues.length > 0
        ? `Application Submitted — ${resume.issues.length} Resume Flag${resume.issues.length > 1 ? 's' : ''} Logged`
        : 'Application Submitted & Resume Parsed Cleanly',
      resume.issues.length > 0
        ? `Your ${resume.wordCount}-word resume entered ${store.portalName}, but raised red flags a manager will notice: ${warnSummary}`
        : `Your ${resume.wordCount}-word resume parsed cleanly into ${store.portalName} with mobile, email, Walloon commute clarity, availability, and transferable examples intact.`,
      `Manager 10-sec preview: ${resume.managerMonologue}`,
      resume.issues[0]?.fix || null
    );
  }

  // =========================================================================
  // EVENT 2: DAY 0 · 4:16 PM — AUTOMATED STATUTORY & ATS KNOCKOUT GATE
  // =========================================================================
  if (!halted) {
    const hardFails = [];

    if (!input.hasWorkRights) {
      hardFails.push({
        headline: 'Automated Rejection — Work Rights',
        narrative: 'The portal requires valid Australian working rights to proceed.',
        fix: 'Confirm Australian citizen/PR/eligible visa work rights.',
      });
    }
    if (store.agePolicy.liquorStore || (dept.requiresAdult18 && !dept.requiresLicense)) {
      hardFails.push({
        headline: 'Instant Legal Knockout — Queensland 18+ Liquor Law',
        narrative: `At age 17, Queensland law prohibits you from selling or serving alcohol at ${store.name}. The portal automatically filtered out your application in under 60 seconds.`,
        fix: 'Apply to Kmart, Target, Woolworths, Coles, BIG W, ALDI Junior, or IGA Walloon in a non-liquor department.',
      });
    }
    if (dept.requiresTobaccoEligibility) {
      hardFails.push({
        headline: 'Instant Legal Knockout — Queensland Under-18 Tobacco Ban',
        narrative: `Under Queensland's Tobacco and Other Smoking Products Act reforms, employees under 18 cannot sell or handle smoking products. Applying for ${dept.label} at age 17 triggers an automatic disqualification.`,
        fix: 'Apply for Front-End Checkout, Replenishment, Fresh Produce, or Online Order Picking instead.',
      });
    }
    if (dept.requiresLicense) {
      hardFails.push({
        headline: 'Instant Knockout — Open Driver\'s License Required',
        narrative: `${dept.label} requires an open driver's license. Without one, the ATS auto-declined your application immediately.`,
        fix: 'Apply for in-store Team Member roles (Checkout, Replenishment, Online Picking)—they do NOT require a license.',
      });
    }
    if (input.transportAnswer === 'no-no-car') {
      hardFails.push({
        headline: 'Instant ATS Knockout — Clicked "No" to Reliable Transport',
        narrative: 'You answered "No" to "Do you have reliable transport to get to shifts?" because you don\'t own a car. The automated screener immediately closed your application.',
        fix: 'Answer "Yes" truthfully—Walloon Station\'s $0.50 T1 train (or walking to IGA Walloon) IS reliable transport when your shift hours fit the timetable.',
      });
    }
    if (store.agePolicy.juniorListingRequired && input.aldiListingType === 'adult') {
      hardFails.push({
        headline: 'Portal Mismatch — Applied to Adult ALDI Store Assistant Listing',
        narrative: 'You applied to ALDI\'s flat-rate adult Store Assistant ad instead of their Junior Store Assistant listing. The recruiter screened out an under-18 school timetable.',
        fix: 'Apply specifically to ALDI\'s "Junior Store Assistant" listing.',
      });
    }

    if (hardFails.length > 0) {
      const f = hardFails[0];
      pushEvent('Day 0 · 4:16 PM', 'Portal Knockout Filter', 'BLOCKED', f.headline, f.narrative, `Hard blockers triggered: ${hardFails.length}`, f.fix);
      halted = true;
      outcome = 'AUTO_REJECTED';
      turningPoint = `Day 0 · 4:16 PM — ${f.headline}`;
      outcomeTitle = `Auto-Rejected Within 1 Minute (${f.headline})`;
      outcomeNarrative = f.narrative;
      simulatedMessage = `From: ${store.brand} Careers (Automated)\n"Hi, thank you for applying for ${dept.label} at ${store.name}. Unfortunately, you do not meet the mandatory eligibility criteria for this role at this time."`;
    } else {
      pushEvent(
        'Day 0 · 4:16 PM',
        'Portal Knockout Filter',
        'CLEARED',
        'Cleared All Legal & Automated Eligibility Checks',
        `Age 17 is legally cleared for ${dept.label} at ${store.name} (60% MA000004 junior rate), no driver's license is required in-store, and your reliable-transport response passed.`,
        `Role: ${dept.label} · Store: ${store.name}`
      );
    }
  }

  // =========================================================================
  // EVENT 3: DAY 0 · 4:18 PM — WALLOON T1 RAIL CLOCK & SHIFT FEASIBILITY
  // =========================================================================
  if (!halted) {
    if (timetable.results.length === 0) {
      pushEvent(
        'Day 0 · 4:18 PM',
        'Walloon Transit & Roster Check',
        'BLOCKED',
        'Zero Weekly Shifts Entered',
        'You left every day unchecked on the availability matrix—the roster matcher cannot place you on any shift.',
        null,
        'Enable at least Thursday 4:30–9:00 PM, Saturday, Sunday, and 1–2 after-school evenings.'
      );
      halted = true;
      outcome = 'AUTO_REJECTED';
      turningPoint = 'Day 0 · 4:18 PM — Empty availability grid';
      outcomeTitle = 'Filtered Out — No Shift Availability Entered';
      outcomeNarrative = 'Without selectable weekly hours, retail scheduling software cannot match you to any open shift.';
      simulatedMessage = `From: ${store.brand} Recruitment\n"We could not match your availability to current store roster requirements."`;
    } else if (timetable.failedShifts.length > 0 || dept.requiresLateNightOrEarlyTransit && !input.hasLiftForOffHours) {
      const worst = timetable.failedShifts[0];
      const msg = worst
        ? `${worst.day} (${worst.start}–${worst.end}): ${worst.summary}`
        : `Late Nightfill finishes past safe hourly Walloon trains without a confirmed lift.`;
      pushEvent(
        'Day 0 · 4:18 PM',
        'Walloon T1 Rail Clock',
        'BLOCKED',
        'Commute Failure — Shift Clashes With Real Walloon Train Timetable',
        `Simulated against Queensland Rail T1 Walloon departures (:13 hourly to Ipswich / :34→:47 return): ${msg}`,
        timetable.results.map((r) => `${r.day} ${r.start}-${r.end}: [${r.status}]`).join(' · '),
        'Adjust your shift start/end times to match Walloon T1 train hours (e.g., Thu 16:30–21:00, Sat 09:00–17:00, Sun 10:00–16:30) or choose walkable IGA Walloon.'
      );
      halted = true;
      outcome = 'AUTO_REJECTED';
      turningPoint = `Day 0 · 4:18 PM — Walloon train clash (${worst ? `${worst.day} ${worst.start}–${worst.end}` : 'Late Nightfill'})`;
      outcomeTitle = 'Failed Commute Reality Check — Train Mismatch';
      outcomeNarrative = `Even if the form let you click Submit, you cannot physically make those shifts on Walloon's hourly train without getting stranded or arriving late—which fails manager commute screening immediately.`;
      simulatedMessage = `Store Manager Note:\n"Applicant lives in Walloon with no car but applied for ${worst ? `${worst.day} ${worst.start}–${worst.end}` : 'Late Nightfill'}. Walloon trains don't line up—cannot roster reliably."`;
    } else {
      const sampleTrip = timetable.results[0];
      pushEvent(
        'Day 0 · 4:18 PM',
        'Walloon T1 Rail Clock',
        timetable.warnShifts.length > 0 ? 'FRICTION' : 'CLEARED',
        `All ${timetable.results.length} Selected Shifts Verified Reachable from Walloon (${timetable.totalWeeklyHours}h/wk)`,
        `Every shift you entered works cleanly with ${store.commute.mode}. Example (${sampleTrip.day} ${sampleTrip.start}–${sampleTrip.end}): ${sampleTrip.summary}`,
        `Peak windows covered: ${timetable.peakHits}/3 (Thu 9pm: ${timetable.coversThuLate ? 'Yes' : 'No'}, Sat: ${timetable.coversSaturday ? 'Yes' : 'No'}, Sun: ${timetable.coversSunday ? 'Yes' : 'No'})`
      );
    }
  }

  // =========================================================================
  // EVENT 4: DAY 0–1 — PORTAL SCREENING ENGINE (SAPIA / COLES EOI / ALDI / IGA)
  // =========================================================================
  if (!halted) {
    if (store.assessmentType === 'sapia') {
      if (sapia.status === 'FAIL') {
        const failedQs = sapia.perQuestion.filter((q) => q.status === 'FAIL');
        const detailNote =
          sapia.tier === 'EXPIRED'
            ? sapia.summary
            : `${sapia.summary} Specific flags: ${failedQs.map((q) => `${q.questionId.toUpperCase()} (${q.notes.join(' ')})`).join(' | ')}`;

        pushEvent(
          sapia.tier === 'EXPIRED' ? 'Day 2 · 4:40 PM' : 'Day 0 · 5:10 PM',
          'Sapia.ai Chat Engine',
          'BLOCKED',
          sapia.tier === 'EXPIRED'
            ? 'Sapia Invite Expired After 48 Hours'
            : sapia.tier === 'AI_FLAGGED'
            ? 'Sapia Flagged AI-Generated Buzzwords'
            : 'Screened Out by Sapia.ai Behavioural Rubric',
          detailNote,
          sapia.perQuestion.map((q) => `${q.questionId.toUpperCase()}: ${q.wordCount}w [${q.status}]`).join(' · '),
          sapia.tier === 'EXPIRED'
            ? 'Check email + spam daily and finish Sapia within 24 hours of applying.'
            : 'Rewrite your answers in your own plain 17-year-old voice (60–140 words each) using one real school/sport/volunteering event, clear "I" actions, and a concrete result.'
        );
        halted = true;
        outcome = 'AUTO_REJECTED';
        turningPoint = `Day 0 · 5:10 PM — Sapia.ai ${sapia.tier}`;
        outcomeTitle = `Eliminated at Sapia.ai Chat Interview (${sapia.tier})`;
        outcomeNarrative = detailNote;
        simulatedMessage = `From: ${store.brand} Talent Team\n"Thank you for completing your online chat interview with us. After reviewing your responses, we won't be progressing your application to the next stage right now."`;
      } else {
        pushEvent(
          'Day 0 · 5:10 PM',
          'Sapia.ai Chat Engine',
          sapia.tier === 'TOP_SHORTLIST' ? 'CLEARED' : 'FRICTION',
          sapia.tier === 'TOP_SHORTLIST'
            ? 'Ranked in Sapia.ai TOP SHORTLIST Band'
            : 'Completed Sapia.ai — Placed in Middle Pool Band',
          sapia.summary,
          sapia.perQuestion.map((q) => `${q.questionId.toUpperCase()}: ${q.wordCount}w [${q.status}]`).join(' · '),
          sapia.tier === 'MID_POOL' ? 'Tighten any weak STAR answer to 60–140 words with a clear personal "I" action and concrete outcome to move into Top Shortlist.' : null
        );
      }
    } else if (store.assessmentType === 'coles-eoi') {
      pushEvent(
        'Day 1 · 9:00 AM',
        'Coles EOI Matchability Engine',
        input.colesMultiStore && timetable.peakHits >= 2 ? 'CLEARED' : 'FRICTION',
        input.colesMultiStore ? 'High EOI Matchability Across Ipswich Rail Corridor' : 'Narrow EOI Matchability (Single Store Only)',
        input.colesMultiStore
          ? 'Your Expression of Interest covers both Coles Riverlink and Coles Redbank Plaza (both $0.50 on the Ipswich rail line) with non-tobacco departments selected.'
          : 'You only selected Coles Riverlink. Adding Coles Redbank Plaza doubles matchability on the same $0.50 train line.',
        `Stores in EOI: ${input.colesMultiStore ? 'Riverlink + Redbank Plaza' : 'Riverlink only'} · Peak blocks: ${timetable.peakHits}/3`,
        !input.colesMultiStore ? 'Tick both Riverlink and Redbank Plaza inside your Coles EOI.' : null
      );
    } else if (store.assessmentType === 'aldi-video') {
      pushEvent(
        'Day 2 · 2:15 PM',
        'ALDI Recruiter & Video Screen',
        resume.grade === 'STRONG' || resume.grade === 'OK' ? 'CLEARED' : 'FRICTION',
        'Invited to ALDI Junior Store Assistant Phone / Video Screen',
        'Because you applied specifically to Junior Store Assistant with verified weekend availability, the ALDI recruiter forwarded your profile to the video/phone screen stage.',
        `Resume grade: ${resume.grade} · Weekly hours: ${timetable.totalWeeklyHours}h`
      );
    } else if (store.assessmentType === 'direct-drop') {
      if (input.igaDropTiming === 'friday-rush') {
        pushEvent(
          'Day 1 · 5:15 PM',
          'IGA Walloon Counter (2 Queen St)',
          'BLOCKED',
          'Resume Buried During Friday 5:15 PM Peak Rush',
          'You handed your resume to a stressed checkout operator during the Friday dinner rush. The Store Manager was busy out back, and your paper got stacked under delivery dockets and forgotten.',
          'Timing: Friday 5:15 PM (peak trade)',
          'Walk in Tuesday or Wednesday between 10:00 AM and 2:00 PM dressed neatly, smile, and ask politely if the Store Manager has 30 seconds.'
        );
        halted = true;
        outcome = 'GHOSTED_IN_POOL';
        turningPoint = 'Day 1 · 5:15 PM — Dropped resume during peak rush';
        outcomeTitle = 'Never Heard Back — Lost in Peak-Hour Rush';
        outcomeNarrative = 'Handing in a resume during Friday evening rush is the #1 reason local walk-ins never get called back.';
        simulatedMessage = '(14 days pass with no call—your resume never reached the Store Manager\'s desk.)';
      } else if (input.igaDropTiming === 'online-only') {
        pushEvent(
          'Day 2 · 11:00 AM',
          'IGA Walloon Local Hiring',
          'FRICTION',
          'Waited Online Instead of Walking In Locally',
          'Independent stores like IGA Walloon often fill junior casual shifts from local walk-ins before ever posting an ad online.',
          'Channel: Online-only wait',
          'Walk into 2 Queen St, Walloon on a Tuesday or Wednesday between 10:00 AM and 2:00 PM with your printed 1-page resume.'
        );
      } else {
        pushEvent(
          'Day 1 · 11:15 AM',
          'IGA Walloon Store Manager (2 Queen St)',
          'CLEARED',
          'Spoke Directly With Store Manager During Quiet Hours',
          `You walked in Tuesday at 11:15 AM looking neat and handed your 1-page resume straight to the manager. Hearing you are 17 and live within walking distance in Walloon immediately stood out—no corporate ATS queue at all.`,
          `Manager reaction: ${resume.managerMonologue}`
        );
      }
    }
  }

  // =========================================================================
  // EVENT 5: DAY 3–4 — STORE ROSTER QUEUE & COMPETING APPLICANT RANKING
  // =========================================================================
  let queueRanking = null;
  if (!halted) {
    const myScore = computeShortlistScore({ store, timetable, resume, sapia, input });
    const competitors = buildStoreCompetitors(store);
    const rankedPool = [
      ...competitors.map((c) => ({ ...c, isUser: false })),
      {
        label: 'YOU (17yo · Walloon QLD · No License)',
        wageBand: '60% junior (MA000004)',
        availabilityNote: `${timetable.peakHits}/3 peak blocks (${timetable.totalWeeklyHours}h/wk)`,
        portalTier: sapia ? sapia.tier : store.assessmentType.toUpperCase(),
        commuteClear: !resume.issues.some((i) => i.code === 'WALLOON_COMMUTE_DOUBT'),
        rosterScore: myScore.points,
        why: resume.managerMonologue,
        isUser: true,
      },
    ].sort((a, b) => b.rosterScore - a.rosterScore);

    const myRank = rankedPool.findIndex((x) => x.isUser) + 1;
    // Stores typically call top 2-3 candidates per 1-2 casual openings
    const shortlistCutoff = store.id === 'iga-walloon' ? 2 : 2;
    const madeShortlist = myRank <= shortlistCutoff;

    queueRanking = {
      myRank,
      totalInCohort: rankedPool.length,
      shortlistCutoff,
      madeShortlist,
      myScore,
      rankedPool,
    };

    if (!madeShortlist) {
      const ahead = rankedPool.slice(0, shortlistCutoff).map((c) => c.label).join(' & ');
      pushEvent(
        'Day 4 · 10:20 AM',
        'Store Manager Shortlist Queue',
        'FRICTION',
        `Ranked #${myRank} of ${rankedPool.length} in Store Shortlist (Cut-off: Top ${shortlistCutoff})`,
        `The manager opened the shortlist to fill 2 casual spots and called ${ahead} first. You were NOT auto-rejected—you are sitting in the Talent Pool behind better-matched profiles.`,
        `Your shortlist score: ${myScore.points} vs #${shortlistCutoff} cut-off: ${rankedPool[shortlistCutoff - 1].rosterScore}`,
        'Boost your rank into Top 2 by covering Thu 9pm + Sat + Sun, fixing any resume commute/license flags, applying on Day 1 of a live ad, and doing a quiet-hour store visit.'
      );

      // Quiet-hour follow-up rescue check if ranked #3 (borderline)
      if (myRank === 3 && input.quietHourFollowUp && store.id !== 'iga-walloon') {
        pushEvent(
          'Day 6 · 11:20 AM',
          'In-Store Quiet-Hour Check-In',
          'CLEARED',
          'Quiet-Hour Store Visit Pulled You Out of Talent Pool',
          `You caught the 10:13 AM Walloon train ($0.50), visited ${store.name} during quiet hours with your 1-page resume and online Application ID, and introduced yourself politely. One shortlisted applicant couldn't work Sundays—the Duty Manager pulled your file onto the interview list!`,
          'Result: Upgraded from #3 Talent Pool → Callback List'
        );
        queueRanking.rescuedByFollowUp = true;
      } else {
        halted = true;
        outcome = 'GHOSTED_IN_POOL';
        turningPoint = `Day 4 · 10:20 AM — Ranked #${myRank} behind Top ${shortlistCutoff} candidates`;
        outcomeTitle = `Ghosted in Talent Pool (Ranked #${myRank} of ${rankedPool.length})`;
        outcomeNarrative = `You cleared every automated filter, but the manager only interviewed the top ${shortlistCutoff} candidates whose shifts, resume clarity, and timing matched their immediate roster better.`;
        simulatedMessage = `(Day 14: Portal status still reads "Application Under Review / Talent Pool" — no interview call received.)`;
      }
    } else {
      pushEvent(
        'Day 4 · 10:20 AM',
        'Store Manager Shortlist Queue',
        'CLEARED',
        `Ranked #${myRank} of ${rankedPool.length} — Selected for Manager Callback!`,
        `Your combination of 60% MA000004 junior wage fit, ${timetable.peakHits}/3 peak shift coverage, clean Walloon commute plan, and strong portal screening beat the competing pool.`,
        `Your shortlist score: ${myScore.points} (Top ${shortlistCutoff} called for interview)`
      );
    }
  }

  // =========================================================================
  // EVENT 6: DAY 5 · 1:42 PM — MANAGER PHONE CALLBACK (SCHOOL HOURS)
  // =========================================================================
  if (!halted) {
    if (!input.voicemailEnabled) {
      pushEvent(
        'Day 5 · 1:42 PM',
        'Store Manager Phone Call',
        'BLOCKED',
        'Missed Callback During School Hours — No Voicemail Set Up',
        `The ${store.name} manager called from a private/store number at 1:42 PM while you were in class. Your phone rang out with "Voicemail is not set up", so they immediately dialled the next shortlisted teen and filled the slot.`,
        'Missed call: 1:42 PM (Private Number) · Voicemail: OFF',
        'Turn on a polite voicemail greeting ("Hi, you\'ve reached Alex, I\'m currently at school—please leave a message and I\'ll call straight back after 3 PM").'
      );
      halted = true;
      outcome = 'GHOSTED_IN_POOL';
      turningPoint = 'Day 5 · 1:42 PM — Missed manager call with no voicemail';
      outcomeTitle = 'Lost Interview at the Final Step — Missed Callback';
      outcomeNarrative = 'You ACTUALLY made the shortlist, but without voicemail set up, the manager could not leave an interview invite during school hours and moved on.';
      simulatedMessage = '(1 Missed Call — No Caller ID · 1:42 PM · No voicemail left.)';
    } else {
      pushEvent(
        'Day 5 · 1:42 PM',
        'Store Manager Phone Call',
        'CLEARED',
        'Voicemail Caught the Interview Callback',
        `The ${store.name} manager called at 1:42 PM while you were at school, heard your polite voicemail, and left a message + SMS invite. You called back at 3:25 PM and locked in your slot.`,
        'Voicemail: ON · Returned call same afternoon'
      );

      const interviewType =
        store.assessmentType === 'coles-eoi'
          ? 'Onsite Walkaround Group Interview (with 2 other candidates)'
          : store.assessmentType === 'direct-drop'
          ? '15-Minute In-Store Chat with IGA Walloon Store Manager'
          : store.assessmentType === 'aldi-video'
          ? 'In-Store Interview with ALDI Store Manager'
          : 'In-Store Meet & Greet with Management';

      pushEvent(
        'Day 7 · 4:00 PM',
        `${store.name} Hiring Team`,
        'INTERVIEW',
        `INTERVIEW INVITE CONFIRMED — ${interviewType}`,
        `You caught the 3:13 PM T1 train from Walloon Station ($0.50) and walked into ${store.name} 15 minutes early, calm and prepared.`,
        `Interview format: ${interviewType}`
      );

      outcome = 'INTERVIEW_INVITE';
      turningPoint = 'Cleared all gates and made Top Shortlist';
      outcomeTitle = `Interview Invite Landed at ${store.name}!`;
      outcomeNarrative = `Your application cleared every real-world filter—legal age rules, Walloon T1 train clock, ${store.portalName}, competing shortlist rank (#${queueRanking.myRank}), and callback—resulting in a confirmed ${interviewType}.`;
      simulatedMessage = `SMS from ${store.name}:\n"Hi! Thanks for applying for ${dept.label} at ${store.name}. We'd love to invite you in for a ${interviewType} this week. Reply YES to confirm!"`;
    }
  }

  return {
    store,
    dept,
    resume,
    timetable,
    sapia,
    queueRanking,
    events,
    outcome,
    outcomeTitle,
    outcomeNarrative,
    simulatedMessage,
    turningPoint,
  };
}
