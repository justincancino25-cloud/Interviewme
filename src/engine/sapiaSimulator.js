// Sapia.ai Multi-Question Behavioural & HEXACO Competency Simulator
// Grounded in published Woolworths / Kmart / Bunnings Sapia candidate guidance:
// - Untimed written chat interview, 48-hour expiry window
// - Target 50-150 words per answer
// - Evaluates STAR specificity + HEXACO retail traits (Customer Warmth, Teamwork, Composure, Conscientiousness, Accountability)
// - Explicitly warns against AI-generated copy-paste answers

import { AI_BUZZWORDS } from '../data/walloonRetailData.js';

export const SAPIA_QUESTIONS = [
  {
    id: 'q1-customer',
    label: 'Q1 · Helping Someone Upset or Confused (Customer Warmth & Composure)',
    prompt: 'Tell me about a time you helped someone who was upset, frustrated, or stuck. What did you do and what happened?',
    traitName: 'Customer Warmth & Composure',
    traitPattern: /\b(calm|listened|listen|patient|kind|asked|helped|explained|showed|reassured|smile|polite|comfort|upset|frustrated|confused|stuck)\b/i,
  },
  {
    id: 'q2-teamwork',
    label: 'Q2 · Busy Rush / Working in a Team (Agreeableness & Pace)',
    prompt: 'Describe a time you worked with others when things got really busy or behind schedule. What role did you take?',
    traitName: 'Teamwork & Initiative',
    traitPattern: /\b(team|split|together|suggested|stepped\s+in|covered|shared|helped|pitched\s+in|organised|organized|queue|line|rush|busy|group|partner|mates|teammates)\b/i,
  },
  {
    id: 'q3-mistake',
    label: 'Q3 · Owning a Mistake or Learning Fast (Honesty & Conscientiousness)',
    prompt: 'Tell me about a time you made a mistake or had to learn something quickly. How did you handle it?',
    traitName: 'Accountability & Reliability',
    traitPattern: /\b(mistake|admitted|owned|apologised|apologized|honest|straight\s+away|immediately|fixed|check|checked|checklist|label|wrote\s+down|notes|practised|practiced|learned|prevent|never\s+happened\s+again)\b/i,
  },
];

export const SAPIA_PRESET_ANSWERS = {
  strong: {
    'q1-customer':
      'While volunteering at my local library after school, an older visitor became frustrated because he could not print a Centrelink form saved on his phone before closing time. Instead of taking his phone away, I calmly asked where he got stuck and walked him step by step through emailing the file to the library printer. I printed two copies so he had a spare and wrote the three steps on a small card for next time. He thanked me and came back the following week able to do it on his own.',
    'q2-teamwork':
      'At our school sports carnival last term, four of us ran the canteen during the lunch rush when the queue got huge and orders started getting mixed up. I suggested splitting into clear stations: one person taking orders on a notepad, one cooking, one packing cold drinks, and one handling cash. I took the drink and snack packing station because I knew where all the stock was kept. Within fifteen minutes the line dropped right down, nobody received the wrong order, and the teacher asked me back for the next carnival.',
    'q3-mistake':
      'During a Saturday junior sport fundraiser, I accidentally packed the wrong price list for the afternoon shift so the next volunteer was charging the old drink prices. As soon as I noticed while tidying up, I told the coordinator straight away instead of hiding it, corrected the sign, and recalculated the float with her so the tally was accurate. Before the next game I typed a bold date on the top of the current sheet and taped it inside the cash box lid so the mistake never happened again.',
  },
  weak: {
    'q1-customer':
      'I am always friendly and polite to customers and I stay calm under pressure.',
    'q2-teamwork':
      'I am a great team player and a hard worker who loves helping my team get things done fast.',
    'q3-mistake':
      'I learn really quickly and try not to make mistakes because I really want this job.',
  },
  aiPasted: {
    'q1-customer':
      'In a dynamic fast-paced environment, I spearheaded a holistic customer-centric approach to delve into stakeholder pain points and foster seamless synergy. This experience was a testament to my unwavering commitment to elevating service excellence.',
    'q2-teamwork':
      'Leveraging collaborative excellence in a high-pressure environment, I meticulously orchestrated cross-functional workflows where communication was paramount to driving optimal team outcomes.',
    'q3-mistake':
      'Viewing every setback as a holistic learning tapestry, I proactively leveraged feedback loops to foster meticulous operational accountability and elevate future performance.',
  },
};

const SITUATION_PATTERN =
  /\b(last|during|when|while|at\s+(my|our|school|the)|one\s+(day|saturday|sunday|afternoon|shift|time)|term|carnival|fete|club|sport|volunteer|volunteering|match|event|group\s+project|family|canteen|library|weekend|fundraiser)\b/i;

