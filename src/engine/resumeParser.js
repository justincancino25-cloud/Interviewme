// Real raw-text Resume Parser & 10-Second Store Manager Scanner.
// Parses ACTUAL pasted resume text—no self-reported checkboxes.

const NEGATIVE_LICENSE_PATTERNS = [
  /\bno\s+(driver'?s?\s+)?licen[cs]e\b/i,
  /\bdon'?t\s+(have\s+a\s+)?(car|drive|licen[cs]e)\b/i,
  /\bdo\s+not\s+(have\s+a\s+)?(car|drive|licen[cs]e)\b/i,
  /\bcannot\s+drive\b/i,
  /\bcan'?t\s+drive\b/i,
  /\bno\s+car\b/i,
  /\bno\s+transport\b/i,
  /\bno\s+vehicle\b/i,
];

const TRANSIT_REASSURANCE_PATTERNS = [
  /\bwalloon\s+station\b/i,
  /\bt1\s+(train|line|rail)\b/i,
  /\b(13[\s-]?min(ute)?s?|direct)\s+train\b/i,
  /\bipswich\s+(train\s+)?line\b/i,
  /\bpublic\s+transport\b/i,
  /\btrain\s+to\s+ipswich\b/i,
  /\btrain\s+to\s+riverlink\b/i,
  /\bwalking\s+distance\b/i,
  /\breliable\s+(public\s+)?transport\b/i,
  /\blocal\s+to\s+walloon\b/i,
];

const AVAILABILITY_TEXT_PATTERNS = [
  /\bavailability\b/i,
  /\b(thu|thursday|sat|saturday|sun|sunday|weekend|after\s+school|school\s+holidays)\b/i,
  /\b\d{1,2}(:\d{2})?\s*(am|pm)\b/i,
];

const TRANSFERABLE_PROOF_PATTERNS = [
  /\b(school|year\s*1[012]|high\s*school|tafe|cert(ificate)?)\b/i,
  /\b(sport|netball|footy|football|rugby|soccer|basketball|cricket|swimming|athletics|club|captain)\b/i,
  /\b(volunteer|volunteering|canteen|fete|fundrais|community|library|church|scout|cadet)\b/i,
  /\b(customer|cash|register|pos|stock|clean|organis|organiz|team|help|assist|event|babysit|lawn|mow|tutor)\b/i,
];

const UNPROFESSIONAL_EMAIL_PATTERN =
  /\b[a-z0-9._%+-]*(420|69|sexy|babe|gamer|killer|boi|skibidi|xoxo|yolo|slayer)[a-z0-9._%+-]*@[a-z0-9.-]+\.[a-z]{2,}\b/i;

export function parseResumeText(rawText, store) {
  const text = (rawText || '').trim();
  const words = text ? text.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;

  const hasPhone = /(?:\+?61\s?4|04)\d{2}[\s-]?\d{3}[\s-]?\d{3}\b/.test(text);
  const emailMatch = text.match(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i);
  const hasEmail = Boolean(emailMatch);
  const unprofessionalEmail = emailMatch ? UNPROFESSIONAL_EMAIL_PATTERN.test(emailMatch[0]) : false;

  const mentionsWalloon = /\bwalloon\b|\b4306\b/i.test(text);
  const transitMatches = TRANSIT_REASSURANCE_PATTERNS.filter((p) => p.test(text));
  const hasTransitReassurance = transitMatches.length > 0;

  const negativeLicenseMatches = [];
  for (const pattern of NEGATIVE_LICENSE_PATTERNS) {
    const m = text.match(pattern);
    if (m) negativeLicenseMatches.push(m[0]);
  }

  const availabilityMatches = AVAILABILITY_TEXT_PATTERNS.filter((p) => p.test(text));
  const hasAvailabilityInResume = availabilityMatches.length >= 2;

  const proofMatches = TRANSFERABLE_PROOF_PATTERNS.filter((p) => p.test(text));
  const hasTransferableProof = proofMatches.length >= 2;

  const hasMultiColumnGlitch = /[│┃║]/.test(text) || /\t{3,}/.test(text);
  const isEmpty = wordCount === 0;
  const isTooShort = wordCount > 0 && wordCount < 45;
  const isTooLong = wordCount > 650;

  const issues = [];
  const strengths = [];

  if (isEmpty) {
    issues.push({
      severity: 'FAIL',
      code: 'RESUME_EMPTY',
      detail: 'No resume text uploaded/pasted. Corporate portals and store managers require an attached resume.',
      fix: 'Paste or write a clean 1-page resume (around 120–300 words) with contact info, Walloon train line, availability, and 2 real examples.',
    });
  } else {
    if (isTooShort) {
      issues.push({
        severity: 'WARN',
        code: 'RESUME_THIN',
        detail: `Resume is very short (${wordCount} words). Managers may assume low effort.`,
        fix: 'Add your school/year level, a 7-day availability block, and 2 short bullet examples from school, sport, volunteering, or home responsibilities.',
      });
    } else if (isTooLong) {
      issues.push({
        severity: 'WARN',
        code: 'RESUME_LONG',
        detail: `Resume is ${wordCount} words (likely 2+ pages). For a 17-year-old first job, keep it strictly 1 page.`,
        fix: 'Trim to 150–350 crisp words so a busy store manager can scan it in 10 seconds.',
      });
    } else {
      strengths.push(`Clean 1-page length (${wordCount} words)`);
    }

    if (!hasPhone || !hasEmail) {
      issues.push({
        severity: 'FAIL',
        code: 'CONTACT_MISSING',
        detail: `Missing ${!hasPhone && !hasEmail ? 'Australian mobile number and email' : !hasPhone ? 'Australian mobile number (04xx)' : 'email address'} in resume text.`,
        fix: 'Put your 04xx mobile number and a clean email address on line 2 of your resume.',
      });
    } else if (unprofessionalEmail) {
      issues.push({
        severity: 'WARN',
        code: 'EMAIL_UNPROFESSIONAL',
        detail: `Email "${emailMatch[0]}" looks casual/unprofessional to a store manager.`,
        fix: 'Use a simple firstname.lastname@gmail.com address.',
      });
    } else {
      strengths.push('Contact details cleanly parsed (mobile + email)');
    }

    if (negativeLicenseMatches.length > 0) {
      issues.push({
        severity: 'WARN',
        code: 'NEGATIVE_LICENSE_PHRASE',
        detail: `Resume explicitly says "${negativeLicenseMatches[0]}". In-store roles don't ask for a license—volunteering what you lack triggers unnecessary manager hesitation.`,
        fix: 'Delete that phrase and replace it with "Walloon QLD 4306 — reliable 13-min T1 train to Ipswich / Riverlink" (or "walking distance in Walloon").',
      });
    } else {
      strengths.push('No self-sabotaging "no license" red flag');
    }

    if (store && store.commute.hourlyTrainConstraint && mentionsWalloon && !hasTransitReassurance) {
      issues.push({
        severity: 'WARN',
        code: 'WALLOON_COMMUTE_DOUBT',
        detail: `Resume lists "Walloon" for a ${store.hub} role without mentioning Walloon Station or reliable train transport. Ipswich managers often assume Walloon teens without cars will struggle to make shifts.`,
        fix: 'Add "(Direct 13-min T1 train from Walloon Station to Ipswich)" right beside your suburb.',
      });
    } else if (hasTransitReassurance || (store && !store.commute.hourlyTrainConstraint && mentionsWalloon)) {
      strengths.push(
        store && !store.commute.hourlyTrainConstraint
          ? 'Shows local Walloon proximity (walking distance to IGA)'
          : 'Reassures manager about direct Walloon Station rail commute'
      );
    }

    if (!hasAvailabilityInResume) {
      issues.push({
        severity: 'WARN',
        code: 'AVAILABILITY_MISSING_IN_RESUME',
        detail: 'No clear availability days/times found inside the resume text. Store managers scan availability first.',
        fix: 'Put a 3-line Availability section right near the top (e.g., Thu 4:30–9pm, Sat 8:30am–5:30pm, Sun 9:30am–5pm, School Holidays full flex).',
      });
    } else {
      strengths.push('Availability hours visible right inside resume');
    }

    if (!hasTransferableProof) {
      issues.push({
        severity: 'WARN',
        code: 'NO_TRANSFERABLE_PROOF',
        detail: 'Little concrete evidence of teamwork, reliability, school, sport, or volunteering found.',
        fix: 'Include 2 short bullet points showing real reliability (e.g., school canteen volunteering, junior sport team, helping run events, or household responsibilities).',
      });
    } else {
      strengths.push('Concrete transferable proof (school / sport / community)');
    }

    if (hasMultiColumnGlitch) {
      issues.push({
        severity: 'WARN',
        code: 'ATS_FORMAT_RISK',
        detail: 'Detected box-drawing or heavy tab formatting that can scramble text in Workday/SuccessFactors ATS parsers.',
        fix: 'Use a clean single-column Word/Google Docs layout exported to PDF.',
      });
    }
  }

  // Generate realistic 10-second Store Manager internal monologue based on parsed signals
  let managerMonologue = '';
  if (isEmpty) {
    managerMonologue = '"Blank attachment—skipping immediately."';
  } else if (!hasPhone) {
    managerMonologue = '"No mobile number on the top of the CV. I don\'t have time to hunt for it—next."';
  } else if (negativeLicenseMatches.length > 0 && !hasTransitReassurance) {
    managerMonologue = `"Hmm, lives in Walloon and literally wrote '${negativeLicenseMatches[0]}'. How are they getting to ${store ? store.hub : 'work'} on a Thursday night? Too risky—moving to next applicant."`;
  } else if (store && store.commute.hourlyTrainConstraint && mentionsWalloon && !hasTransitReassurance) {
    managerMonologue = `"Lives out in Walloon... decent kid, ${hasAvailabilityInResume ? 'availability looks okay' : 'availability isn\'t even listed'}, but I wonder if they have reliable transport into ${store.hub}. Might keep as backup."`;
  } else if (!hasAvailabilityInResume) {
    managerMonologue = '"Okay profile, but I can\'t see their shift hours at a glance. Let me check the next resume that lists Thu/Sat/Sun clearly."';
  } else if (hasTransferableProof && (hasTransitReassurance || (store && !store.commute.hourlyTrainConstraint))) {
    managerMonologue =
      store && !store.commute.hourlyTrainConstraint
        ? '"17, lives right here in Walloon so they can walk in on short notice, solid availability and school/sport reliability. Definitely worth a 10-minute chat."'
        : `"17 (60% junior budget fit), clearly explains the 13-min Walloon train so commute is sorted, great Thu/weekend availability, and real school/sport examples. Put them on the callback list."`;
  } else {
    managerMonologue = '"Looks decent and trainable. Worth checking their portal answers and availability against this week\'s roster."';
  }

  const failCount = issues.filter((i) => i.severity === 'FAIL').length;
  const warnCount = issues.filter((i) => i.severity === 'WARN').length;
  const grade = failCount > 0 ? 'FAIL' : warnCount >= 2 ? 'WEAK' : warnCount === 1 ? 'OK' : 'STRONG';

  return {
    wordCount,
    hasPhone,
    hasEmail,
    unprofessionalEmail,
    mentionsWalloon,
    hasTransitReassurance,
    negativeLicenseMatches,
    hasAvailabilityInResume,
    hasTransferableProof,
    issues,
    strengths,
    managerMonologue,
    grade,
  };
}
