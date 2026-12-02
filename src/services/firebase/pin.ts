export async function hashPin(pin: string): Promise<string> {
  const normalized = pin.trim();
  const data = new TextEncoder().encode(`outer-worlds-gm-pin:${normalized}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyPin(pin: string, expectedHash: string): Promise<boolean> {
  const actualHash = await hashPin(pin);
  return actualHash === expectedHash;
}
