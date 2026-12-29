// Deterministic rule-based simulation engine for a 17-year-old without a driver's license
// living in Walloon, QLD (4306) applying to real local retail portals.
// ZERO random numbers, ZERO generated synthetic data—every gate decision maps to a real rule.

import {
  STORES,
  DEPARTMENTS,
  AVAILABILITY_SLOTS,
  RESUME_CHECKLIST,
  AI_BUZZWORDS,
} from '../data/walloonRetailData.js';

export const STATUS = {
  PASS: 'PASS',
  WARN: 'WARN',
  FAIL: 'FAIL',
};

export function createDefaultState() {
  return {
    storeId: 'kmart-riverlink',
    departmentId: 'checkout',
    hasWorkRights: true,
    hasConfirmedLiftForOffHours: false,
    transportAnswer: 'yes-public-transport', // 'yes-public-transport' | 'no-no-car'
    applicationChannel: 'live-vacancy', // 'live-vacancy' | 'eoi-only' | 'in-store-drop'
    aldiListingType: 'junior', // 'junior' | 'adult'
    colesMultiStore: true,
    colesWalkaroundReady: true,
    aldiVideoReady: true,
    igaDropTiming: 'quiet-midweek', // 'quiet-midweek' | 'friday-rush' | 'online-only'
    availability: ['weekday-after-school', 'thu-late-night', 'sat-day', 'sun-day', 'school-holidays'],
    resumeChecks: {
      'commute-clarity': true,
      'no-negative-license': true,
      'availability-table': true,
      'transferable-proof': true,
      'clean-ats-format': true,
    },
    sapiaText: '',
    followUpInStore: true,
    voicemailReady: true,
  };
}

export function getStoreById(storeId) {
  return STORES.find((s) => s.id === storeId) || STORES[0];
}

export function getDepartmentById(departmentId) {
  return DEPARTMENTS.find((d) => d.id === departmentId) || DEPARTMENTS[0];
}

/**
 * Gate 1: Statutory QLD Age Rules (17yo), License Rules, Work Rights, and Walloon Transit Check
 */
