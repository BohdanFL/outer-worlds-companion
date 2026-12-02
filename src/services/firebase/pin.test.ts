import { describe, expect, it } from 'vitest';
import { hashPin, verifyPin } from './pin';

describe('GM PIN utilities', () => {
  it('hashes consistently and verifies matching 4-digit PINs', async () => {
    const hash = await hashPin('4242');
    expect(hash).toHaveLength(64);
    expect(await verifyPin('4242', hash)).toBe(true);
    expect(await verifyPin('0000', hash)).toBe(false);
  });
});
