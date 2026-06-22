# Car Lease Research Agent Implementation Plan

> **For agentic workers:** Use superpowers:subagent-driven-development for task-by-task execution.

**Goal:** Claude Code skill researching lease vs buy options for 5 specific car models across California, with persistent storage and daily updates.

**Architecture:** Interactive skill collects parameters, scraper fetches prices, calculator computes totals (lease + buy for Lexus only), storage persists JSON, dashboard displays sortable results, scheduled agent refreshes daily.

**Tech Stack:** Node.js, Claude Code skill, Cheerio, Jest, vanilla JS

**Research Scope:**
- **Cars:** Lexus RX 350 AWD, Lexus RC 350 AWD Hybrid, Volvo XC60 T5 Plus, Mercedes GLC300, Audi Q5
- **Lease params:** $0 or $3000 down, 36 months, 12k or 15k annual miles
- **Buy params:** Lexus only, $10k down, 3-4% interest, 60 or 72 months

---

## Task 1: Project Setup

**Files:** `package.json`, `.claude/settings.json`, `README.md`, `data/search-results.json`

- [ ] Init Node project: `npm init -y`
- [ ] Install: `npm install cheerio axios jest dotenv`
- [ ] Create `package.json` with scripts: `test`, `skill`, `update`
- [ ] Create `.claude/settings.json` with skill config
- [ ] Create `data/search-results.json`: `{"searches":[]}`
- [ ] Create `README.md` with usage instructions
- [ ] Commit: "chore: project setup and dependencies"

---

## Task 2: Storage Module

**Files:** `src/storage.js`, `tests/storage.test.js`

Tests:
- `readSearches()` returns array from JSON
- `addSearch(params)` creates with ID, timestamp, empty results
- `getSearchById(id)` retrieves by ID
- `updateSearchResults(id, results)` appends, updates lastUpdated
- `getLatestSearch()` returns most recent
- `getAllSearches()` returns all searches

Implementation: JSON format with ID, timestamp, parameters, results.
Workflow: Write tests → Run (fail) → Implement → Run (pass) → Commit

---

## Task 3: Calculator Module

**Files:** `src/calculator.js`, `tests/calculator.test.js`

Lease calculation: (monthly × months) + downPayment
Loan calculation: principal + amortized interest over term
Tests cover all calculation methods.
Workflow: Write tests → Implement → Commit

---

## Task 4: Scraper Module

**Files:** `src/scraper.js`, `tests/scraper.test.js`

Scrape Cars.com and Edmunds for target cars.
Parse lease monthly, down payment, mileage, residual.
Merge results, deduplicate, pick best price per trim.
Return normalized array sorted by price.
Workflow: Write tests → Implement → Commit

---

## Task 5: Interactive Skill Entry Point

**Files:** `src/skill.js`

Prompts:
- Confirm cars: Lexus RX 350 AWD, Lexus RC 350 AWD Hybrid, Volvo XC60 T5 Plus, Mercedes GLC300, Audi Q5
- Lease down payments: $0, $3000
- Annual miles: 12k, 15k
- Loan (Lexus only): $10k down, 3-4% rate, 60/72 months

For each combo: scrape → calculate → store
Open dashboard in browser.

---

## Task 6: HTML Dashboard

**Files:** `public/dashboard.html`

Load JSON from `../data/search-results.json`.
Display table: Make, Model, Trim, Year, Lease Monthly, Lease Total, Lease Down, Mileage, Buy Price, Buy Monthly, Buy Total, Interest Rate, Dealer, Source, Data Age.
Sort by column (click header).
Filter by make, mileage.
Highlight best deals (green), OK (yellow), expensive (red).
Show search history.

Vanilla JS, no framework.

---

## Task 7: Scheduled Update Agent

**Files:** `src/scheduled-update.js`

Read JSON, get latest search parameters.
Re-scrape all cars, recalculate, update results with new timestamp.
Log completion, exit 0.
Run via Claude Code `/schedule` (daily cron).

---

## Task 8: Integration & Testing

- [ ] Run skill, confirm all prompts
- [ ] Verify scraper returns data
- [ ] Verify calculator outputs reasonable numbers
- [ ] Verify JSON storage works
- [ ] Open dashboard, verify table renders
- [ ] Test sort, filter, data age display
- [ ] Run scheduled update
- [ ] Verify dashboard refreshes

---

Plan complete. Ready for execution.
