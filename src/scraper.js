const axios = require('axios');
const cheerio = require('cheerio');

const TIMEOUT = 10000;
const MAX_RETRIES = 2;

function formatResult(raw) {
  return {
    ...raw,
    lastUpdated: new Date().toISOString()
  };
}

async function scrapeCarscom(carModel, annualMiles) {
  try {
    const url = `https://www.cars.com/shopping/results/?keyword=${encodeURIComponent(carModel)}`;
    let lastError;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        const response = await axios.get(url, { timeout: TIMEOUT });
        const $ = cheerio.load(response.data);
        const results = [];

        // Parse vehicle listings
        $('.vehicle-card, .vehicle-item, [data-testid="vehicle-card"]').each((i, el) => {
          const make = $(el).find('[data-testid="make"], .make, h2').first().text().trim();
          const model = $(el).find('[data-testid="model"], .model').first().text().trim();
          const trim = $(el).find('[data-testid="trim"], .trim').first().text().trim();
          const year = $(el).find('[data-testid="year"], .year').first().text().trim();
          const priceText = $(el).find('.price, [data-testid="price"]').first().text();
          const leaseMonthly = parseInt(priceText.match(/\d+/)?.[0] || 0);
          const downText = $(el).find('[data-testid="down"], .down-payment').text();
          const leaseDownPayment = parseInt(downText.match(/\d+/)?.[0] || 0);
          const dealer = $(el).find('[data-testid="dealer"], .dealer, .dealership').text().trim();
          const sourceUrl = url;

          if (leaseMonthly > 0) {
            results.push(formatResult({
              make: make || 'Unknown',
              model: model || 'Unknown',
              trim: trim,
              year: year,
              leaseMonthly,
              leaseDownPayment,
              mileageAllowance: annualMiles,
              residualValue: null,
              dealer: dealer,
              sourceUrl
            }));
          }
        });

        return results;
      } catch (error) {
        lastError = error;
        if (attempt < MAX_RETRIES) {
          await new Promise(r => setTimeout(r, 1000));
        }
      }
    }

    return [];
  } catch (error) {
    return [];
  }
}

async function scrapeEdmunds(carModel, annualMiles) {
  try {
    const url = `https://www.edmunds.com/shopping/results?keyword=${encodeURIComponent(carModel)}`;
    let lastError;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        const response = await axios.get(url, { timeout: TIMEOUT });
        const $ = cheerio.load(response.data);
        const results = [];

        // Parse vehicle listings
        $('.lease-offer, [data-testid="lease-card"], .vehicle-listing').each((i, el) => {
          const make = $(el).find('[data-testid="make"], .make').first().text().trim();
          const model = $(el).find('[data-testid="model"], .model').first().text().trim();
          const trim = $(el).find('[data-testid="trim"], .trim').first().text().trim();
          const year = $(el).find('[data-testid="year"], .year').first().text().trim();
          const priceText = $(el).find('.monthly, .price, [data-testid="monthly"]').first().text();
          const leaseMonthly = parseInt(priceText.match(/\d+/)?.[0] || 0);
          const downText = $(el).find('[data-testid="down"], .down').text();
          const leaseDownPayment = parseInt(downText.match(/\d+/)?.[0] || 0);
          const dealer = $(el).find('[data-testid="dealer"], .dealer').text().trim();
          const sourceUrl = url;

          if (leaseMonthly > 0) {
            results.push(formatResult({
              make: make || 'Unknown',
              model: model || 'Unknown',
              trim: trim,
              year: year,
              leaseMonthly,
              leaseDownPayment,
              mileageAllowance: annualMiles,
              residualValue: null,
              dealer: dealer,
              sourceUrl
            }));
          }
        });

        return results;
      } catch (error) {
        lastError = error;
        if (attempt < MAX_RETRIES) {
          await new Promise(r => setTimeout(r, 1000));
        }
      }
    }

    return [];
  } catch (error) {
    return [];
  }
}

function mergeResults(sources) {
  const merged = [];
  const seen = new Set();

  for (const source of sources) {
    for (const result of source) {
      const key = `${result.make}|${result.model}|${result.trim}|${result.dealer}`;

      if (!seen.has(key)) {
        merged.push(result);
        seen.add(key);
      } else {
        const existing = merged.find(r => 
          r.make === result.make && 
          r.model === result.model && 
          r.trim === result.trim && 
          r.dealer === result.dealer
        );
        if (existing && result.leaseMonthly < existing.leaseMonthly) {
          Object.assign(existing, result);
        }
      }
    }
  }

  return merged.sort((a, b) => (a.leaseMonthly || 0) - (b.leaseMonthly || 0));
}

async function scrapeAllCars(cars, miles) {
  try {
    const allResults = [];

    for (const car of cars) {
      const [carscomResults, edmondsResults] = await Promise.all([
        scrapeCarscom(car, miles),
        scrapeEdmunds(car, miles)
      ]);

      allResults.push(carscomResults);
      allResults.push(edmondsResults);
    }

    return mergeResults(allResults);
  } catch (error) {
    return [];
  }
}

module.exports = {
  scrapeCarscom,
  scrapeEdmunds,
  mergeResults,
  formatResult,
  scrapeAllCars
};
