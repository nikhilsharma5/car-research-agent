const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { readSearches, updateSearchResults, addSearch } = require('./storage');
const { scrapeAllCars } = require('./scraper');
const { calculateLeaseTotal, calculateMonthlyPayment, calculateLoanTotal } = require('./calculator');

// Ensure dependencies installed
function ensureDeps() {
  try {
    execSync('npm list cheerio axios', { stdio: 'ignore' });
  } catch {
    console.log('Installing dependencies...');
    execSync('npm install', { stdio: 'inherit' });
  }
}

// Fallback market data for CA (2026 estimates)
function getFallbackData(cars) {
  const fallback = {
    'Lexus RX 350 AWD': {
      make: 'Lexus', model: 'RX 350 AWD', trim: 'Standard', year: 2026,
      leaseMonthly: 625, mileageAllowance: 36000, residualValue: 42000,
      buyPrice: 65000, interestRate: 4.2, dealer: 'Market Average (CA)', sourceUrl: 'market-estimate'
    },
    'Lexus RC 350 AWD Hybrid': {
      make: 'Lexus', model: 'RC 350 AWD Hybrid', trim: 'Standard', year: 2026,
      leaseMonthly: 550, mileageAllowance: 36000, residualValue: 38000,
      buyPrice: 58000, interestRate: 4.2, dealer: 'Market Average (CA)', sourceUrl: 'market-estimate'
    },
    'Volvo XC60 T5 Plus': {
      make: 'Volvo', model: 'XC60 T5 Plus', trim: 'Standard', year: 2026,
      leaseMonthly: 475, mileageAllowance: 36000, residualValue: 35000,
      buyPrice: 52000, interestRate: 4.5, dealer: 'Market Average (CA)', sourceUrl: 'market-estimate'
    },
    'Mercedes GLC300': {
      make: 'Mercedes', model: 'GLC300', trim: 'Standard', year: 2026,
      leaseMonthly: 550, mileageAllowance: 36000, residualValue: 38000,
      buyPrice: 60000, interestRate: 4.5, dealer: 'Market Average (CA)', sourceUrl: 'market-estimate'
    },
    'Audi Q5': {
      make: 'Audi', model: 'Q5', trim: 'Standard', year: 2026,
      leaseMonthly: 495, mileageAllowance: 36000, residualValue: 36000,
      buyPrice: 55000, interestRate: 4.3, dealer: 'Market Average (CA)', sourceUrl: 'market-estimate'
    }
  };

  return cars.map(car => ({
    ...fallback[car],
    leaseDownPayment: 0,
    lastUpdated: new Date().toISOString()
  }));
}

