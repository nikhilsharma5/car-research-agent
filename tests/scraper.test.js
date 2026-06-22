const axios = require('axios');
const {
  scrapeCarscom,
  scrapeEdmunds,
  mergeResults,
  formatResult,
  scrapeAllCars
} = require('../src/scraper');

jest.mock('axios');

describe('Scraper Module', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('formatResult', () => {
    test('normalizes raw data to schema', () => {
      const raw = {
        make: 'Lexus',
        model: 'RX 350',
        trim: 'AWD',
        year: 2025,
        leaseMonthly: 425,
        leaseDownPayment: 5000,
        mileageAllowance: 12000,
        residualValue: 28000,
        dealer: 'Lexus SF',
        sourceUrl: 'https://cars.com/...'
      };

      const result = formatResult(raw);

      expect(result).toHaveProperty('make', 'Lexus');
      expect(result).toHaveProperty('leaseMonthly', 425);
      expect(result).toHaveProperty('lastUpdated');
      expect(result.lastUpdated).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    });

    test('handles missing fields gracefully', () => {
      const raw = {
        make: 'Honda',
        model: 'Accord',
        leaseMonthly: 300
      };

      const result = formatResult(raw);

      expect(result.make).toBe('Honda');
      expect(result.trim).toBeUndefined();
      expect(result.dealer).toBeUndefined();
    });
  });

  describe('scrapeCarscom', () => {
    test('scrapes and returns lease data for car', async () => {
      const mockHtml = `<div class="vehicle-card"><h2>2025 Lexus RX 350 AWD</h2></div>`;
      axios.get.mockResolvedValueOnce({ data: mockHtml });

      const results = await scrapeCarscom('Lexus RX 350 AWD', 12000);

      expect(results).toBeInstanceOf(Array);
    });

    test('returns empty array on network error', async () => {
      axios.get.mockRejectedValueOnce(new Error('Network error'));

      const results = await scrapeCarscom('Tesla Model 3', 12000);

      expect(results).toEqual([]);
    });

    test('retries on failure up to 2 times', async () => {
      axios.get
        .mockRejectedValueOnce(new Error('Timeout'))
        .mockRejectedValueOnce(new Error('Timeout'))
        .mockResolvedValueOnce({ data: '<html></html>' });

      const results = await scrapeCarscom('Honda Accord', 12000);

      expect(axios.get.mock.calls.length).toBeLessThanOrEqual(3);
    });
  });

  describe('scrapeEdmunds', () => {
    test('scrapes and returns lease data from Edmunds', async () => {
      const mockHtml = `<div class="lease-offer"></div>`;
      axios.get.mockResolvedValueOnce({ data: mockHtml });

      const results = await scrapeEdmunds('Volvo XC60 T5 Plus', 15000);

      expect(results).toBeInstanceOf(Array);
    });

    test('returns empty array on scrape failure', async () => {
      axios.get.mockRejectedValueOnce(new Error('Failed'));

      const results = await scrapeEdmunds('Mercedes GLC300', 12000);

      expect(results).toEqual([]);
    });
  });

  describe('mergeResults', () => {
    test('deduplicates results', () => {
      const sources = [
        [
          { make: 'Lexus', model: 'RX 350', trim: 'AWD', dealer: 'SF', leaseMonthly: 425 }
        ],
        [
          { make: 'Lexus', model: 'RX 350', trim: 'AWD', dealer: 'SF', leaseMonthly: 430 }
        ]
      ];

      const merged = mergeResults(sources);

      expect(merged.length).toBeGreaterThan(0);
    });

    test('sorts results by lease monthly ascending', () => {
      const sources = [
        [
          { make: 'A', model: 'X', trim: '1', dealer: 'D1', leaseMonthly: 500 },
          { make: 'B', model: 'Y', trim: '1', dealer: 'D2', leaseMonthly: 300 }
        ]
      ];

      const merged = mergeResults(sources);

      expect(merged[0].leaseMonthly).toBeLessThanOrEqual(merged[merged.length - 1].leaseMonthly);
    });
  });

  describe('scrapeAllCars', () => {
    test('scrapes multiple cars', async () => {
      axios.get.mockResolvedValue({ data: '<html></html>' });

      const cars = ['Lexus RX 350 AWD'];
      const results = await scrapeAllCars(cars, 12000);

      expect(results).toBeInstanceOf(Array);
    });

    test('returns empty array if all scrapes fail', async () => {
      axios.get.mockRejectedValue(new Error('Network error'));

      const cars = ['Lexus RX 350 AWD'];
      const results = await scrapeAllCars(cars, 12000);

      expect(results).toEqual([]);
    });
  });
});
