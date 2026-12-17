import 'server-only';
import type { ProviderKind } from './types';

export interface Message {
  to: string[];
  cc: string[];
  bcc: string[];
  replyTo?: string;
  subject: string;
  html: string;
}

export interface Sender {
  fromEmail: string;
  fromName: string | null;
  // Plain settings and decrypted secrets together.
  settings: Record<string, string>;
}

async function request(url: string, init: RequestInit): Promise<Response> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(15_000), cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`${new URL(url).host} ${response.status}: ${(await response.text()).slice(0, 500)}`);
  }
  return response;
}

async function accessToken(url: string, params: Record<string, string>): Promise<string> {
  const response = await request(url, { method: 'POST', body: new URLSearchParams(params) });
  const json = (await response.json()) as { access_token?: string };
  if (!json.access_token) throw new Error('No access token returned');
  return json.access_token;
}

const word = (value: string) => `=?UTF-8?B?${Buffer.from(value).toString('base64')}?=`;

const senders: Record<ProviderKind, (from: Sender, message: Message) => Promise<void>> = {
  async resend(from, m) {
    const name = from.fromName?.replace(/["<>\r\n]/g, '');
    await request('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${from.settings.api_key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: name ? `"${name}" <${from.fromEmail}>` : from.fromEmail,
        to: m.to,
        cc: m.cc.length ? m.cc : undefined,
        bcc: m.bcc.length ? m.bcc : undefined,
        reply_to: m.replyTo,
        subject: m.subject,
        html: m.html,
      }),
    });
  },

  async microsoft(from, m) {
    const { tenant_id, client_id, client_secret } = from.settings;
    const token = await accessToken(
      `https://login.microsoftonline.com/${encodeURIComponent(tenant_id)}/oauth2/v2.0/token`,
      { grant_type: 'client_credentials', client_id, client_secret, scope: 'https://graph.microsoft.com/.default' }
    );
    const list = (addresses: string[]) => addresses.map((address) => ({ emailAddress: { address } }));
    await request(`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(from.fromEmail)}/sendMail`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: {
          subject: m.subject,
          body: { contentType: 'HTML', content: m.html },
          toRecipients: list(m.to),
          ccRecipients: list(m.cc),
          bccRecipients: list(m.bcc),
          replyTo: m.replyTo ? list([m.replyTo]) : [],
        },
      }),
    });
  },

  async google(from, m) {
    const { client_id, client_secret, refresh_token } = from.settings;
    const token = await accessToken('https://oauth2.googleapis.com/token', {
      grant_type: 'refresh_token',
      client_id,
      client_secret,
      refresh_token,
    });
    // Addresses are validated and the subject stripped of line breaks by the
    // caller, so nothing here can inject extra headers.
    const headers = [
      `From: ${from.fromName ? `${word(from.fromName)} ` : ''}<${from.fromEmail}>`,
      `To: ${m.to.join(', ')}`,
      m.cc.length ? `Cc: ${m.cc.join(', ')}` : '',
      m.bcc.length ? `Bcc: ${m.bcc.join(', ')}` : '',
      m.replyTo ? `Reply-To: ${m.replyTo}` : '',
      `Subject: ${word(m.subject)}`,
      'MIME-Version: 1.0',
      'Content-Type: text/html; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
    ].filter(Boolean);
    const body = Buffer.from(m.html).toString('base64').replace(/.{76}/g, '$&\r\n');
    await request('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ raw: Buffer.from(`${headers.join('\r\n')}\r\n\r\n${body}`).toString('base64url') }),
    });
  },
};

export function deliver(provider: ProviderKind, from: Sender, message: Message): Promise<void> {
  return senders[provider](from, message);
}