export function evaluateGate1(state) {
  const store = getStoreById(state.storeId);
  const dept = getDepartmentById(state.departmentId);
  const rules = [];

  // 1. Australian Work Rights
  if (!state.hasWorkRights) {
    rules.push({
      id: 'G1-WORK-RIGHTS',
      status: STATUS.FAIL,
      title: 'Working Rights Check',
      reason: 'All Australian retail portals require valid Australian working rights (citizen, PR, or work-permitted visa).',
      fix: 'Confirm your Australian citizenship, birth certificate/passport, or eligible work-permitted visa before applying.',
    });
  } else {
    rules.push({
      id: 'G1-WORK-RIGHTS',
      status: STATUS.PASS,
      title: 'Working Rights Check',
      reason: 'Valid right to work in Australia verified for onboarding.',
      fix: null,
    });
  }

  // 2. QLD Liquor Age Gate (18+ RSA)
  if (store.agePolicy.liquorStore || dept.requiresAdult18 && !dept.requiresLicense) {
    rules.push({
      id: 'G1-QLD-LIQUOR-18',
      status: STATUS.FAIL,
      title: 'Queensland Liquor Act (18+ RSA Mandatory)',
      reason: `${store.name} / ${dept.label} requires employees to be 18+ to legally sell or serve alcohol in Queensland.`,
      fix: 'Switch to a general retail store (Kmart, Target, Woolworths, Coles, BIG W, or IGA Walloon) in a non-liquor department.',
    });
  }

  // 3. QLD Tobacco Age Gate (Under-18 ban)
  if (dept.requiresTobaccoEligibility) {
    rules.push({
      id: 'G1-QLD-TOBACCO-18',
      status: STATUS.FAIL,
      title: 'Queensland Smoking Products Law (Under-18 Ban)',
      reason: 'Under Queensland tobacco reforms, employees under 18 cannot legally sell or handle smoking products at a service/tobacco counter.',
      fix: 'Apply for Front-End Checkout (general), Online Order Picking, Fresh Produce, or Replenishment instead—or target Kmart/Target/BIG W where no tobacco is sold.',
    });
  } else if (store.agePolicy.tobaccoRestrictedUnder18) {
    rules.push({
      id: 'G1-QLD-TOBACCO-SAFE',
      status: STATUS.PASS,
      title: 'QLD Tobacco Restriction Avoided',
      reason: `${dept.label} avoids the tobacco counter, keeping a 17-year-old 100% compliant at ${store.name}.`,
      fix: null,
    });
  }

  // 4. Driver's License Gate (Delivery vs In-Store)
  if (dept.requiresLicense) {
    rules.push({
      id: 'G1-LICENSE-REQUIRED',
      status: STATUS.FAIL,
      title: 'Driver\'s License Hard Knockout',
      reason: `${dept.label} legally requires an open/full driver's license. Without one, the ATS auto-rejects immediately.`,
      fix: 'Switch to an in-store team member department (Checkout, Replenishment, Online Picking, or Fresh). In-store roles do NOT require a driver\'s license.',
    });
  } else {
    rules.push({
      id: 'G1-NO-LICENSE-OK',
      status: STATUS.PASS,
      title: 'No Driver\'s License Needed In-Store',
      reason: `In-store ${dept.label} roles do not require a driver's license (confirmed on Coles, Woolworths, and Kmart careers pages).`,
      fix: null,
    });
  }

  // 5. Fair Work 17yo Award Rate Context (MA000004)
  if (store.agePolicy.hiresSeventeen && !dept.requiresAdult18 && !dept.requiresTobaccoEligibility && !dept.requiresLicense) {
    rules.push({
      id: 'G1-AWARD-ADVANTAGE',
      status: STATUS.PASS,
      title: 'Age 17 Commercial Fit (MA000004 Junior Rate)',
      reason: 'Under the General Retail Industry Award (MA000004), 17-year-olds sit at 60% of the Level 1 adult rate while 18–20 rates step up from Dec 2026—making reliable 17-year-olds highly competitive for casual rosters.',
      fix: null,
    });
  }

  // 6. Walloon Transit & Late/Early Shift Reality Check
  const pickedOffHoursSlots = state.availability.filter((id) => {
    const slot = AVAILABILITY_SLOTS.find((s) => s.id === id);
    return slot && !slot.trainSafe;
  });

  if ((dept.requiresLateNightOrEarlyTransit || pickedOffHoursSlots.length > 0) && store.commute.hourlyTrainConstraint && !state.hasConfirmedLiftForOffHours) {
    rules.push({
      id: 'G1-WALLOON-TRAIN-CLASH',
      status: dept.requiresLateNightOrEarlyTransit ? STATUS.FAIL : STATUS.WARN,
      title: 'Walloon Hourly Train Mismatch (Early 5am / Midnight Close)',
      reason: `Walloon Station runs hourly T1 Rosewood/Ipswich services. Selecting ${dept.requiresLateNightOrEarlyTransit ? 'Late Nightfill (11:30pm–12:30am)' : '5am / midnight slots'} without a confirmed lift creates real no-show risk and fails manager commute checks.`,
      fix: 'Uncheck 5:00 AM / midnight slots (or switch from Late Nightfill to day/evening/Thu 9pm shifts) so 100% of your rostered hours match the $0.50 Walloon train schedule.',
    });
  } else {
    rules.push({
      id: 'G1-WALLOON-COMMUTE-OK',
      status: STATUS.PASS,
      title: `Walloon Commute Verified (${store.commute.durationMinutes} min · $${store.commute.fareAud.toFixed(2)})`,
      reason: `${store.commute.mode}. Shift hours align cleanly with Walloon transport without needing a car.`,
      fix: null,
    });
  }

  return summarizeGate('Gate 1: Legal Age, License & Walloon Transit', rules);
}

/**
 * Gate 2: Online Portal Knockout Questions & Peak Retail Availability Grid
 */
