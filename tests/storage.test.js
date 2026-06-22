const fs = require('fs');
const path = require('path');
const {
  readSearches,
  writeSearches,
  addSearch,
  getSearchById,
  updateSearchResults,
  getLatestSearch,
  getAllSearches
} = require('../src/storage');

const testDataDir = path.join(__dirname, '../data');
const testDataPath = path.join(testDataDir, 'test-search-results.json');

beforeEach(() => {
  if (fs.existsSync(testDataPath)) {
    fs.unlinkSync(testDataPath);
  }
  fs.writeFileSync(testDataPath, JSON.stringify({ searches: [] }));
});

afterAll(() => {
  if (fs.existsSync(testDataPath)) {
    fs.unlinkSync(testDataPath);
  }
});

describe('Storage Module', () => {
  test('readSearches returns empty array initially', () => {
    const searches = readSearches(testDataPath);
    expect(searches).toEqual([]);
  });

  test('readSearches returns array from existing data', () => {
    const data = {
      searches: [
        { id: 'search-1', timestamp: '2026-06-21T00:00:00Z', parameters: {}, results: [] }
      ]
    };
    fs.writeFileSync(testDataPath, JSON.stringify(data));

    const searches = readSearches(testDataPath);
    expect(searches).toHaveLength(1);
    expect(searches[0].id).toBe('search-1');
  });

  test('addSearch creates new search with ID and timestamp', () => {
    const params = {
      cars: ['Tesla Model 3'],
      downPayment: 5000,
      leaseMonths: 36,
      annualMiles: 12000,
      loanMonths: 60
    };

    const search = addSearch(params, testDataPath);

    expect(search).toHaveProperty('id');
    expect(search).toHaveProperty('timestamp');
    expect(search.id).toMatch(/^search-\d+$/);
    expect(search.parameters).toEqual(params);
    expect(search.results).toEqual([]);
  });

  test('addSearch persists to file', () => {
    const params = { cars: ['Honda Accord'] };
    const search = addSearch(params, testDataPath);

    const data = JSON.parse(fs.readFileSync(testDataPath, 'utf8'));
    expect(data.searches).toHaveLength(1);
    expect(data.searches[0].id).toBe(search.id);
  });

  test('getSearchById retrieves search by ID', () => {
    const params = { cars: ['Toyota Camry'] };
    const created = addSearch(params, testDataPath);

    const retrieved = getSearchById(created.id, testDataPath);

    expect(retrieved).toEqual(created);
  });

  test('getSearchById returns null for non-existent ID', () => {
    const result = getSearchById('search-nonexistent', testDataPath);
    expect(result).toBeNull();
  });

  test('updateSearchResults adds results and lastUpdated', () => {
    const params = { cars: ['Lexus RX 350'] };
    const search = addSearch(params, testDataPath);

    const results = [
      {
        make: 'Lexus',
        model: 'RX 350',
        trim: 'AWD',
        leaseMonthly: 425,
        leaseTotal: 15300,
        buyMonthly: 580
      }
    ];

    const updated = updateSearchResults(search.id, results, testDataPath);

    expect(updated.results).toEqual(results);
    expect(updated.lastUpdated).toBeDefined();
    expect(typeof updated.lastUpdated).toBe('string');
    expect(updated.lastUpdated).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  test('updateSearchResults persists to file', () => {
    const params = { cars: ['Volvo'] };
    const search = addSearch(params, testDataPath);
    const results = [{ make: 'Volvo', model: 'XC60' }];

    updateSearchResults(search.id, results, testDataPath);

    const data = JSON.parse(fs.readFileSync(testDataPath, 'utf8'));
    expect(data.searches[0].results).toEqual(results);
  });

  test('updateSearchResults throws error for non-existent search', () => {
    const results = [{ make: 'Mercedes' }];

    expect(() => {
      updateSearchResults('search-nonexistent', results, testDataPath);
    }).toThrow();
  });

  test('getLatestSearch returns most recent', () => {
    const search1 = addSearch({ cars: ['Car1'] }, testDataPath);
    const search2 = addSearch({ cars: ['Car2'] }, testDataPath);
    const search3 = addSearch({ cars: ['Car3'] }, testDataPath);

    const latest = getLatestSearch(testDataPath);

    expect(latest.id).toBe(search3.id);
  });

  test('getLatestSearch returns null when no searches', () => {
    const latest = getLatestSearch(testDataPath);
    expect(latest).toBeNull();
  });

  test('getAllSearches returns all searches', () => {
    addSearch({ cars: ['Car1'] }, testDataPath);
    addSearch({ cars: ['Car2'] }, testDataPath);
    addSearch({ cars: ['Car3'] }, testDataPath);

    const all = getAllSearches(testDataPath);

    expect(all).toHaveLength(3);
  });

  test('writeSearches overwrites file with new data', () => {
    addSearch({ cars: ['Car1'] }, testDataPath);

    const newSearch = {
      id: 'search-new',
      timestamp: '2026-06-21T10:00:00Z',
      parameters: { cars: ['NewCar'] },
      results: []
    };

    writeSearches([newSearch], testDataPath);

    const data = JSON.parse(fs.readFileSync(testDataPath, 'utf8'));
    expect(data.searches).toHaveLength(1);
    expect(data.searches[0].id).toBe('search-new');
  });
});
