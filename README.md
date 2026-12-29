# Interviewme

A **14-day discrete-event retail application simulator** built specifically for a **17-year-old without a driver's license living in Walloon, QLD (4306)**.

Instead of checklists or fake generated statistics, you put in **what you are actually applying with**—your real pasted resume text, your real weekly shift clock times, and your real written Sapia chat answers—and run a **Day 0 → Day 14 replay** showing exactly how your application goes inside real local retail hiring systems.

## How the Simulation Works

1. **Raw Resume Text Parser (`src/engine/resumeParser.js`)** — Parses your actual pasted text (not checkboxes): checks mobile/email parsing, detects self-sabotaging phrases like `"no driver's license"`, checks whether you reassured Ipswich managers about Walloon's 13-minute train line, and outputs a 10-second Store Manager scan.
2. **Real Walloon Station T1 Train Clock (`src/engine/transitSimulator.js`)** — Tests every shift start and finish time you enter against Queensland Rail's real hourly Walloon departures (`:13` outbound to Ipswich, `:34 → :47` back to Walloon, \$0.50 flat fare) plus the 14-minute Riverlink walk. Flags impossible early opens or stranded late finishes down to the minute.
3. **Sapia.ai 3-Question HEXACO & STAR Evaluator (`src/engine/sapiaSimulator.js`)** — Scores your typed answers to 3 real-style behavioural prompts on word count (50–150w), real-event specificity, personal `"I"` actions, outcomes, HEXACO retail signals, 48-hour expiry, and AI-buzzword flagging.
4. **14-Day Discrete-Event Hiring Replay & Competing Shortlist (`src/engine/hiringSimulation.js`)** — Plays out Day 0 → Day 14 step by step across the ATS knockout filter, Walloon train clock, portal assessment, the store's competing candidate queue (showing how your 60% MA000004 junior wage fit + peak shifts rank against other applicants), school-hour phone callback/voicemail, and quiet-hour store visits. Saves every run so you can edit one thing and compare **Before vs. After**.

## Run Locally

```bash
npm test
npm run serve
```

Then open `http://localhost:4173`. Primary-source research backing every rule is in [RESEARCH.md](RESEARCH.md).