export function evaluateGate2(state) {
  const store = getStoreById(state.storeId);
  const rules = [];

  // 1. The "Reliable Transport" Knockout Question
  if (state.transportAnswer === 'no-no-car') {
    rules.push({
      id: 'G2-TRANSPORT-TRAP',
      status: STATUS.FAIL,
      title: 'ATS Knockout: Answered "No" to Reliable Transport',
      reason: 'Many 17-year-olds click "No" because they do not own a car. Retail ATS portals treat "No" as an automatic rejection.',
      fix: `Answer "Yes" honestly: Walloon Station's 13-min T1 train ($0.50 flat fare) or walking to IGA Walloon IS reliable transport when your availability matches train hours.`,
    });
  } else {
    rules.push({
      id: 'G2-TRANSPORT-PASS',
      status: STATUS.PASS,
      title: 'Reliable Transport Question Passed',
      reason: 'Truthfully answered "Yes" backed by a verified Walloon train/walk commute plan.',
      fix: null,
    });
  }

  // 2. ALDI Adult vs Junior Listing Trap
  if (store.agePolicy.juniorListingRequired) {
    if (state.aldiListingType === 'adult') {
      rules.push({
        id: 'G2-ALDI-LISTING-TRAP',
        status: STATUS.FAIL,
        title: 'ALDI Adult Store Assistant Listing Trap',
        reason: 'Standard ALDI Store Assistant listings pay a flat adult rate and screen for adult-tier open availability and full-store duties.',
        fix: 'Apply specifically to ALDI\'s "Junior Store Assistant" listing instead, which is designed for under-18 applicants.',
      });
    } else {
      rules.push({
        id: 'G2-ALDI-JUNIOR-OK',
        status: STATUS.PASS,
        title: 'ALDI Junior Store Assistant Track Selected',
        reason: 'Applying to ALDI\'s dedicated Junior Store Assistant pipeline matches age 17 criteria.',
        fix: null,
      });
    }
  }

  // 3. Peak Retail Availability Matrix
  const selected = new Set(state.availability);
  const hasThuNight = selected.has('thu-late-night');
  const hasSat = selected.has('sat-day');
  const hasSun = selected.has('sun-day');
  const hasAfterSchool = selected.has('weekday-after-school');
  const hasHolidays = selected.has('school-holidays');

  const trainSafeCount = state.availability.filter((id) => {
    const slot = AVAILABILITY_SLOTS.find((s) => s.id === id);
    return slot && slot.trainSafe;
  }).length;

  const criticalHits = [hasThuNight, hasSat, hasSun].filter(Boolean).length;

  if (trainSafeCount === 0) {
    rules.push({
      id: 'G2-AVAIL-EMPTY',
      status: STATUS.FAIL,
      title: 'Zero Viable Retail Availability Selected',
      reason: 'Retail ATS roster matchers require clear availability across store trading hours to shortlist any applicant.',
      fix: 'Select at least Thursday late-night (4:30–9pm), Saturday, Sunday, and after-school/holiday blocks.',
    });
  } else if (criticalHits < 2) {
    rules.push({
      id: 'G2-AVAIL-NARROW',
      status: STATUS.WARN,
      title: 'Narrow Peak Availability (Talent Pool Hold Risk)',
      reason: `You only cover ${criticalHits}/3 peak junior retail windows (Thu late-night, Saturday, Sunday). Managers at Riverlink and Booval prioritize juniors who can cover weekends and Thursday 9pm trading.`,
      fix: 'Add at least 2 of the 3 peak blocks (Thursday 4:30–9pm, Saturday, Sunday) plus school holiday availability.',
    });
  } else {
    const extras = [hasAfterSchool ? 'after-school' : null, hasHolidays ? 'school holidays' : null].filter(Boolean);
    rules.push({
      id: 'G2-AVAIL-STRONG',
      status: STATUS.PASS,
      title: 'Strong Peak Retail Availability Match',
      reason: `Covers ${criticalHits}/3 peak windows (Thu late-night / Sat / Sun)${extras.length ? ` plus ${extras.join(' & ')}` : ''}—all train-compatible from Walloon.`,
      fix: null,
    });
  }

  // 4. Application Channel (Live Vacancy vs EOI Talent Pool)
  if (store.id !== 'iga-walloon' && store.assessmentType !== 'coles-eoi' && state.applicationChannel === 'eoi-only') {
    rules.push({
      id: 'G2-EOI-POOL-RISK',
      status: STATUS.WARN,
      title: 'Expression of Interest (EOI) Only — Passive Queue',
      reason: 'Submitting only to a general Talent Community / EOI keeps you waiting until a store opens a requisition.',
      fix: 'Apply to active store vacancies first across Riverlink, Booval Fair, and Redbank Plaza—and keep EOIs active as a secondary net.',
    });
  } else {
    rules.push({
      id: 'G2-CHANNEL-OK',
      status: STATUS.PASS,
      title: 'Targeted Application Channel',
      reason:
        store.assessmentType === 'coles-eoi'
          ? 'Coles officially recruits Store Team Members via its EOI matchability system.'
          : store.id === 'iga-walloon'
          ? 'Direct local store application bypasses corporate ATS delays.'
          : 'Targeting live store vacancies puts your profile directly in front of an active hiring manager.',
      fix: null,
    });
  }

  return summarizeGate('Gate 2: Portal Knockouts & Availability Grid', rules);
}

