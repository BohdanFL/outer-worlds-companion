import { describe, expect, it } from 'vitest';
import { computeScaledDimensions } from './imageCompress';

describe('computeScaledDimensions', () => {
  it('keeps dimensions unchanged when within maxDimension', () => {
    expect(computeScaledDimensions(300, 200, 480)).toEqual({ width: 300, height: 200 });
  });

  it('scales landscape images proportionally', () => {
    expect(computeScaledDimensions(1000, 500, 400)).toEqual({ width: 400, height: 200 });
  });

  it('scales portrait images proportionally', () => {
    expect(computeScaledDimensions(600, 1200, 480)).toEqual({ width: 240, height: 480 });
  });
});
