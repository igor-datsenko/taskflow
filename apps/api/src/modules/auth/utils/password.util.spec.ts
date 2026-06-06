import { describe, expect, it } from '@jest/globals';
import { hashPassword, verifyPassword } from './password.util';

describe('password utilities', () => {
  it('hashes and verifies a password', async () => {
    const password = 'StrongPassword123!';
    const hash = await hashPassword(password);

    await expect(verifyPassword(password, hash)).resolves.toBe(true);
    await expect(verifyPassword('WrongPassword123!', hash)).resolves.toBe(false);
  });
});