/**
 * Gate 3: 1-Page Resume & Store Manager 10-Second Scan
 */
export function evaluateGate3(state) {
  const rules = [];
  const checks = state.resumeChecks || {};

  for (const item of RESUME_CHECKLIST) {
    const checked = Boolean(checks[item.id]);
    if (checked) {
      rules.push({
        id: `G3-${item.id.toUpperCase()}`,
        status: STATUS.PASS,
        title: item.label,
        reason: item.why,
        fix: null,
      });
    } else {
      rules.push({
        id: `G3-${item.id.toUpperCase()}`,
        status: item.critical ? STATUS.WARN : STATUS.WARN,
        title: `Missing: ${item.label}`,
        reason: item.why,
        fix: `Update your 1-page resume to include: ${item.label}.`,
      });
    }
  }

  const missingCritical = RESUME_CHECKLIST.filter((i) => i.critical && !checks[i.id]);
  if (missingCritical.length >= 3) {
    // Escalate to FAIL if almost all critical resume fundamentals are missing
    rules.push({
      id: 'G3-RESUME-REJECT',
      status: STATUS.FAIL,
      title: 'Resume Fails 10-Second Store Manager Scan',
      reason: `${missingCritical.length} of 4 critical resume elements are missing (commute clarity, no-license trap, availability box, transferable proof).`,
      fix: 'Fix at least the critical items above so a manager immediately sees you are reliable, train-connected from Walloon, and ready to roster.',
    });
  }

  return summarizeGate('Gate 3: 1-Page Resume & Manager Scan', rules);
}

/**
 * Deterministic Sapia.ai Behavioral Text Rubric Analyzer
 * Grounded in published Woolworths / Kmart / Bunnings Sapia candidate guidance.
 */
export function analyzeSapiaResponse(rawText) {
  const text = (rawText || '').trim();
  const words = text ? text.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const lower = text.toLowerCase();

  // 1. Check for AI-generated buzzword clichés
  const matchedBuzzwords = AI_BUZZWORDS.filter((phrase) => lower.includes(phrase));

  // 2. Check for specific past-event markers (STAR Situation)
  const situationPattern =
    /\b(last|during|when|at\s+(my|our|school|the)|one\s+(day|saturday|sunday|afternoon|shift|time)|term|carnival|fete|club|sport|volunteer|volunteering|match|event|group\s+project|family|canteen|library|weekend)\b/i;
  const hasSpecificEvent = situationPattern.test(text);

  // 3. Check for personal action ownership ("I" + concrete action verb)
  const actionPattern =
    /\b(i\s+(suggested|helped|organised|organized|checked|listened|calmed|asked|packed|served|fixed|explained|stepped|showed|offered|wrote|cleaned|apologised|apologized|replied|told|split|took|handled|stayed|covered|made|called|sorted|handed|pointed))\b/i;
  const hasPersonalAction = actionPattern.test(text);

  // 4. Check for outcome / result signal (STAR Result)
  const resultPattern =
    /\b(cleared|finished|resolved|thanked|happy|happier|calm|calmer|on\s+time|within|sold|nobody|no\s+one|wrong\s+order|next\s+time|next\s+term|again|improved|shorter|faster|worked|ended\s+up|result|learned|back\s+to)\b/i;
  const hasResult = resultPattern.test(text);

  // 5. Generic filler check
  const genericOnly =
    /\b(hard\s+worker|team\s+player|fast\s+learner|always\s+help|really\s+want\s+this\s+job)\b/i.test(text) &&
    !hasSpecificEvent;

  return {
    wordCount,
    matchedBuzzwords,
    hasSpecificEvent,
    hasPersonalAction,
    hasResult,
    genericOnly,
  };
}

