# Interviewme

A **real Multi-Agent Retail Hiring Simulator** for a **17-year-old without a driver's license living in Walloon, QLD (4306)**.

Zero synthetic datasets. Zero hardcoded fake point scores. Independent AI agents—an **ATS & Sapia.ai Screener Agent** and a skeptical **Queensland Store Manager Agent**—read your actual pasted resume, your actual weekly shift clock times, and your actual written Sapia answers, grounded in real Queensland law and Walloon Station's hourly T1 train timetable.

## What's Inside

- **[SIMULATION_REPORT.md](SIMULATION_REPORT.md)** — Full unscripted results from our live 6-agent Walloon experiment (`Liam` vs. `Jordan` vs. `Chloe` across ATS/Sapia, IGA Walloon, Kmart Riverlink, and Woolworths Riverlink) plus the 5 real-world catches the agents uncovered.
- **[RESEARCH.md](RESEARCH.md)** — Verified primary-source facts (Translink T1 Walloon timetables & \$0.50 flat fares, Fair Work `MA000004` 60% 17yo rate, QLD under-18 tobacco & liquor laws, Woolworths/Kmart/Coles/ALDI/IGA hiring steps).
- **`src/agents/multiAgentRunner.js` & `src/agents/agentPrompts.js`** — Real multi-agent orchestrator calling independent LLM agents (Google Gemini or OpenAI API) in sequence—Store Manager Agent only sees applications that survive the ATS/Sapia Agent.
- **`src/engine/transitSimulator.js`** — Clock-accurate Walloon Station T1 rail physics (`:13` outbound → `:40` Riverlink; `:34 → :47` return).
- **`src/cli/runAgents.js`** — Run live multi-agent simulations straight from your terminal.

## Run Locally

```bash
# 1. Verify grounded physics & multi-agent prompt tests
npm test

# 2. Launch the web UI (includes live multi-agent runner + 6-agent experiment replay)
npm run serve
# Open http://localhost:4173

# 3. Or run live independent AI agents directly from CLI
GEMINI_API_KEY=your_key npm run agents
```