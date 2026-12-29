# 30-Applicant Multi-Agent Hiring Simulation — Walloon, QLD (17yo, No License)

We ran **36 independent AI agents** blindly (no hardcoded point scores, no agent seeing another agent's private notes):
- **10 "You" scenarios** (`YOU-01` to `YOU-10`): All age 17, Walloon QLD 4306, **no driver's license**, testing different application mistakes and strategies.
- **20 competing locals** (`COMP-01` to `COMP-20`): Realistic Ipswich/Walloon/Booval/Brassall/Rosewood/Springfield job seekers aged 15–42.
- **3 ATS & Sapia.ai Screener Agents** (screening all 30 raw applications in batches of 10).
- **3 Queensland Store Manager Agents** (**IGA Walloon**, **Kmart Riverlink**, and **Woolworths Riverlink**), each picking **one final hire** from the real pool.

---

## Final Hiring Results (Who Actually Got Each Job)

| Store | Final Hire (Won the Job) | Backup / Other Interviewees | How the 10 "You" Walloon 17yo Scenarios Fared |
|---|---|---|---|
| **IGA Walloon** (`2 Queen St`) | **COMP-19 — Jordan Hayes** (18, Flinders View, P1 car, 6 mos IGA Ripley, 18+ tobacco cleared, 70% rate, Tue 10:15am walk-in) | **Runner-Up (Interview/Trial):** **YOU-10 — Sam Reid** (17, Walloon, 10-min walk, 60%) · Reserve: **YOU-03 — Lachlan Reid** | **0 hired**, **1 runner-up interview** (`YOU-10`), `YOU-03` right behind in reserve. |
| **Kmart Riverlink** (`North Ipswich`) | **COMP-04 — Chloe Henderson** (17, North Ipswich, 8-min walk, 6 mos McDonald's crew, 60% rate, Thu–Sun + holidays) | **#2:** **COMP-16 — Mia Taylor** (16, Booval, 50%, older sister works at Kmart) · **#3:** **COMP-19 — Jordan Hayes** (18, 70%) | **0 hired, 0 Top-3 interviews.** `YOU-03` ranked best of the Walloon trio (kept on file for holidays). |
| **Woolworths Riverlink** (`North Ipswich`) | **COMP-09 — Chloe Martin** (19, Booval, P2 car, 1 yr Coles Booval checkouts + online picking, 18+ tobacco cleared, 7 days 6am–10pm, 80–85% rate) | **#2:** **COMP-20 — Mark Henderson** (42, East Ipswich, 5 yrs Woolies Booval, 100%) · **#3:** **COMP-19 — Jordan Hayes** (18, 70%) | **0 hired, 0 Top-3 interviews.** `YOU-03` pool, `YOU-02` ghosted, `YOU-10` binned. |

*Note on the earlier smaller 6-agent test (Jordan vs. Liam vs. Chloe):* **Jordan** (prepared 17yo, Walloon) won **IGA Walloon** and **Kmart Riverlink**; **Chloe** (19yo, Brassall w/ car) won **Woolworths Riverlink**. When we added **20 real local competitors**, the honest reality got much tougher—especially against locals who walk to Riverlink with paid Maccas/Coles experience, an 18yo with paid IGA experience + tobacco clearance, and a sister staff referral.

---

## All 10 "You" Scenarios (Age 17, Walloon QLD 4306, No License)

| ID | Strategy / Mistake Tested | ATS / Sapia Verdict | Store Manager Outcome | Why |
|---|---|---|---|---|
| **YOU-01** | Uncoached default (clicks "No" transport, no hours/refs, passive Sapia) | **AUTO-REJECTED** | Never seen | Killed at ATS `"No"` transport gate + blank availability/refs. |
| **YOU-02** | Strong online-only (Walloon train, 5pm weekdays, good Sapia, no walk-in) | **SHORTLISTED** | Ghosted in pool (Kmart & Woolies) | No car, no trackwork backup, no face-to-face check-in, 8:30pm weeknight cut-off. |
| **YOU-03** | **Full optimal** (train + trackwork parent backup, Wed 3:45pm check-in, Tue 10:15am IGA walk-in) | **SHORTLISTED** | **Reserve at IGA Walloon**, top Walloon pool pick at Kmart & Woolies | Best Walloon 17yo overall—only beaten by paid Maccas/Coles/IGA experience, 18+ tobacco clearance, or a staff referral. |
| **YOU-04** | ChatGPT / AI-pasted buzzwords (`"delve"`, `"synergy"`, `"testament"`) | **AUTO-REJECTED** | Never seen | Flagged as obvious AI-generated text with zero real STAR events. |
| **YOU-05** | Voicemail OFF, ignores unknown calls, checks Gmail every 4 days | **TALENT POOL HOLD** | Unreachable / stalled | Store managers call from landlines within 24–48h and move on fast. |
| **YOU-06** | Narrow hours (Mon/Wed 5–8pm, Sat 9–3pm — no Thu/Fri/Sun) | **TALENT POOL HOLD** | Binned at IGA Walloon | Missed every painful shift (Thu night, Fri, Sun); Sat 9:10am busy drop-in. |
| **YOU-07** | Bad train clock times (4pm weekdays, Thu 8:30pm, Sat 5:30am) | **TALENT POOL HOLD** | Cannot be rostered as submitted | 4pm clashes with Rosewood SHS 3pm bell; Sat 5:30am is before first 6:13am train. |
| **YOU-08** | QLD legal trap (Woolworths Tobacco Counter + BWS Liquor at 17) | **AUTO-REJECTED** | Never seen | Queensland law bans under-18s from selling/handling alcohol and smoking products. |
| **YOU-09** | Bad walk-in (Fri 5:15pm peak rush w/ Mum doing the talking) | **TALENT POOL HOLD** | Binned at IGA Walloon | Poor timing + letting a parent speak signals low solo customer readiness. |
| **YOU-10** | Multi-corridor + local-first (IGA Tue 10:15am walk-in, Kmart/Target/BIG W/Coles) | **SHORTLISTED** | **Runner-Up Interview/Trial at IGA Walloon**, pool at Kmart, binned at Woolies | Beat `YOU-03` at IGA Walloon (3 mowing clients + all-day Sun/holidays), lost Riverlink because no trackwork backup & no Riverlink walk-in. |

---

## All 20 Competing Locals (`COMP-01` to `COMP-20`)

| ID | Profile | ATS / Sapia Verdict | Final Outcome |
|---|---|---|---|
| **COMP-01** | Chloe Miller, 15, Ipswich (45%), 5-min walk, Sat/Sun 10–3 only | TALENT POOL HOLD | Too narrow + hypothetical Sapia answers. |
| **COMP-02** | Chloe Martin, 16, Brassall (50%), parent drop-off, netball canteen | SHORTLISTED | Missed Top 3 behind `COMP-16`'s staff referral & paid workers. |
| **COMP-03** | Chloe Nguyen, 16, Goodna (50%), train, **AI-pasted Sapia** | **AUTO-REJECTED** | Killed by obvious ChatGPT buzzwords. |
| **COMP-04** | **Chloe Henderson, 17, N. Ipswich (60%), 8-min walk, 6m Maccas** | **SHORTLISTED** | **HIRED — Kmart Riverlink** (also top under-18 backup at Woolies). |
| **COMP-05** | Lachlan Reed, 17, Yamanto (60%), Red P1 car, sloppy typos/no refs | **AUTO-REJECTED** | Careless CV, no refs, full voicemail. |
| **COMP-06** | Chloe Matthews, 18, Silkstone (70%), car, 1y KFC, 18+ tobacco | SHORTLISTED | Solid backup; blocked Wed/Fri by TAFE. |
| **COMP-07** | Chloe Bennett, 18, Rosewood (70%), no car, 6m kitchenhand, 18+ | TALENT POOL HOLD | Ghosted at IGA Walloon (train from Rosewood + no POS). |
| **COMP-08** | Lachlan Reid, 19, Brassall (80–85%), P2 car, 9m cafe, **no Sun** | TALENT POOL HOLD | Held due to Sunday unavailable + higher wage. |
| **COMP-09** | **Chloe Martin, 19, Booval (80–85%), P2 car, 1y Coles checkout+online** | **SHORTLISTED** | **HIRED — Woolworths Riverlink** (too pricey for Kmart's 1 slot). |
| **COMP-10** | Dylan Reeves, 20, Redbank Plains (90–100%), warehouse, nightfill only | TALENT POOL HOLD | Blunt Sapia + no customer service; nightfill-only pool. |
| **COMP-11** | Lachlan Hayes, 22, Ipswich (100%), car, 2y Cotton On, 7 days | SHORTLISTED | Priced out at 100% adult rate for starter casual slots. |
| **COMP-12** | Priya Nair, 24, Springfield (100%), 24h visa cap, no Sun | TALENT POOL HOLD | Visa hour cap + no Sundays at 100% rate. |
| **COMP-13** | Hannah Reid, 27, Raceview (100%), school hours only (9:30–2:30) | TALENT POOL HOLD | No nights/weekends. |
| **COMP-14** | Dan Miller, 31, Bundamba (100%), former supervisor | TALENT POOL HOLD | Overqualified / flight risk for basic casual checkout. |
| **COMP-15** | Ben Harris, 35, Karalee (100%), wants 30+ hrs/wk, no Sun | TALENT POOL HOLD | Mismatch for small casual retail shifts. |
| **COMP-16** | Mia Taylor, 16, Booval (50%), **older sister works at Kmart** | SHORTLISTED | **#2 Backup Interview — Kmart Riverlink** (referral had no weight at Woolies). |
| **COMP-17** | Toby Miller, 17, Walloon (60%), Red P1 car, Thu/Sat only (no Sun) | TALENT POOL HOLD | Ghosted at IGA Walloon (too narrow, casual effort). |
| **COMP-18** | Callum Reid, 21, Ipswich (100%), **missed 48h Sapia deadline** | **AUTO-REJECTED** | Link expired in Spam folder. |
| **COMP-19** | **Jordan Hayes, 18, Flinders View (70%), P1 car, 6m IGA Ripley, 18+** | **SHORTLISTED** | **HIRED — IGA Walloon** (#3 interview at both Kmart & Woolies!). |
| **COMP-20** | Mark Henderson, 42, East Ipswich (100%), 5y Woolworths Booval | SHORTLISTED | **#2 Runner-Up — Woolworths Riverlink** (binned at Kmart on 100% rate). |

---

## Honest Bottom Line for a Real 17-Year-Old in Walloon (No Car)

1. **In a big 30-person pool for ONE job slot, a clean online application alone is NOT enough.** Against paid Maccas/Coles/IGA teens, 18+ tobacco-cleared workers, and staff referrals, the **only** "You" versions that even got an interview slot were **`YOU-10` (runner-up at IGA Walloon)** and **`YOU-03` (reserve at IGA Walloon & top Walloon pool pick at Riverlink)**.
2. **What actually closes the gap fast:**
   - **Get ANY paid starter shift first** (local servo, Maccas/KFC/Hungry Jack's, local IGA, weekend market stall) — notice how **paid Maccas (`COMP-04`)** and **paid IGA (`COMP-19`)** crushed volunteer-only resumes everywhere.
   - **Use a real referral** if you know anyone (friend, cousin, sibling, classmate) already working inside a store — `COMP-16` jumped straight to #2 at Kmart purely because her sister worked there.
   - **Nail the basics every single time:** Click `"Yes"` to reliable transport (backed by honest train + trackwork plan), keep weekdays at `5:00pm+`, finish on the hour (`8pm`/`9pm`), write plain human Sapia answers (never ChatGPT buzzwords), keep voicemail ON and check Spam daily, and only walk in during quiet mid-week hours (never Friday 5:15pm with a parent talking for you).
   - **Apply wide & time it for big intakes** (Christmas/back-to-school casual waves), when managers hire 5–10 juniors at once instead of 1 slot against a 1-year Coles vet.
