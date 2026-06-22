# Car Lease Research Agent Design

**Date:** 2026-06-21  
**Status:** Design Approved  
**Scope:** Claude Code skill for comparing car lease vs buy options across California

---

## Purpose

Build a Claude Code skill that helps users research and compare car lease and purchase options. The agent searches lease prices across California, calculates total costs based on user parameters, and compares lease vs buy-with-loan scenarios. Results are stored persistently and updated daily via a scheduled background job.

---

## Architecture Overview

**Three main components:**

1. **Interactive Skill** — User-facing Claude Code interface. Prompts user for car preferences, down payment, lease term, mileage, loan term. Executes search, calculates comparisons, stores results.

2. **Daily Scheduled Agent** — Background job runs once per day. Refreshes prices for previously searched cars, updates JSON with new data. Keeps dashboard current without user intervention.

3. **Data & Dashboard** — JSON file stores search results with timestamps. Interactive HTML dashboard reads from JSON, displays sortable/filterable table of lease and buy options.

---

## User Workflow

**Initial search:**
```
User runs skill → 
  "Which cars to research?" (e.g., Tesla Model 3, Honda Accord, Toyota Camry)
  "Down payment?" ($5,000)
  "Lease term in months?" (36)
  "Annual miles?" (12,000)
  "Loan term in months?" (60)
→ Skill scrapes data → Calculates totals → Saves JSON → Opens HTML dashboard
```

**Daily updates:**
```
Scheduled agent runs at fixed time (e.g., 8am daily) →
  Fetches latest prices for all previously searched cars →
  Updates JSON file → HTML dashboard auto-reflects new data
```

---

## Data Model

**JSON structure (`search-results.json`):**

```json
{
  "searches": [
    {
      "id": "search-001",
      "timestamp": "2026-06-21T10:30:00Z",
      "parameters": {
        "cars": ["Tesla Model 3", "Honda Accord"],
        "downPayment": 5000,
        "leaseMonths": 36,
        "annualMiles": 12000,
        "loanMonths": 60
      },
      "results": [
        {
          "make": "Tesla",
          "model": "Model 3",
          "trim": "Long Range",
          "leaseMonthly": 425,
          "leaseTotal": 15300,
          "leaseDownPayment": 5000,
          "residualValue": 28000,
          "mileageAllowance": 36000,
          "buyMonthly": 580,
          "buyTotal": 34800,
          "interestRate": 5.2,
          "dealer": "Tesla San Francisco",
          "sourceUrl": "https://...",
          "lastUpdated": "2026-06-21T10:30:00Z"
        }
      ]
    }
  ]
}
```

---

## Components

### 1. Interactive Skill (`src/skill.js`)
- Entry point for Claude Code
- Prompts user for search parameters
- Calls scraper with car list
- Calls calculator for totals
- Calls storage to persist results
- Generates/opens HTML dashboard

### 2. Scraper (`src/scraper.js`)
- Fetches lease prices from Cars.com, Edmunds, dealer sites
- Handles rate limiting, errors, retries
- Parses HTML/JSON responses
- Returns structured data: monthly payment, down payment, residual, mileage, interest rate, dealer, URL
- Falls back gracefully if site unavailable

### 3. Calculator (`src/calculator.js`)
- Computes total lease cost: (monthly × months) + down payment
- Computes total buy cost: (monthly × months) + interest
- Calculates effective monthly cost over lease term
- Ranks options by total cost, by monthly payment, by best value

### 4. Storage (`src/storage.js`)
- Read/write JSON file
- Append new searches with timestamp
- Query historical searches
- Manage file rotation if needed (archive old data)

### 5. Scheduled Agent (`src/scheduled-update.js`)
- Reads last searches from JSON
- Re-scrapes current prices for those cars
- Updates JSON with new timestamps
- Runs via `/schedule` Claude Code skill (daily cron)

### 6. Dashboard (`public/dashboard.html`)
- Reads `search-results.json`
- Interactive table: sort by lease monthly, total cost, buy monthly, value rating
- Filter by make, trim, dealer
- Show search timestamp, data age
- Color code best deals
- Display search history (previous searches available to reload)

---

## File Structure

```
car-research-agent/
├── src/
│   ├── skill.js              # Interactive CLI entry point
│   ├── scraper.js            # Web scraping logic
│   ├── calculator.js         # Cost calculations
│   ├── storage.js            # JSON persistence
│   └── scheduled-update.js   # Daily refresh job
├── data/
│   └── search-results.json   # Auto-generated, stores all results
├── public/
│   └── dashboard.html        # Interactive UI
├── package.json
├── .claude/settings.json     # Claude Code config
└── README.md
```

---

## Data Flow

**Interactive flow:**
```
skill.js receives user input
  → scraper.js fetches prices
  → calculator.js computes totals
  → storage.js saves JSON
  → dashboard.html opens (reads JSON)
```

**Daily refresh flow:**
```
Scheduled agent (via /schedule)
  → reads last searches from JSON
  → scraper.js fetches fresh prices
  → calculator.js computes new totals
  → storage.js updates JSON with new timestamp
  → (no HTML interaction, just data update)
```

---

## Success Criteria

- [x] Interactive skill prompts user for search parameters
- [x] Scraper retrieves lease/purchase prices from multiple sources
- [x] Calculator accurately computes lease totals, loan totals, comparisons
- [x] JSON persists results with history
- [x] HTML dashboard displays data, sortable, filterable
- [x] Scheduled agent runs daily, refreshes prices
- [x] Dashboard reflects updated prices without user action

---

## Known Constraints & Decisions

**Web scraping complexity:** Modern sites use JavaScript rendering. Will use headless browser or API fallbacks where available. May require user to provide manual data entry option if scraping fails.

**Data source limits:** Prices vary by location, dealer, inventory. Results are point-in-time snapshots. Daily updates help but won't capture all variations.

**Scope limit:** MVP focuses on lease vs buy comparison. Future: monthly payment breakdowns, warranty comparisons, insurance estimates.

---

## Next Steps

1. Implementation plan (via writing-plans skill)
2. Scaffold project structure
3. Build scraper with one data source (e.g., Cars.com)
4. Implement calculator
5. Build storage layer
6. Create interactive skill
7. Build HTML dashboard
8. Add scheduled agent
9. Test end-to-end
