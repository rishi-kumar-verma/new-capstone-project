import { describe, expect, it } from 'vitest';
import { calculateGrossToNet } from '../src/utils/commission';

describe('calculateGrossToNet', () => {
  it('computes exact integer-cent split with cap and deductions', () => {
    const result = calculateGrossToNet({
      grossCommission: 60625,
      brokerageSplit: 20,
      agentSplit: 80,
      teamSplit: 0,
      capRemaining: 10000,
      deductions: 125,
    });
    expect(result.brokerageAmount).toBe(10000);
    expect(result.agentAmount).toBe(50500);
    expect(result.deductionAmount).toBe(125);
  });

  it('computes team split accurately', () => {
    const result = calculateGrossToNet({
      grossCommission: 50000,
      brokerageSplit: 20,
      agentSplit: 70,
      teamSplit: 10,
    });
    expect(result.brokerageAmount).toBe(10000);
    expect(result.teamAmount).toBe(5000);
    expect(result.agentAmount).toBe(35000);
  });
});
