const fs = require('fs');
const path = require('path');
const { readSearches, updateSearchResults } = require('./storage');
const { scrapeAllCars } = require('./scraper');
const { calculateLeaseTotal, calculateMonthlyPayment, calculateLoanTotal } = require('./calculator');

function generateHTML(results, dateStr) {
  const tableRows = results.map(r => `
    <tr>
      <td>${r.make}</td>
      <td>${r.model}</td>
      <td>${r.trim || '-'}</td>
      <td>${r.year || '-'}</td>
      <td>$${r.leaseMonthly || '-'}</td>
      <td>$${r.leaseTotal || '-'}</td>
      <td>$${r.leaseDownPayment || '-'}</td>
      <td>${r.mileageAllowance || '-'}</td>
      <td>$${r.buyPrice || '-'}</td>
      <td>$${r.buyMonthly || '-'}</td>
      <td>$${r.buyTotal || '-'}</td>
      <td>${r.interestRate || '-'}%</td>
      <td>${r.dealer || '-'}</td>
      <td><a href="${r.sourceUrl || '#'}" target="_blank">Source</a></td>
    </tr>
  `).join('');

  return `<!DOCTYPE html>
<html>
<head>
  <title>Car Research Results - ${dateStr}</title>
  <style>
    body { font-family: sans-serif; margin: 20px; background: #f5f5f5; }
    h1 { color: #333; }
    .meta { background: white; padding: 10px; border-radius: 4px; margin-bottom: 20px; }
    table { width: 100%; border-collapse: collapse; background: white; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
    th { background: #333; color: white; padding: 12px; text-align: left; }
    td { padding: 10px; border-bottom: 1px solid #ddd; }
    tr:hover { background: #f9f9f9; }
  </style>
</head>
<body>
  <h1>Car Lease Research Report</h1>
  <div class="meta">
    <p><strong>Generated:</strong> ${dateStr}</p>
    <p><strong>Results:</strong> ${results.length} cars</p>
  </div>
  <table>
    <thead>
      <tr>
        <th>Make</th>
        <th>Model</th>
        <th>Trim</th>
        <th>Year</th>
        <th>Lease Monthly</th>
        <th>Lease Total</th>
        <th>Lease Down</th>
        <th>Mileage Allowance</th>
        <th>Buy Price</th>
        <th>Buy Monthly</th>
        <th>Buy Total</th>
        <th>Interest Rate</th>
        <th>Dealer</th>
        <th>Source</th>
      </tr>
    </thead>
    <tbody>
      ${tableRows}
    </tbody>
  </table>
</body>
</html>`;
}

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

    // Generate HTML report with date-based filename
    const today = new Date();
    const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const htmlFilename = `results-${dateStr}.html`;
    const htmlPath = path.join(__dirname, '../public', htmlFilename);

    const htmlContent = generateHTML(results, dateStr);
    fs.writeFileSync(htmlPath, htmlContent);

    const now = new Date();
    const timestamp = now.toLocaleString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    console.log(`Updated results at ${timestamp}`);
    console.log(`Generated report: ${htmlFilename}`);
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