const ACTION_PATTERN =
  /\b(i\s+(suggested|helped|organised|organized|checked|listened|calmed|asked|packed|served|fixed|explained|stepped|showed|offered|wrote|cleaned|apologised|apologized|replied|told|split|took|handled|stayed|covered|made|called|sorted|handed|pointed|printed|walked|typed|taped|recalculated|noticed))\b/i;

const RESULT_PATTERN =
  /\b(cleared|finished|resolved|thanked|happy|happier|calm|calmer|on\s+time|within|sold|nobody|no\s+one|wrong\s+order|next\s+time|next\s+term|next\s+carnival|next\s+game|again|improved|shorter|faster|dropped|worked|ended\s+up|result|learned|accurate|on\s+his\s+own|never\s+happened\s+again)\b/i;

export function evaluateSingleSapiaAnswer(question, rawText) {
  const text = (rawText || '').trim();
  const words = text ? text.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const lower = text.toLowerCase();

  const buzzwords = AI_BUZZWORDS.filter((phrase) => lower.includes(phrase));
  const hasSituation = SITUATION_PATTERN.test(text);
  const hasAction = ACTION_PATTERN.test(text);
  const hasResult = RESULT_PATTERN.test(text);
  const hasTraitSignal = question.traitPattern.test(text);

  let status = 'PASS';
  const notes = [];

  if (wordCount === 0) {
    status = 'FAIL';
    notes.push('Left blank.');
  } else {
    if (buzzwords.length > 0) {
      status = 'FAIL';
      notes.push(`AI-style buzzwords flagged (${buzzwords.slice(0, 3).join(', ')}).`);
    }
    if (wordCount < 45) {
      status = 'FAIL';
      notes.push(`Too short (${wordCount} words; Sapia recommends 50–150 words).`);
    } else if (wordCount > 185) {
      if (status === 'PASS') status = 'WARN';
      notes.push(`Long (${wordCount} words; tighten closer to 80–150 words).`);
    }
    if (!hasSituation) {
      status = 'FAIL';
      notes.push('Generic claim instead of ONE specific real event.');
    }
    if (!hasAction) {
      if (status === 'PASS') status = 'WARN';
      notes.push('Weak personal "I" action verbs.');
    }
    if (!hasResult) {
      if (status === 'PASS') status = 'WARN';
      notes.push('Missing clear outcome/result at the end.');
    }
    if (!hasTraitSignal) {
      if (status === 'PASS') status = 'WARN';
      notes.push(`Weak ${question.traitName} signal.`);
    }
  }

  return {
    questionId: question.id,
    traitName: question.traitName,
    wordCount,
    buzzwords,
    hasSituation,
    hasAction,
    hasResult,
    hasTraitSignal,
    status,
    notes,
  };
}

export function evaluateSapiaInterview(answersById, completedWithin48h = true) {
  if (!completedWithin48h) {
    return {
      tier: 'EXPIRED',
      status: 'FAIL',
      perQuestion: [],
      aiFlaggedCount: 0,
      summary: 'Sapia chat invitation expired after 48 hours—application automatically closed before a manager ever saw it.',
    };
  }

  const perQuestion = SAPIA_QUESTIONS.map((q) => evaluateSingleSapiaAnswer(q, answersById?.[q.id] || ''));
  const failCount = perQuestion.filter((p) => p.status === 'FAIL').length;
  const warnCount = perQuestion.filter((p) => p.status === 'WARN').length;
  const aiFlaggedCount = perQuestion.filter((p) => p.buzzwords.length > 0).length;

  let tier;
  let status;
  let summary;

  if (aiFlaggedCount > 0) {
    tier = 'AI_FLAGGED';
    status = 'FAIL';
    summary = `AI-sounding language detected in ${aiFlaggedCount}/3 answers. Woolworths and Bunnings explicitly flag or disallow AI-generated Sapia answers.`;
  } else if (failCount >= 2 || perQuestion.some((p) => p.wordCount === 0)) {
    tier = 'SCREENED_OUT';
    status = 'FAIL';
    summary = `${failCount}/3 answers failed Sapia's depth/specificity bar—placed below the store shortlist cut-off.`;
  } else if (failCount === 1 || warnCount >= 2) {
    tier = 'MID_POOL';
    status = 'WARN';
    summary = 'Completed Sapia cleanly enough to avoid auto-rejection, but sits in the middle talent pool behind stronger STAR responses.';
  } else {
    tier = 'TOP_SHORTLIST';
    status = 'PASS';
    summary = 'All 3 behavioural responses hit 50–150 words with natural voice, real examples, personal "I" actions, and strong HEXACO retail signals → ranked in Top Shortlist Band.';
  }

  return {
    tier,
    status,
    perQuestion,
    aiFlaggedCount,
    summary,
  };
}