/**
 * Gate 4: Portal-Specific Screening Assessment (Sapia.ai / Coles EOI / ALDI Video / IGA Direct Drop)
 */
export function evaluateGate4(state) {
  const store = getStoreById(state.storeId);
  const rules = [];

  if (store.assessmentType === 'sapia') {
    const analysis = analyzeSapiaResponse(state.sapiaText);

    if (analysis.wordCount === 0) {
      rules.push({
        id: 'G4-SAPIA-EMPTY',
        status: STATUS.FAIL,
        title: 'Sapia Chat Interview Not Completed',
        reason: `${store.brand} sends a Sapia interactive chat link after you apply (48-hour window). Leaving it blank ends your application immediately.`,
        fix: 'Write a 50–150 word STAR example in your own words (from school, sport, volunteering, or home) in the simulator box.',
      });
    } else {
      // Word count rule (Bunnings/Sapia official 50–150 word guidance)
      if (analysis.wordCount < 45) {
        rules.push({
          id: 'G4-SAPIA-SHORT',
          status: STATUS.FAIL,
          title: `Sapia Answer Too Short (${analysis.wordCount} words)`,
          reason: 'Sapia\'s NLP model needs substantive detail (~50–150 words per official candidate guidance). Short 1–2 sentence replies give too little behavioural signal.',
          fix: 'Expand to 60–140 words: explain what happened, what YOU specifically did, and how it turned out.',
        });
      } else if (analysis.wordCount > 180) {
        rules.push({
          id: 'G4-SAPIA-LONG',
          status: STATUS.WARN,
          title: `Sapia Answer Slightly Long (${analysis.wordCount} words)`,
          reason: 'Official Sapia guidance suggests ~50–150 words. Overly long answers can lose clarity.',
          fix: 'Tighten your story to 80–140 clear, direct words.',
        });
      } else {
        rules.push({
          id: 'G4-SAPIA-LENGTH-OK',
          status: STATUS.PASS,
          title: `Sapia Word Count On Target (${analysis.wordCount} words)`,
          reason: 'Within the 50–150 word range recommended in official Sapia candidate guidance.',
          fix: null,
        });
      }

      // AI-paste buzzword flag
      if (analysis.matchedBuzzwords.length > 0) {
        rules.push({
          id: 'G4-SAPIA-AI-FLAG',
          status: STATUS.FAIL,
          title: `AI-Generated Style Flagged (${analysis.matchedBuzzwords.slice(0, 3).join(', ')})`,
          reason: 'Woolworths explicitly asks candidates not to use AI assistants during Sapia chats, and Bunnings states AI-sounding answers may be flagged.',
          fix: 'Rewrite in plain, natural everyday words—the way a real 17-year-old actually talks.',
        });
      } else {
        rules.push({
          id: 'G4-SAPIA-VOICE-OK',
          status: STATUS.PASS,
          title: 'Natural Human Tone (No AI Clichés Detected)',
          reason: 'Reads like an authentic candidate response rather than pasted corporate AI text.',
          fix: null,
        });
      }

      // Specific event (Situation)
      if (!analysis.hasSpecificEvent || analysis.genericOnly) {
        rules.push({
          id: 'G4-SAPIA-NO-EVENT',
          status: STATUS.FAIL,
          title: 'Generic Claim Instead of a Real Past Event',
          reason: 'Saying "I am a hard worker and team player" is not a behavioural example. Sapia looks for ONE real event (school, sport, volunteering, or home).',
          fix: 'Start with a specific moment—e.g., "At our school sports carnival last term..." or "During weekend junior sport..."',
        });
      } else {
        rules.push({
          id: 'G4-SAPIA-EVENT-OK',
          status: STATUS.PASS,
          title: 'Specific Real-World Situation Detected',
          reason: 'Grounded in a concrete event (school, sport, volunteering, or family)—explicitly accepted for first jobs.',
          fix: null,
        });
      }

      // Personal action ("I" ownership)
      if (!analysis.hasPersonalAction) {
        rules.push({
          id: 'G4-SAPIA-NO-ACTION',
          status: STATUS.WARN,
          title: 'Weak Personal Ownership ("I" Actions)',
          reason: 'Sapia evaluates what YOU personally did, not only what the group did.',
          fix: 'Add clear "I" verbs: "I suggested...", "I checked...", "I stayed calm and helped..."',
        });
      } else {
        rules.push({
          id: 'G4-SAPIA-ACTION-OK',
          status: STATUS.PASS,
          title: 'Clear Personal Actions ("I" Ownership)',
          reason: 'Shows concrete initiative and personal responsibility.',
          fix: null,
        });
      }

      // Outcome / Result
      if (!analysis.hasResult) {
        rules.push({
          id: 'G4-SAPIA-NO-RESULT',
          status: STATUS.WARN,
          title: 'Missing Clear Outcome / Result',
          reason: 'Finishing your story with what improved or happened next completes the STAR structure.',
          fix: 'Add one closing sentence showing the result (e.g., "The line cleared in 15 minutes and nobody got the wrong order").',
        });
      } else {
        rules.push({
          id: 'G4-SAPIA-RESULT-OK',
          status: STATUS.PASS,
          title: 'STAR Result / Outcome Included',
          reason: 'Closes the loop with a clear positive outcome.',
          fix: null,
        });
      }
    }
  } else if (store.assessmentType === 'coles-eoi') {
    // Coles EOI Matchability + Walkaround Prep
    if (!state.colesMultiStore) {
      rules.push({
        id: 'G4-COLES-SINGLE-STORE',
        status: STATUS.WARN,
        title: 'Narrow Coles EOI Store Radius',
        reason: 'Selecting only Coles Riverlink limits matchability if Riverlink is currently full.',
        fix: 'Select both Coles Riverlink AND Coles Redbank Plaza (both on the $0.50 Ipswich rail line) in your EOI preferences.',
      });
    } else {
      rules.push({
        id: 'G4-COLES-MULTI-STORE',
        status: STATUS.PASS,
        title: 'Multi-Store Rail Corridor EOI Enabled',
        reason: 'Matching across Riverlink + Redbank Plaza maximizes Coles\'s official "matchability" system without needing a car.',
        fix: null,
      });
    }

    if (!state.colesWalkaroundReady) {
      rules.push({
        id: 'G4-COLES-WALKAROUND',
        status: STATUS.WARN,
        title: 'Onsite Walkaround Group Preview Not Prepared',
        reason: 'Coles invites shortlisted Store Team Members to an onsite walkaround interview with up to 3 other candidates.',
        fix: 'Prepare neat closed-in shoes, a friendly greeting, and 2 short stories about teamwork and helping others.',
      });
    } else {
      rules.push({
        id: 'G4-COLES-WALKAROUND-OK',
        status: STATUS.PASS,
        title: 'Coles Onsite Walkaround Interview Ready',
        reason: 'Prepared for Coles\'s 3-candidate store walkaround format.',
        fix: null,
      });
    }
  } else if (store.assessmentType === 'aldi-video') {
    if (!state.aldiVideoReady) {
      rules.push({
        id: 'G4-ALDI-VIDEO-UNREADY',
        status: STATUS.WARN,
        title: 'ALDI One-Way Video / Phone Screen Not Prepared',
        reason: 'ALDI screens Store Assistants via a fast-paced phone or recorded video interview before inviting candidates in-store.',
        fix: 'Rehearse a crisp 60-second answer covering pace, multitasking, physical reliability, and Walloon train punctuality.',
      });
    } else {
      rules.push({
        id: 'G4-ALDI-VIDEO-OK',
        status: STATUS.PASS,
        title: 'ALDI Video / Phone Screen Prepared',
        reason: 'Ready to demonstrate speed, reliability, and clear communication on ALDI\'s video/phone stage.',
        fix: null,
      });
    }
  } else if (store.assessmentType === 'direct-drop') {
    if (state.igaDropTiming === 'friday-rush') {
      rules.push({
        id: 'G4-IGA-RUSH-HOUR',
        status: STATUS.FAIL,
        title: 'Poor In-Store Drop Timing (Peak Rush)',
        reason: 'Handing in a resume during Friday evening or weekend rush forces busy staff to toss it in a back-office pile where managers never see it.',
        fix: 'Walk in Tuesday or Wednesday between 10:00 AM and 2:00 PM, dressed neatly, and ask politely if the Store Manager has 30 seconds.',
      });
    } else if (state.igaDropTiming === 'online-only') {
      rules.push({
        id: 'G4-IGA-ONLINE-ONLY',
        status: STATUS.WARN,
        title: 'Missed IGA Walloon\'s Biggest Local Advantage',
        reason: 'Independent stores like IGA Walloon hire fast from local walk-ins who can cover short-notice shifts on foot.',
        fix: 'Visit 2 Queen St, Walloon in person Tue–Wed 10am–2pm with your 1-page resume and smile.',
      });
    } else {
      rules.push({
        id: 'G4-IGA-DIRECT-PASS',
        status: STATUS.PASS,
        title: 'Optimal Quiet-Hour Local Manager Drop (Tue–Wed 10am–2pm)',
        reason: 'Walking into IGA Walloon during quiet hours puts your 1-page resume directly in the Store Manager\'s hand—zero corporate ATS queue.',
        fix: null,
      });
    }
  }

  return summarizeGate(`Gate 4: Portal Assessment (${store.portalName})`, rules);
}

