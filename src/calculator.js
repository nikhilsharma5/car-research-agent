function calculateLeaseTotal(carData, months, downPayment) {
  return carData.leaseMonthly * months + downPayment;
}

function calculateMonthlyRate(annualRate) {
  return annualRate / 100 / 12;
}

function calculateMonthlyPayment(principal, interestRate, months) {
  if (interestRate === 0) {
    return principal / months;
  }

  const monthlyRate = calculateMonthlyRate(interestRate);
  const numerator = principal * monthlyRate * Math.pow(1 + monthlyRate, months);
  const denominator = Math.pow(1 + monthlyRate, months) - 1;

  return numerator / denominator;
}

function calculateLoanTotal(carPrice, downPayment, interestRate, months) {
  const principal = carPrice - downPayment;
  const monthlyPayment = calculateMonthlyPayment(principal, interestRate, months);
  return monthlyPayment * months;
}

function formatCurrency(num) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(num);
}

function rankResults(results, sortBy) {
  const sorted = [...results].sort((a, b) => {
    const aValue = a[sortBy] || 0;
    const bValue = b[sortBy] || 0;
    return aValue - bValue;
  });

  return sorted;
}

module.exports = {
  calculateLeaseTotal,
  calculateLoanTotal,
  calculateMonthlyPayment,
  calculateMonthlyRate,
  formatCurrency,
  rankResults
};
