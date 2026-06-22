#!/usr/bin/env node

const readline = require('readline');
const path = require('path');
const { addSearch, updateSearchResults } = require('./storage');
const { scrapeAllCars } = require('./scraper');
const { calculateLeaseTotal, calculateLoanTotal, calculateMonthlyPayment, calculateMonthlyRate } = require('./calculator');

const CARS = [
  'Lexus RX 350 AWD',
  'Lexus RC 350 AWD Hybrid',
  'Volvo XC60 T5 Plus',
  'Mercedes GLC300',
  'Audi Q5'
];

const DOWN_PAYMENTS_LEASE = [0, 3000];
const LEASE_MONTHS = 36;
const ANNUAL_MILES = [12000, 15000];
const DOWN_PAYMENT_BUY = 10000;
const INTEREST_RATES = [3, 4];
const LOAN_MONTHS = [60, 72];

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function prompt(question) {
  return new Promise(resolve => {
    rl.question(question, resolve);
  });
}

async function confirmDefaults(question, defaults) {
  const answer = await prompt(`\n${question} ${JSON.stringify(defaults)}? (y/n): `);
  return answer.toLowerCase() === 'y';
}

async function main() {
  console.log('\n=== Car Lease Research Agent ===\n');

  // Confirm cars
  const carsOk = await confirmDefaults('Cars:', CARS);
  if (!carsOk) {
    console.log('Skipped.');
    rl.close();
    return;
  }

  // Confirm lease down payments
  const downPaymentsOk = await confirmDefaults('Lease down payments ($):', DOWN_PAYMENTS_LEASE);
  if (!downPaymentsOk) {
    console.log('Skipped.');
    rl.close();
    return;
  }

  // Confirm annual miles
  const milesOk = await confirmDefaults('Annual miles:', ANNUAL_MILES);
  if (!milesOk) {
    console.log('Skipped.');
    rl.close();
    return;
  }

  // Confirm loan params
  console.log('\nLoan params (Lexus only):');
  console.log(`  Down payment: $${DOWN_PAYMENT_BUY}`);
  console.log(`  Interest rates: ${INTEREST_RATES}%`);
  console.log(`  Loan terms: ${LOAN_MONTHS} months`);
  const loanOk = await confirmDefaults('Confirm?', 'y/n');
  if (!loanOk) {
    console.log('Skipped.');
    rl.close();
    return;
  }

  rl.close();

  // Build search parameters
  const parameters = {
    cars: CARS,
    downPaymentsLease: DOWN_PAYMENTS_LEASE,
    leaseMonths: LEASE_MONTHS,
    annualMiles: ANNUAL_MILES,
    downPaymentBuy: DOWN_PAYMENT_BUY,
    interestRates: INTEREST_RATES,
    loanMonths: LOAN_MONTHS
  };

  console.log('\nStarting research...\n');

  // Add search to storage
  const search = addSearch(parameters);
  const searchId = search.id;

  const allResults = [];

  // Scrape for each lease combination
  for (const downPayment of DOWN_PAYMENTS_LEASE) {
    for (const miles of ANNUAL_MILES) {
      console.log(`Scraping lease prices (down: $${downPayment}, miles: ${miles})...`);
      const scrapedResults = scrapeAllCars(CARS, miles);

      if (scrapedResults.length === 0) {
        console.warn(`  ⚠ No results found for ${downPayment}/${miles}`);
        continue;
      }

      // Calculate lease totals
      for (const result of scrapedResults) {
        const leaseTotal = calculateLeaseTotal(result, LEASE_MONTHS, downPayment);
        result.leaseTotal = leaseTotal;
        result.leaseDownPayment = downPayment;
        result.leaseTerm = LEASE_MONTHS;
        result.annualMiles = miles;
        result.lastUpdated = new Date().toISOString();
        allResults.push(JSON.parse(JSON.stringify(result)));
      }
    }
  }

  // Calculate buy totals for Lexus only
  console.log('\nCalculating loan totals (Lexus only)...');
  const lexusResults = allResults.filter(r => r.make === 'Lexus');

  for (const result of lexusResults) {
    if (!result.buyPrice) {
      result.buyPrice = result.leaseMonthly * 50; // Rough estimate if not from scraper
    }

    for (const rate of INTEREST_RATES) {
      for (const months of LOAN_MONTHS) {
        const monthlyRate = calculateMonthlyRate(rate);
        const principal = result.buyPrice - DOWN_PAYMENT_BUY;
        const monthlyPayment = calculateMonthlyPayment(principal, rate, months);
        const buyTotal = calculateLoanTotal(result.buyPrice, DOWN_PAYMENT_BUY, rate, months);

        result.buyMonthly = Math.round(monthlyPayment);
        result.buyTotal = Math.round(buyTotal);
        result.interestRate = rate;
        result.loanMonths = months;
        result.lastUpdated = new Date().toISOString();
      }
    }
  }

  // Store results
  console.log('\nSaving results...');
  updateSearchResults(searchId, allResults);

  const dashboardPath = path.resolve(__dirname, '../public/dashboard.html');
  console.log(`\n✓ Complete! Results saved to: ${search.id}`);
  console.log(`\nOpen dashboard: file://${dashboardPath}\n`);
}

main().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});