/**
 * Gate 5: Converting Online Status Into an Actual Interview Call
 */
export function evaluateGate5(state) {
  const store = getStoreById(state.storeId);
  const rules = [];

  if (!state.voicemailReady) {
    rules.push({
      id: 'G5-VOICEMAIL',
      status: STATUS.WARN,
      title: 'Phone Voicemail / Email Alert Risk',
      reason: 'Store managers often call once from a store landline or private number during school hours and send Sapia links with a 48-hour expiry.',
      fix: 'Set up a polite, clear voicemail greeting and check your email + spam folder every afternoon.',
    });
  } else {
    rules.push({
      id: 'G5-VOICEMAIL-OK',
      status: STATUS.PASS,
      title: 'Callback & 48-Hour Link Hygiene Active',
      reason: 'Polite voicemail enabled and daily email checks prevent missed Sapia deadlines or missed interview callbacks.',
      fix: null,
    });
  }

  if (store.id !== 'iga-walloon') {
    if (state.followUpInStore) {
      rules.push({
        id: 'G5-FOLLOWUP-OK',
        status: STATUS.PASS,
        title: 'Quiet-Hour In-Store Follow-Up Planned',
        reason: 'After applying online and finishing Sapia/EOI, visiting the store Tue–Wed 10am–2pm (or after school ~3:45pm) with a 1-page resume noting your online Application ID helps managers pull your profile out of the talent pool.',
        fix: null,
      });
    } else {
      rules.push({
        id: 'G5-FOLLOWUP-PASSIVE',
        status: STATUS.WARN,
        title: 'Passive Wait in Online Queue',
        reason: 'Even strong online profiles can sit untouched in a talent pool for weeks during non-peak hiring.',
        fix: 'Pair your online application with a polite 30-second quiet-hour store visit (with your online reference number) and apply across 4–5 Riverlink/Walloon stores simultaneously.',
      });
    }
  } else {
    rules.push({
      id: 'G5-LOCAL-FOLLOWUP',
      status: STATUS.PASS,
      title: 'Local Follow-Up Advantage',
      reason: 'Living in Walloon lets you politely check back in 1 week later while picking up groceries—staying top of mind without being pushy.',
      fix: null,
    });
  }

  return summarizeGate('Gate 5: Manager Shortlist & Interview Conversion', rules);
}

