import { randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';

// 32 chars, no ambiguous 0/O/1/I → 8 chars = 40 bits of entropy
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 8;
const KEY_LENGTH = 32;
const SCHEME = 'scrypt';

/** Random one-time code shown to the booker, e.g. "K7Q2-M9XA". */
export function generateCancelCode(): string {
  const chars = Array.from(
    { length: CODE_LENGTH },
    () => ALPHABET[randomInt(ALPHABET.length)],
  ).join('');
  return `${chars.slice(0, 4)}-${chars.slice(4)}`;
}

function normalize(code: string): string {
  return code.trim().toUpperCase();
}

function deriveKey(code: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(normalize(code), salt, KEY_LENGTH, (err, key) =>
      err ? reject(err) : resolve(key),
    );
  });
}

/** Salted scrypt hash, stored as "scrypt$<saltHex>$<keyHex>". */
export async function hashCancelCode(code: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await deriveKey(code, salt);
  return [SCHEME, salt.toString('hex'), key.toString('hex')].join('$');
}

/** Constant-time comparison of a submitted code against a stored hash. */
export async function verifyCancelCode(
  code: string,
  storedHash: string,
): Promise<boolean> {
  const [scheme, saltHex, keyHex] = storedHash.split('$');
  if (scheme !== SCHEME || !saltHex || !keyHex) return false;

  const expected = Buffer.from(keyHex, 'hex');
  if (expected.length !== KEY_LENGTH) return false;

  const actual = await deriveKey(code, Buffer.from(saltHex, 'hex'));
  return timingSafeEqual(actual, expected);
}
