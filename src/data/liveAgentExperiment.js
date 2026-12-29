// Real transcripts & emergent outcomes from our live 6-agent Walloon, QLD simulation run.
// Zero made-up scores—these are verbatim real verdicts produced by independent agents interacting blindly.

export const LIVE_AGENT_EXPERIMENT = {
  summary:
    'We ran 6 independent AI agents blindly—3 applicants (Liam, Jordan, Chloe), 1 ATS/Sapia Screener, and 3 skeptical Queensland Store Managers (IGA Walloon, Kmart Riverlink, Woolworths Riverlink)—with zero hardcoded scores.',
  candidates: [
    {
      id: 'liam',
      name: 'Liam Hayes',
      profile: 'Uncoached 17yo · Walloon QLD 4306 · L-plates only (no car)',
      appliedTo: 'Kmart Riverlink & Woolworths Riverlink',
      keyChoices: [
        'Clicked "No" on Reliable Transport because Mum works afternoons and he didn\'t want to lie about hourly trains.',
        'No availability block or referees on resume; Thu finish 8:30pm (misses 8:34pm Ipswich train → 50-min dead wait).',
        'Short Sapia Q2 ("I just stayed on handing out the bread") signaled passive compliance.',
        'Default Telstra voicemail, ignores landline/No Caller ID calls, checks Gmail every few days.',
      ],
      atsVerdict: 'AUTO_REJECTED',
      atsSummary:
        'Killed in under 60 seconds at the ATS Reliable Transport gate ("No"). Neither Store Manager ever saw his name.',
      storeOutcomes: [
        { store: 'Kmart Riverlink', verdict: 'NEVER SEEN', note: 'Eliminated at ATS before reaching manager.' },
        { store: 'Woolworths Riverlink', verdict: 'NEVER SEEN', note: 'Eliminated at ATS before reaching manager.' },
        { store: 'IGA Walloon', verdict: 'NOT APPLIED', note: 'Waited online only.' },
      ],
    },
    {
      id: 'jordan',
      name: 'Jordan Taylor',
      profile: 'Strategic 17yo · Walloon QLD 4306 · No License / No Car',
      appliedTo: 'Kmart Riverlink, Woolworths Riverlink (non-tobacco), & IGA Walloon',
      keyChoices: [
        'Clicked "Yes" backed by Walloon T1 train (:13 out → :40 Riverlink, :34 back → :47 Walloon, $0.50 flat) & 10-min walk to IGA Walloon.',
        'Named Walloon T1 train & full Thu 4–9pm + Sat/Sun + School Holidays availability right at top of resume; 96% Rosewood SHS attendance + footy canteen EFTPOS + fortnightly lawn mowing + 2 named referees.',
        'Authentic natural-voice STAR Sapia stories (EFTPOS hotspot fix, 4-station P&C sausage sizzle, raffle hamper checklist).',
        'Polite voicemail greeting + Tue 10:15am quiet-hour IGA Walloon walk-in + Wed 3:45pm <20-sec Riverlink check-in.',
      ],
      atsVerdict: 'SHORTLISTED',
      atsSummary:
        'Cleared all QLD statutory, Walloon T1 train, and Sapia HEXACO/STAR checks cleanly—forwarded directly to both Riverlink managers.',
      storeOutcomes: [
        {
          store: 'IGA Walloon (2 Queen St)',
          verdict: 'INTERVIEW + PAID TRIAL',
          note: '10-min walk deletes hourly train/trackwork risk; Tue 10:15am quiet walk-in beat Friday rush; 60% MA000004 wage fit. Manager catch: Rosewood SHS 3pm bell makes 3:30pm start tight—3:45pm is safer.',
        },
        {
          store: 'Kmart Riverlink',
          verdict: '#1 INTERVIEW CALL (BEAT CHLOE)',
          note: 'Won the single open spot over a 19yo with a car because Kmart sells zero tobacco, needs Sunday/Sat-close/holiday cover (Chloe unavailable Sundays), and 60% junior wage fits tight budget. Manager grill: 3pm Rosewood SHS bell vs 3:13pm train (offer 4:45/5pm weekdays!) + QR weekend trackwork Plan B.',
        },
        {
          store: 'Woolworths Riverlink',
          verdict: 'WARM POOL (LOST TO CHLOE)',
          note: 'Lost single hybrid Front-End + eCom spot on structural realities: Chloe can work Mon/Wed/Fri 7am Online Picking, legally cover 18+ tobacco Service Desk breaks, and drive 5 mins from Brassall. Parked at #1 for next weekend junior intake.',
        },
      ],
    },
    {
      id: 'chloe',
      name: 'Chloe Harrison',
      profile: 'Competing 19yo Uni Student · Brassall QLD 4305 · Green P2 Car (5 min away)',
      appliedTo: 'Kmart Riverlink & Woolworths Riverlink',
      keyChoices: [
        '9 months paid cafe POS/rush experience (Pine & Bean Cafe Ipswich) + own car 5–10 min from Riverlink.',
        'Age 19 (80–85% MA000004 wage rate stepping up since Dec 2026) + legal 18+ tobacco Service Desk clearance.',
        'Available Mon/Wed/Fri 7am–9pm, Tue/Thu 5–9:30pm, Sat 8am–5pm — Sunday UNAVAILABLE.',
        'Top-tier paid-work Sapia answers; waited online only (no in-store visit).',
      ],
      atsVerdict: 'SHORTLISTED',
      atsSummary:
        'Top commercial POS proof & 18+ tobacco clearance—forwarded to both managers with Sunday UNAVAILABLE roster flag.',
      storeOutcomes: [
        {
          store: 'Kmart Riverlink',
          verdict: 'PLAN B (LOST TO JORDAN)',
          note: '80–85% wage cost + no Sundays + 5pm Saturday cut-off lost out to 60%-rate Sunday-available Jordan.',
        },
        {
          store: 'Woolworths Riverlink',
          verdict: '#1 INTERVIEW CALL (BEAT JORDAN)',
          note: 'Mon/Wed/Fri 7am Online Picking + 18+ Service Desk tobacco clearance + 5-min car + paid POS won Woolworths.',
        },
      ],
    },
  ],
  emergentDiscoveries: [
    {
      title: 'Rosewood SHS 3:00pm Bell Trap (Caught by Both Kmart & IGA Managers)',
      detail:
        'The hourly train leaves Rosewood ~3:06pm / Walloon 3:13pm. Listing 4:00pm weekday Riverlink starts (or 3:30pm at IGA Walloon) is dangerously tight after a 3pm school bell. Offer 4:45pm/5:00pm weekday starts at Riverlink and 3:45pm at IGA Walloon.',
    },
    {
      title: 'Thursday 8:30pm Dead-Wait Trap (Caught by ATS Screener)',
      detail:
        'Finishing at 8:30pm + 14-min walk misses the 8:34pm Ipswich → Walloon train, stranding you for 50 minutes until 9:34pm. Always align finishes on the hour (8:00pm or 9:00pm) to catch the :34 return cleanly.',
    },
    {
      title: 'Queensland Rail Weekend Trackwork Plan B (Caught by Both Riverlink Managers)',
      detail:
        'Ipswich managers know QR weekend trackwork replaces trains with slow rail buses. Having an honest backup lift plan for trackwork weekends is the #1 interview question you will get grilled on.',
    },
    {
      title: 'Kmart Riverlink & IGA Walloon Beat Woolworths as Your First Win at 17',
      detail:
        'At Woolworths, QLD\'s 18+ tobacco law blocks under-18s from relieving Service Desk breaks and school blocks 7am weekday eCom picking. At Kmart (zero tobacco) and IGA Walloon (10-min walk), a reliable 60%-rate 17yo genuinely beats an experienced 19yo with a car.',
    },
  ],
};
