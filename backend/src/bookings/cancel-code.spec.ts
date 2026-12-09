import {
  generateCancelCode,
  hashCancelCode,
  verifyCancelCode,
} from './cancel-code.js';

describe('cancel-code', () => {
  describe('generateCancelCode', () => {
    it('has format XXXX-XXXX without ambiguous characters (0, O, 1, I)', () => {
      for (let i = 0; i < 50; i++) {
        expect(generateCancelCode()).toMatch(
          /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/,
        );
      }
    });

    it('is random', () => {
      const codes = new Set(Array.from({ length: 50 }, generateCancelCode));
      expect(codes.size).toBe(50);
    });
  });

  describe('hashCancelCode / verifyCancelCode', () => {
    it('does not store the plain code and verifies the right code', async () => {
      const hash = await hashCancelCode('K7Q2-M9XA');
      expect(hash).not.toContain('K7Q2');
      await expect(verifyCancelCode('K7Q2-M9XA', hash)).resolves.toBe(true);
    });

    it('rejects a wrong code', async () => {
      const hash = await hashCancelCode('K7Q2-M9XA');
      await expect(verifyCancelCode('K7Q2-M9XB', hash)).resolves.toBe(false);
    });

    it('accepts lowercase and surrounding whitespace', async () => {
      const hash = await hashCancelCode('K7Q2-M9XA');
      await expect(verifyCancelCode('  k7q2-m9xa ', hash)).resolves.toBe(true);
    });

    it('salts hashes (same code → different hash)', async () => {
      const [a, b] = await Promise.all([
        hashCancelCode('K7Q2-M9XA'),
        hashCancelCode('K7Q2-M9XA'),
      ]);
      expect(a).not.toBe(b);
    });

    it('returns false for a malformed stored hash', async () => {
      await expect(verifyCancelCode('K7Q2-M9XA', 'garbage')).resolves.toBe(
        false,
      );
    });
  });
});
