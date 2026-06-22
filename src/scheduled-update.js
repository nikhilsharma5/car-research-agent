const { readSearches, updateSearchResults } = require('./storage');
const { scrapeAllCars } = require('./scraper');
const { calculateLeaseTotal, calculateMonthlyPayment, calculateLoanTotal } = require('./calculator');

async function runScheduledUpdate() {
  try {
    console.log('Starting scheduled update...');

    const searches = readSearches();
    if (searches.length === 0) {
      console.warn('No previous searches found. Nothing to update.');
      process.exit(0);
    }

    const latestSearch = searches[searches.length - 1];
    const { cars, downPaymentLease, leaseTerm, annualMiles, downPaymentBuy, interestRates, loanTerms } = latestSearch.parameters;

    console.log(`Updating search ${latestSearch.id}...`);

    const results = [];

    // Re-scrape leases for all combinations
    for (const downPayment of downPaymentLease) {
      for (const miles of annualMiles) {
        console.log(`Scraping ${cars.length} cars (${miles}k miles, $${downPayment} down)...`);

        try {
          const scraped = await scrapeAllCars(cars, miles);

          for (const item of scraped) {
            const result = {
              ...item,
              leaseDownPayment: downPayment,
              leaseTerm: leaseTerm,
              lastUpdated: new Date().toISOString()
            };

            // Calculate lease total
            if (item.leaseMonthly) {
              result.leaseTotal = calculateLeaseTotal(
                { leaseMonthly: item.leaseMonthly },
                leaseTerm,
                downPayment
              );
            }

            results.push(result);
          }
        } catch (err) {
          console.warn(`Scrape failed for ${miles}k miles: ${err.message}`);
        }
      }
    }

    // Calculate loan totals for Lexus only
    const lexusModels = ['Lexus RX 350 AWD', 'Lexus RC 350 AWD Hybrid'];
    const lexusResults = results.filter(r => lexusModels.some(model => r.model.includes(model.split(' ')[1])));

    for (const loanTerm of loanTerms) {
      for (const rate of interestRates) {
        for (const result of lexusResults) {
          if (!result.buyPrice && result.leaseMonthly) {
            const estimatedBuyPrice = (result.leaseMonthly + 150) * 12 * 4; // Rough estimate
            result.buyPrice = estimatedBuyPrice;
            result.buyMonthly = calculateMonthlyPayment(estimatedBuyPrice - downPaymentBuy, rate, loanTerm);
            result.buyTotal = calculateLoanTotal(estimatedBuyPrice, downPaymentBuy, rate, loanTerm);
            result.interestRate = rate;
            result.loanMonths = loanTerm;
          }
        }
      }
    }

    // Update storage with new results
    updateSearchResults(latestSearch.id, results);

    const now = new Date();
    const timestamp = now.toLocaleString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    console.log(`Updated results at ${timestamp}`);
    console.log('Complete. Exit 0.');

    process.exit(0);
  } catch (err) {
    console.error('Scheduled update failed:', err.message);
    process.exit(1);
  }
}

// Run immediately
runScheduledUpdate().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
