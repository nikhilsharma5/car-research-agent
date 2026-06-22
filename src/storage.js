const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '../data/search-results.json');

function readSearches(filePath = DATA_FILE) {
  try {
    const data = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(data);
    return parsed.searches || [];
  } catch (error) {
    return [];
  }
}

function writeSearches(searches, filePath = DATA_FILE) {
  const data = { searches };
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function addSearch(parameters, filePath = DATA_FILE) {
  const searches = readSearches(filePath);
  const id = `search-${Date.now()}`;
  const timestamp = new Date().toISOString();

  const newSearch = {
    id,
    timestamp,
    parameters,
    results: []
  };

  searches.push(newSearch);
  writeSearches(searches, filePath);

  return newSearch;
}

function getSearchById(id, filePath = DATA_FILE) {
  const searches = readSearches(filePath);
  return searches.find(s => s.id === id) || null;
}

function updateSearchResults(id, results, filePath = DATA_FILE) {
  const searches = readSearches(filePath);
  const search = searches.find(s => s.id === id);

  if (!search) {
    throw new Error(`Search ${id} not found`);
  }

  search.results = results;
  search.lastUpdated = new Date().toISOString();

  writeSearches(searches, filePath);

  return search;
}

function getLatestSearch(filePath = DATA_FILE) {
  const searches = readSearches(filePath);
  return searches.length > 0 ? searches[searches.length - 1] : null;
}

function getAllSearches(filePath = DATA_FILE) {
  return readSearches(filePath);
}

module.exports = {
  readSearches,
  writeSearches,
  addSearch,
  getSearchById,
  updateSearchResults,
  getLatestSearch,
  getAllSearches
};
