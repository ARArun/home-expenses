import { describe, expect, it } from 'vitest';
import {
  formatCompactAmount,
  formatINR,
  formatMonthYear,
  getInitials,
  getMonthKey,
  parseISODate,
} from '../format';

describe('format helpers', () => {
  it('formats INR amounts with Indian grouping and optional decimals', () => {
    expect(formatINR(1450)).toBe('₹1,450');
    expect(formatINR(125000)).toBe('₹1,25,000');
    expect(formatINR(99.5)).toBe('₹99.50');
    expect(formatINR(500, '$')).toBe('$500');
  });

  it('formats compact amounts for calendar cells', () => {
    expect(formatCompactAmount(0)).toBe('');
    expect(formatCompactAmount(420)).toBe('420');
    expect(formatCompactAmount(15000)).toBe('15k');
    expect(formatCompactAmount(12500)).toBe('12.5k');
    expect(formatCompactAmount(150000)).toBe('1.5L');
    expect(formatCompactAmount(200000)).toBe('2L');
  });

  it('builds month keys and display labels', () => {
    expect(getMonthKey(2026, 0)).toBe('2026-01');
    expect(getMonthKey(2026, 11)).toBe('2026-12');
    expect(formatMonthYear(2026, 11)).toBe('Dec 2026');
  });

  it('parses ISO dates accurately', () => {
    const parsed = parseISODate('2026-12-31');
    expect(parsed.year).toBe(2026);
    expect(parsed.month).toBe(11);
    expect(parsed.day).toBe(31);
    expect(parsed.dayOfWeek).toBe('Thu');
  });

  it('derives initials safely', () => {
    expect(getInitials('Arun')).toBe('AR');
    expect(getInitials('Arun Raj')).toBe('AR');
    expect(getInitials('  ')).toBe('?');
  });
});
