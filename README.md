# Interviewme

A deterministic, real-world retail application simulator built for a **17-year-old without a driver's license living in Walloon, QLD (4306)**.

Instead of generating fake applicant data or guessed percentages, **Interviewme** simulates the exact real screening gates used by Walloon and Ipswich retail employers—local transit limits, Queensland age laws, ATS knockout questions, peak shift availability, 10-second resume scans, and Sapia.ai / Coles EOI / ALDI / IGA screening rules—so you can see why applications get auto-rejected and the best path to land an interview.

## What's Inside

- **`index.html`, `styles.css`, `src/app.js`** — Interactive 5-gate retail application simulator with live verdict tracking, Sapia chat rubric checker, and a full comparison table across 8 real local stores.
- **`src/data/walloonRetailData.js`** — Verified Walloon Station T1 rail routes ($0.50 flat Translink fares), Riverlink / Booval Fair / IGA Walloon store details, QLD legal rules, and official portal flows.
- **`src/engine/simulatorEngine.js`** — Deterministic rule engine (zero random numbers, zero synthetic data).
- **`RESEARCH.md`** — Primary-source research notes backing every rule in the simulator.
- **`tests/simulator.test.js`** — Automated Node.js tests covering legal knockouts, transit clashes, ATS traps, and Sapia chat scoring.

## How to Run Locally

1. Open a terminal inside the `Interviewme` folder.
2. Run the automated rule tests:
   ```bash
   npm test
   ```
3. Start the simulator in your browser:
   ```bash
   npm run serve
   ```
4. Open `http://localhost:4173` in your browser.