function summarizeGate(name, rules) {
  const failCount = rules.filter((r) => r.status === STATUS.FAIL).length;
  const warnCount = rules.filter((r) => r.status === STATUS.WARN).length;
  const status = failCount > 0 ? STATUS.FAIL : warnCount > 0 ? STATUS.WARN : STATUS.PASS;
  return { name, status, failCount, warnCount, rules };
}

/**
 * Full 5-Gate End-to-End Deterministic Simulation
 */
export function runSimulation(state) {
  const store = getStoreById(state.storeId);
  const department = getDepartmentById(state.departmentId);

  const gates = [
    evaluateGate1(state),
    evaluateGate2(state),
    evaluateGate3(state),
    evaluateGate4(state),
    evaluateGate5(state),
  ];

  const firstFailGate = gates.find((g) => g.status === STATUS.FAIL) || null;
  const totalFails = gates.reduce((sum, g) => sum + g.failCount, 0);
  const totalWarns = gates.reduce((sum, g) => sum + g.warnCount, 0);

  let verdict;
  let verdictHeadline;
  let verdictSummary;

  if (firstFailGate) {
    verdict = 'AUTO_REJECTED';
    verdictHeadline = `Blocked at ${firstFailGate.name}`;
    verdictSummary = `Your application hits ${totalFails} hard gate failure${totalFails === 1 ? '' : 's'} before reaching a hiring manager. Fix the red items below to clear the portal.`;
  } else if (totalWarns > 0) {
    verdict = 'TALENT_POOL_HOLD';
    verdictHeadline = 'Cleared Hard Gates — Risk of Sitting in Talent Pool';
    verdictSummary = `You pass all legal and ATS knockouts, but ${totalWarns} warning${totalWarns === 1 ? '' : 's'} weaken your shortlist priority. Tightening those items moves you from passive pool to interview call.`;
  } else {
    verdict = 'INTERVIEW_READY';
    verdictHeadline = 'All 5 Real-World Gates Cleared — Interview-Ready';
    verdictSummary = `Every legal rule, Walloon transit check, ATS filter, assessment rubric, and shortlist move passed cleanly for ${store.name}.`;
  }

  const allFixes = gates
    .flatMap((g) => g.rules.filter((r) => r.status !== STATUS.PASS && r.fix).map((r) => ({
      gate: g.name,
      status: r.status,
      title: r.title,
      fix: r.fix,
    })));

  return {
    store,
    department,
    gates,
    verdict,
    verdictHeadline,
    verdictSummary,
    totalFails,
    totalWarns,
    allFixes,
  };
}

