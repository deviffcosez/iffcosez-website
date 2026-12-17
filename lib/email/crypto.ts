import 'server-only';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

// AES-256-GCM for provider secrets. Changing EMAIL_ENCRYPTION_KEY makes the
// stored secrets unreadable — re-enter them in Admin > Email Providers.
function key(): Buffer {
  const secret = process.env.EMAIL_ENCRYPTION_KEY;
  if (!secret || secret.length < 32) {
    throw new Error('EMAIL_ENCRYPTION_KEY is not set (at least 32 characters)');
  }
  return createHash('sha256').update(secret).digest();
}

export function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString('base64')).join('.');
}

export function decrypt(stored: string): string {
  const [iv, tag, data] = stored.split('.').map((part) => Buffer.from(part, 'base64'));
  const decipher = createDecipheriv('aes-256-gcm', key(), iv, { authTagLength: 16 });
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}
