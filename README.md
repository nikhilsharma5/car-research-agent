# Car Lease Research Agent

Claude Code skill for researching and comparing car lease vs buy options across California.

## Installation

```bash
npm install
```

## Usage

### Run Interactive Skill

```bash
npm run skill
```

The skill will prompt you for:
- Car models to research (defaults provided)
- Lease parameters (down payment, months, annual miles)
- Loan parameters (Lexus only: down payment, interest rate, loan term)

Results are saved to `data/search-results.json` and displayed in an interactive HTML dashboard.

### Run Daily Updates

```bash
npm run update
```

Updates prices for previously searched cars and refreshes the dashboard data.

### Run Tests

```bash
npm test
```

## Features

- Interactive CLI for specifying cars and lease/buy parameters
- Web scraping from Cars.com and Edmunds
- Automatic cost calculations (lease vs buy)
- Persistent JSON storage with history
- Interactive HTML dashboard with sorting and filtering
- Daily scheduled price updates

## Project Structure

```
car-research-agent/
├── src/
│   ├── skill.js              # Interactive CLI entry point
│   ├── scraper.js            # Web scraping logic
│   ├── calculator.js         # Cost calculations
│   ├── storage.js            # JSON persistence
│   └── scheduled-update.js   # Daily refresh job
├── public/
│   └── dashboard.html        # Interactive dashboard UI
├── data/
│   └── search-results.json   # Search results storage
├── tests/
│   ├── storage.test.js
│   ├── calculator.test.js
│   └── scraper.test.js
└── package.json
```

## Target Cars

- Lexus RX 350 AWD
- Lexus RC 350 AWD Hybrid
- Volvo XC60 T5 Plus
- Mercedes GLC300
- Audi Q5

## Lease Parameters

- Down payment: $0 or $3,000
- Term: 36 months
- Annual miles: 12,000 or 15,000

## Buy Parameters

- Available for: Lexus models only
- Down payment: $10,000
- Interest rates: 3-4%
- Loan terms: 60 or 72 months