/**
 * Deterministic Matrix Comparison Across ALL Real Walloon-Reachable Stores
 * Uses the candidate's EXACT current answers (never random data) to rank real local paths.
 */
export function compareAllWalloonPaths(state) {
  return STORES.map((store) => {
    // Pick the candidate's chosen department if that store offers it; otherwise default to the store's safest valid entry department
    const deptId = store.allowedDepartments.includes(state.departmentId)
      ? state.departmentId
      : store.allowedDepartments[0];

    const simulated = runSimulation({
      ...state,
      storeId: store.id,
      departmentId: deptId,
    });

    return {
      store,
      department: simulated.department,
      verdict: simulated.verdict,
      totalFails: simulated.totalFails,
      totalWarns: simulated.totalWarns,
      firstBlocker: simulated.allFixes[0] || null,
    };
  }).sort((a, b) => {
    const rank = { INTERVIEW_READY: 0, TALENT_POOL_HOLD: 1, AUTO_REJECTED: 2 };
    if (rank[a.verdict] !== rank[b.verdict]) return rank[a.verdict] - rank[b.verdict];
    if (a.totalFails !== b.totalFails) return a.totalFails - b.totalFails;
    if (a.totalWarns !== b.totalWarns) return a.totalWarns - b.totalWarns;
    return a.store.commute.durationMinutes - b.store.commute.durationMinutes;
  });
}