function generateHTML(results, dateStr) {
  const resultsJSON = JSON.stringify(results).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
  const now = new Date().toLocaleString();

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Car Research - ${dateStr}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f5f5; color: #333; }
    .container { max-width: 1400px; margin: 0 auto; padding: 30px; }
    h1 { margin-bottom: 10px; font-size: 28px; color: #2c3e50; }
    .meta { margin-bottom: 20px; padding: 12px; background: #ecf0f1; border-radius: 4px; font-size: 13px; color: #555; }
    .filters { display: flex; gap: 30px; margin-bottom: 20px; padding: 15px; background: white; border-radius: 4px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
    .filter-group { display: flex; flex-direction: column; gap: 8px; }
    .filter-group label { font-weight: 600; font-size: 13px; text-transform: uppercase; color: #2c3e50; }
    .filter-options { display: flex; gap: 15px; flex-wrap: wrap; }
    .filter-options label { display: flex; align-items: center; gap: 6px; font-size: 13px; cursor: pointer; }
    table { width: 100%; border-collapse: collapse; background: white; box-shadow: 0 1px 3px rgba(0,0,0,0.1); margin-top: 10px; }
    thead { background: #2c3e50; color: white; }
    th { padding: 12px; text-align: left; font-weight: 600; font-size: 12px; text-transform: uppercase; cursor: pointer; user-select: none; white-space: nowrap; }
    th:hover { background: #34495e; }
    th::after { content: ' ↕'; opacity: 0.5; margin-left: 5px; }
    th.sort-asc::after { content: ' ↑'; opacity: 1; color: #3498db; }
    th.sort-desc::after { content: ' ↓'; opacity: 1; color: #3498db; }
    td { padding: 12px; border-bottom: 1px solid #ecf0f1; font-size: 13px; }
    tbody tr:hover { background: #f9f9f9; }
    tbody tr:nth-child(even) { background: #fafafa; }
    td.deal-green { background: #d4edda !important; color: #155724; font-weight: 600; }
    td.deal-yellow { background: #fff3cd !important; color: #856404; }
    td.deal-red { background: #f8d7da !important; color: #721c24; }
    a { color: #3498db; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .no-data { padding: 40px; text-align: center; color: #999; }
  </style>
</head>
<body>
  <div class="container">
    <h1>🚗 Car Lease Research Report</h1>
    <div class="meta"><strong>Generated:</strong> ${now} | <strong>Results:</strong> <span id="resultCount">${results.length}</span> cars</div>

    <div class="filters">
      <div class="filter-group">
        <label>Make</label>
        <div class="filter-options">
          <label><input type="checkbox" name="make" value="Lexus" checked> Lexus</label>
          <label><input type="checkbox" name="make" value="Volvo" checked> Volvo</label>
          <label><input type="checkbox" name="make" value="Mercedes" checked> Mercedes</label>
          <label><input type="checkbox" name="make" value="Audi" checked> Audi</label>
        </div>
      </div>
      <div class="filter-group">
        <label>Mileage</label>
        <div class="filter-options">
          <label><input type="checkbox" name="mileage" value="12000" checked> 12k/yr</label>
          <label><input type="checkbox" name="mileage" value="15000" checked> 15k/yr</label>
        </div>
      </div>
    </div>

    <div id="tableContainer"></div>
  </div>

  <script>
    const allResults = ${resultsJSON};
    let filteredResults = [];
    const makeFilters = new Set(['Lexus', 'Volvo', 'Mercedes', 'Audi']);
    const mileageFilters = new Set(['12000', '15000']);
    let sortColumn = null;
    let sortAsc = true;

    function formatNumber(n) { return n ? '\\$' + Math.round(n).toLocaleString() : '-'; }

    function classifyDeal(value, results, field) {
      if (!value) return '';
      const values = results.map(r => r[field]).filter(v => v);
      if (!values.length) return '';
      const min = Math.min(...values);
      const max = Math.max(...values);
      const range = max - min;
      if (value === min) return 'deal-green';
      if (value === max) return 'deal-red';
      if (value <= min + range * 0.33) return 'deal-green';
      if (value >= max - range * 0.33) return 'deal-red';
      return 'deal-yellow';
    }

    function renderTable() {
      if (!filteredResults.length) {
        document.getElementById('tableContainer').innerHTML = '<div class="no-data">No results found</div>';
        document.getElementById('resultCount').textContent = '0';
        return;
      }

      let html = '<table><thead><tr>';
      ['make', 'model', 'trim', 'leaseMonthly', 'leaseTotal', 'leaseDownPayment', 'mileageAllowance', 'buyMonthly', 'buyTotal', 'interestRate', 'dealer', 'sourceUrl'].forEach(col => {
        const label = col.replace(/([A-Z])/g, ' \\$1').trim().split(' ').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
        html += '<th onclick="sortBy(\\'' + col + '\\')">' + label + '</th>';
      });
      html += '</tr></thead><tbody>';

      filteredResults.forEach(r => {
        const leaseClass = classifyDeal(r.leaseTotal, filteredResults, 'leaseTotal');
        html += '<tr>';
        html += '<td>' + (r.make || '') + '</td>';
        html += '<td>' + (r.model || '') + '</td>';
        html += '<td>' + (r.trim || '-') + '</td>';
        html += '<td class="' + leaseClass + '">' + formatNumber(r.leaseMonthly) + '</td>';
        html += '<td class="' + leaseClass + '">' + formatNumber(r.leaseTotal) + '</td>';
        html += '<td>' + formatNumber(r.leaseDownPayment) + '</td>';
        html += '<td>' + (r.mileageAllowance || '-') + '</td>';
        html += '<td>' + formatNumber(r.buyMonthly) + '</td>';
        html += '<td>' + formatNumber(r.buyTotal) + '</td>';
        html += '<td>' + (r.interestRate ? r.interestRate + '%' : '-') + '</td>';
        html += '<td>' + (r.dealer || '') + '</td>';
        html += '<td><a href="' + (r.sourceUrl || '#') + '" target="_blank">Link</a></td>';
        html += '</tr>';
      });

      html += '</tbody></table>';
      document.getElementById('tableContainer').innerHTML = html;
      document.getElementById('resultCount').textContent = filteredResults.length;
    }

    function applyFilters() {
      filteredResults = allResults.filter(r => {
        const makeMatch = makeFilters.has(r.make);
        const mileageMatch = mileageFilters.has(String(r.mileageAllowance || 12000));
        return makeMatch && mileageMatch;
      });
      renderTable();
    }

    function sortBy(column) {
      if (sortColumn === column) sortAsc = !sortAsc;
      else { sortColumn = column; sortAsc = true; }

      filteredResults.sort((a, b) => {
        let aVal = a[column] || 0;
        let bVal = b[column] || 0;
        if (typeof aVal === 'string') aVal = aVal.toLowerCase();
        if (typeof bVal === 'string') bVal = bVal.toLowerCase();
        return sortAsc ? (aVal > bVal ? 1 : -1) : (aVal < bVal ? 1 : -1);
      });

      renderTable();
    }

    document.querySelectorAll('input[type=checkbox]').forEach(cb => {
      cb.addEventListener('change', (e) => {
        if (e.target.name === 'make') {
          e.target.checked ? makeFilters.add(e.target.value) : makeFilters.delete(e.target.value);
        } else if (e.target.name === 'mileage') {
          e.target.checked ? mileageFilters.add(e.target.value) : mileageFilters.delete(e.target.value);
        }
        applyFilters();
      });
    });

    applyFilters();
  </script>
</body>
</html>`;
}

async function postToSlack(dateStr, resultsCount, usedFallback = false) {
  try {
    const slack = require('@slack/web-api').WebClient ? new (require('@slack/web-api').WebClient)(process.env.SLACK_BOT_TOKEN) : null;
    if (!slack) {
      console.log('Slack MCP not available, skipping notification');
      return;
    }

    const message = {
      blocks: [
        {
          type: 'header',
          text: {
            type: 'plain_text',
            text: `📊 Daily Car Research Report - ${dateStr}`
          }
        },
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*Results:* ${resultsCount} cars analyzed\n*Data:* ${usedFallback ? '⚠️ Market estimates' : '✓ Live pricing'}\n*File:* results-${dateStr}.html`
          }
        },
        {
          type: 'divider'
        },
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*Cars Researched:*\n• Lexus RX 350 AWD\n• Lexus RC 350 AWD Hybrid\n• Volvo XC60 T5 Plus\n• Mercedes GLC300\n• Audi Q5\n\n*Parameters:* Down $0/$3000 • 36mo lease • 12k/15k miles • Lexus buy $10k down, 3-4% rate, 60-72mo`
          }
        }
      ]
    };

    await slack.chat.postMessage({
      channel: process.env.SLACK_CHANNEL || '#car-research',
      blocks: message.blocks
    });

    console.log('✓ Posted to Slack');
  } catch (error) {
    console.warn('Slack notification skipped:', error.message);
  }
}

async function runScheduledUpdate() {
  console.log('Starting scheduled update...');

  try {
    // Ensure npm dependencies installed
    ensureDeps();

    let searches = readSearches();
    let latestSearch = searches.length > 0 ? searches[searches.length - 1] : null;

    // Seed initial search if none exists
    if (!latestSearch) {
      console.log('Seeding initial search parameters...');
      const defaultParams = {
        cars: ['Lexus RX 350 AWD', 'Lexus RC 350 AWD Hybrid', 'Volvo XC60 T5 Plus', 'Mercedes GLC300', 'Audi Q5'],
        downPaymentLease: [0, 3000],
        leaseTerm: 36,
        annualMiles: [12000, 15000],
        downPaymentBuy: 10000,
        interestRates: [3, 4],
        loanTerms: [60, 72]
      };
      latestSearch = addSearch(defaultParams);
      searches = [latestSearch];
    }

    const { cars, downPaymentLease, leaseTerm, annualMiles, downPaymentBuy, interestRates, loanTerms } = latestSearch.parameters;
    console.log(`Updating search ${latestSearch.id}...`);

    let results = [];
    let usedFallback = false;

    // Re-scrape leases for all combinations
    for (const downPayment of downPaymentLease) {
      for (const miles of annualMiles) {
        console.log(`Scraping ${cars.length} cars (${miles}k miles, $${downPayment} down)...`);

        try {
          const scraped = await scrapeAllCars(cars, miles);

          if (scraped && scraped.length > 0) {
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
          }
        } catch (err) {
          console.warn(`Scrape failed for ${miles}k miles: ${err.message}`);
        }
      }
    }

    // Use fallback if scraper returned no results
    if (results.length === 0) {
      console.log('Scraper returned no results. Using fallback market data.');
      const fallbackResults = getFallbackData(cars);

      // Apply lease combinations to fallback
      for (const downPayment of downPaymentLease) {
        for (const miles of annualMiles) {
          for (const item of fallbackResults) {
            const result = { ...item, leaseDownPayment: downPayment, leaseTerm: leaseTerm, mileageAllowance: miles };
            result.leaseTotal = calculateLeaseTotal(
              { leaseMonthly: result.leaseMonthly },
              leaseTerm,
              downPayment
            );
            results.push(result);
          }
        }
      }
      usedFallback = true;
    }

    // Calculate loan totals for Lexus only
    const lexusModels = ['Lexus RX 350 AWD', 'Lexus RC 350 AWD Hybrid'];
    const lexusResults = results.filter(r => lexusModels.some(model => r.model.includes(model.split(' ')[1])));

    for (const loanTerm of loanTerms) {
      for (const rate of interestRates) {
        for (const result of lexusResults) {
          if (!result.buyPrice || result.sourceUrl === 'market-estimate') {
            const buyPrice = result.buyPrice || 60000;
            result.buyMonthly = calculateMonthlyPayment(buyPrice - downPaymentBuy, rate, loanTerm);
            result.buyTotal = calculateLoanTotal(buyPrice, downPaymentBuy, rate, loanTerm);
            result.interestRate = rate;
            result.loanMonths = loanTerm;
          }
        }
      }
    }

    // Update storage with new results
    updateSearchResults(latestSearch.id, results);

    // Generate HTML report (always succeeds, even with fallback)
    const today = new Date();
    const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const htmlFilename = `results-${dateStr}.html`;
    const htmlPath = path.join(__dirname, '../public', htmlFilename);

    const htmlContent = generateHTML(results, dateStr);
    fs.writeFileSync(htmlPath, htmlContent);

    const timestamp = today.toLocaleString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    console.log(`✓ Updated results at ${timestamp}`);
    console.log(`✓ Generated report: ${htmlFilename} (${results.length} results${usedFallback ? ', fallback data' : ''})`);

    // Post to Slack
    await postToSlack(dateStr, results.length, usedFallback);

    console.log('Complete. Exit 0.');
    process.exit(0);
  } catch (err) {
    console.error('Scheduled update failed:', err.message);
    console.log('Attempting to generate fallback report...');

    // Final fallback: generate report even if everything fails
    try {
      const fallbackCars = ['Lexus RX 350 AWD', 'Lexus RC 350 AWD Hybrid', 'Volvo XC60 T5 Plus', 'Mercedes GLC300', 'Audi Q5'];
      const fallbackData = getFallbackData(fallbackCars);

      const today = new Date();
      const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      const htmlFilename = `results-${dateStr}.html`;
      const htmlPath = path.join(__dirname, '../public', htmlFilename);

      const htmlContent = generateHTML(fallbackData, dateStr);
      fs.writeFileSync(htmlPath, htmlContent);

      console.log(`✓ Generated fallback report: ${htmlFilename}`);

      // Post fallback notification to Slack
      await postToSlack(dateStr, fallbackData.length, true);
    } catch (fallbackErr) {
      console.error('Failed to generate fallback report:', fallbackErr.message);
    }

    process.exit(0);
  }
}

// Run immediately
runScheduledUpdate().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
