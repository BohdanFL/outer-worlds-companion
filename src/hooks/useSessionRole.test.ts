import { describe, expect, it } from 'vitest';
import { isStoredGmSessionValid } from './useSessionRole';

describe('isStoredGmSessionValid', () => {
  it('always allows non-GM sessions', () => {
    expect(isStoredGmSessionValid({ role: null }, 'hash-1', false)).toBe(true);
    expect(isStoredGmSessionValid({ role: 'player' }, 'hash-1', false)).toBe(true);
  });

  it('always allows developer sessions', () => {
    expect(
      isStoredGmSessionValid({ role: 'gm', verifiedPinHash: null }, 'hash-1', true),
    ).toBe(true);
  });

  it('allows GM session when no PIN is configured', () => {
    expect(
      isStoredGmSessionValid({ role: 'gm', verifiedPinHash: null }, null, false),
    ).toBe(true);
    expect(
      isStoredGmSessionValid({ role: 'gm', verifiedPinHash: undefined }, undefined, false),
    ).toBe(true);
  });

  it('evicts legacy or stale GM sessions when PIN is set or changed', () => {
    // Legacy session saved before verifiedPinHash existed
    expect(
      isStoredGmSessionValid({ role: 'gm', verifiedPinHash: undefined }, 'hash-1', false),
    ).toBe(false);
    expect(
      isStoredGmSessionValid({ role: 'gm', verifiedPinHash: null }, 'hash-1', false),
    ).toBe(false);
    // Session verified against an older PIN after GM changed it
    expect(
      isStoredGmSessionValid({ role: 'gm', verifiedPinHash: 'old-hash' }, 'new-hash', false),
    ).toBe(false);
  });

  it('accepts GM session whose verifiedPinHash matches current gmPinHash', () => {
    expect(
      isStoredGmSessionValid({ role: 'gm', verifiedPinHash: 'hash-1' }, 'hash-1', false),
    ).toBe(true);
  });
});
