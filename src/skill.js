#!/usr/bin/env node

const readline = require('readline');
const { addSearch } = require('./storage');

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
  console.log('\n=== Car Lease Research Agent - Configuration Wizard ===\n');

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

  // Save configuration to storage
  console.log('\nSaving configuration...');
  const search = addSearch(parameters);

  console.log('\n✓ Setup complete!\n');
  console.log('Configuration saved. Daily updates will generate results-YYYY-MM-DD.html files.\n');
  console.log('To enable daily automatic updates, run:');
  console.log('  /schedule node src/scheduled-update.js --cron "0 8 * * *"\n');
  console.log('This will run daily at 8:00 AM and generate new HTML reports.\n');
}

main().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});
