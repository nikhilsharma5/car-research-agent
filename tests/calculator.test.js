const {
  calculateLeaseTotal,
  calculateLoanTotal,
  calculateMonthlyPayment,
  calculateMonthlyRate,
  formatCurrency,
  rankResults
} = require('../src/calculator');

describe('Calculator Module', () => {
  describe('calculateLeaseTotal', () => {
    test('returns lease monthly × months + down payment', () => {
      const carData = { leaseMonthly: 425 };
      const total = calculateLeaseTotal(carData, 36, 5000);
      expect(total).toBe(20300); // 5000 + (425 × 36)
    });

    test('handles zero down payment', () => {
      const carData = { leaseMonthly: 350 };
      const total = calculateLeaseTotal(carData, 36, 0);
      expect(total).toBe(12600); // 350 × 36
    });

    test('handles different lease terms', () => {
      const carData = { leaseMonthly: 500 };
      const total = calculateLeaseTotal(carData, 24, 3000);
      expect(total).toBe(15000); // 3000 + (500 × 24)
    });
  });

  describe('calculateMonthlyRate', () => {
    test('converts annual rate to monthly decimal', () => {
      const monthly = calculateMonthlyRate(5.2);
      expect(monthly).toBeCloseTo(0.004333, 5);
    });

    test('handles 0 rate', () => {
      const monthly = calculateMonthlyRate(0);
      expect(monthly).toBe(0);
    });

    test('handles 12% APR', () => {
      const monthly = calculateMonthlyRate(12);
      expect(monthly).toBeCloseTo(0.01, 5);
    });
  });

  describe('calculateMonthlyPayment', () => {
    test('calculates correct monthly payment with interest', () => {
      // $30,000 principal, 5.2%, 60 months
      const payment = calculateMonthlyPayment(30000, 5.2, 60);
      expect(payment).toBeGreaterThan(0);
      expect(payment).toBeLessThan(600);
      expect(payment).toBeCloseTo(569, 0);
    });

    test('handles 0 interest rate', () => {
      // With 0% interest, monthly = principal / months
      const payment = calculateMonthlyPayment(12000, 0, 60);
      expect(payment).toBe(200);
    });

    test('calculates different terms correctly', () => {
      const payment60 = calculateMonthlyPayment(30000, 5.2, 60);
      const payment72 = calculateMonthlyPayment(30000, 5.2, 72);
      expect(payment72).toBeLessThan(payment60); // Longer term = lower monthly
    });
  });

  describe('calculateLoanTotal', () => {
    test('calculates total cost of loan with interest', () => {
      const total = calculateLoanTotal(35000, 5000, 5.2, 60);
      expect(total).toBeGreaterThan(30000);
      expect(total).toBeLessThan(35000);
    });

    test('handles 0 interest', () => {
      // 35k - 5k down = 30k principal, 60 months, 0% → 500/month → 30k total
      const total = calculateLoanTotal(35000, 5000, 0, 60);
      expect(total).toBe(30000);
    });

    test('higher interest increases total', () => {
      const total3pct = calculateLoanTotal(35000, 5000, 3, 60);
      const total5pct = calculateLoanTotal(35000, 5000, 5, 60);
      expect(total5pct).toBeGreaterThan(total3pct);
    });

    test('longer term reduces monthly but increases total interest', () => {
      const total60 = calculateLoanTotal(35000, 5000, 5.2, 60);
      const total72 = calculateLoanTotal(35000, 5000, 5.2, 72);
      expect(total72).toBeGreaterThan(total60);
    });
  });

  describe('formatCurrency', () => {
    test('formats number as USD with commas', () => {
      const formatted = formatCurrency(20300);
      expect(formatted).toBe('$20,300.00');
    });

    test('handles large numbers', () => {
      const formatted = formatCurrency(1234567.89);
      expect(formatted).toBe('$1,234,567.89');
    });

    test('handles decimals', () => {
      const formatted = formatCurrency(564.123);
      expect(formatted).toBe('$564.12');
    });

    test('handles zero', () => {
      const formatted = formatCurrency(0);
      expect(formatted).toBe('$0.00');
    });
  });

  describe('rankResults', () => {
    const results = [
      { make: 'Tesla', model: 'Model 3', leaseTotal: 20300, buyTotal: 30000 },
      { make: 'Honda', model: 'Accord', leaseTotal: 18000, buyTotal: 25000 },
      { make: 'Toyota', model: 'Camry', leaseTotal: 19000, buyTotal: 26000 }
    ];

    test('ranks by leaseTotal ascending', () => {
      const ranked = rankResults(results, 'leaseTotal');
      expect(ranked[0].make).toBe('Honda');
      expect(ranked[1].make).toBe('Toyota');
      expect(ranked[2].make).toBe('Tesla');
    });

    test('ranks by buyTotal ascending', () => {
      const ranked = rankResults(results, 'buyTotal');
      expect(ranked[0].make).toBe('Honda');
      expect(ranked[1].make).toBe('Toyota');
      expect(ranked[2].make).toBe('Tesla');
    });

    test('handles empty array', () => {
      const ranked = rankResults([], 'leaseTotal');
      expect(ranked).toEqual([]);
    });

    test('handles single result', () => {
      const ranked = rankResults([results[0]], 'leaseTotal');
      expect(ranked).toHaveLength(1);
      expect(ranked[0].make).toBe('Tesla');
    });
  });
});
