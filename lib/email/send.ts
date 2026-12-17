import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { decrypt } from './crypto';
import { deliver, type Message } from './providers';
import { acknowledgementValues, isEmail, parseAddresses, renderHtml, renderText, type Values } from './render';
import type { EmailTemplate, ProviderKind } from './types';

// The only server-side use of the secret key: templates, provider secrets and
// the log have no RLS policies, and a public lead has no session.
function db(): SupabaseClient {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error('SUPABASE_SECRET_KEY is not set');
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false } });
}

interface ProviderRow {
  id: number;
  provider: ProviderKind;
  from_email: string;
  from_name: string | null;
  config: Record<string, string>;
  secrets: Record<string, string>;
}

// The provider picked on the template, otherwise the tenant's default.
async function findProvider(client: SupabaseClient, tenantId: number, id: number | null): Promise<ProviderRow | null> {
  const query = client.from('email_providers').select('*').eq('tenant_id', tenantId).eq('is_active', true);
  const { data, error } = await (id ? query.eq('id', id) : query.eq('is_default', true)).maybeSingle();
  if (error) throw new Error(error.message);
  return data as ProviderRow | null;
}

async function sendAndLog(
  client: SupabaseClient,
  tenantId: number,
  provider: ProviderRow | null,
  message: Message,
  log: { event_key: string; kind: 'notification' | 'acknowledgement' | 'test'; reference_id?: number }
): Promise<string | null> {
  let failure: string | null = null;
  try {
    if (!provider) throw new Error('No active email provider (set one as default or pick it on the template)');
    const secrets = Object.fromEntries(Object.entries(provider.secrets).map(([k, v]) => [k, decrypt(v)]));
    await deliver(
      provider.provider,
      { fromEmail: provider.from_email, fromName: provider.from_name, settings: { ...provider.config, ...secrets } },
      message
    );
  } catch (error) {
    failure = error instanceof Error ? error.message : String(error);
  }
  const { error } = await client.from('email_log').insert({
    tenant_id: tenantId,
    ...log,
    provider: provider?.provider ?? null,
    to_addresses: message.to.join(', '),
    subject: message.subject,
    status: failure ? 'failed' : 'sent',
    error: failure,
  });
  if (error) console.error('email_log insert failed:', error.message);
  return failure;
}

// Limits how much mail a flood of public form posts can trigger.
async function acknowledgementAllowed(client: SupabaseClient, tenantId: number, address: string): Promise<boolean> {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const recent = () =>
    client
      .from('email_log')
      .select('id', { count: 'exact', head: true })
      .eq('tenant_id', tenantId)
      .eq('kind', 'acknowledgement')
      .gte('created_at', since);
  const [same, all] = await Promise.all([recent().eq('to_addresses', address), recent()]);
  return !same.error && !all.error && (same.count ?? 0) < 2 && (all.count ?? 0) < 30;
}

/**
 * Sends the mail configured for an event: the notification to the template's
 * To/CC/BCC and, if switched on, the acknowledgement to `values.email`.
 * Never throws — a mail problem must not affect whatever raised the event.
 */
export async function sendEventEmail(
  eventKey: string,
  tenantId: number,
  values: Values,
  referenceId?: number
): Promise<void> {
  try {
    const client = db();
    const { data, error } = await client
      .from('email_templates')
      .select('*')
      .eq('tenant_id', tenantId)
      .eq('event_key', eventKey)
      .eq('is_active', true)
      .maybeSingle();
    if (error) throw new Error(error.message);
    const template = data as EmailTemplate | null;
    if (!template) return;

    const provider = await findProvider(client, tenantId, template.provider_id);
    const to = parseAddresses(template.to_addresses);
    const log = { event_key: eventKey, reference_id: referenceId };

    if (to.length) {
      const replyTo = renderText(template.reply_to, values);
      await sendAndLog(
        client,
        tenantId,
        provider,
        {
          to,
          cc: parseAddresses(template.cc_addresses),
          bcc: parseAddresses(template.bcc_addresses),
          replyTo: isEmail(replyTo) ? replyTo : undefined,
          subject: renderText(template.subject, values),
          html: renderHtml(template.body_html, values),
        },
        { ...log, kind: 'notification' }
      );
    }

    const visitor = (values.email ?? '').trim().toLowerCase();
    if (template.send_ack && isEmail(visitor) && (await acknowledgementAllowed(client, tenantId, visitor))) {
      const safe = acknowledgementValues(values);
      await sendAndLog(
        client,
        tenantId,
        provider,
        {
          to: [visitor],
          cc: [],
          bcc: [],
          subject: renderText(template.ack_subject, safe),
          html: renderHtml(template.ack_body_html, safe),
        },
        { ...log, kind: 'acknowledgement' }
      );
    }
  } catch (error) {
    console.error(`Email for ${eventKey} failed:`, error);
  }
}

// Admin "send test" button. The caller must already have checked that
// providerId belongs to the signed-in admin's tenant.
export async function sendTestEmail(tenantId: number, providerId: number, to: string): Promise<string | null> {
  try {
    const client = db();
    const provider = await findProvider(client, tenantId, providerId);
    if (!provider) return 'Provider is inactive or missing';
    return await sendAndLog(
      client,
      tenantId,
      provider,
      { to: [to], cc: [], bcc: [], subject: 'Test email from the website', html: '<p>The email provider works.</p>' },
      { event_key: 'test', kind: 'test' }
    );
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

// Flattens a lead or ticket row (plus its free-form `data`) into placeholders.
export function rowValues(row: object, keys: string[]): Values {
  const source = row as Record<string, unknown>;
  const extra = (source.data ?? {}) as Record<string, unknown>;
  const values: Values = {};
  for (const [key, value] of [...keys.map((k) => [k, source[k]] as const), ...Object.entries(extra)]) {
    if (typeof value === 'string' || typeof value === 'number') values[key] = String(value);
  }
  return values;
}
