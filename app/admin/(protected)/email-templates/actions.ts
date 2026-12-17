'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { callRpc } from '@/lib/supabase/rpc';
import { encrypt } from '@/lib/email/crypto';
import { isEmail, parseAddresses } from '@/lib/email/render';
import { resendFromLog, sendTestEmail } from '@/lib/email/send';
import { PROVIDERS, type EmailSettings, type ProviderKind } from '@/lib/email/types';

export interface FormState {
  error: string | null;
  message?: string;
}

const text = (formData: FormData, name: string) => String(formData.get(name) ?? '').trim();

export async function saveTemplate(_prev: FormState, formData: FormData): Promise<FormState> {
  for (const field of ['to', 'cc', 'bcc']) {
    const bad = text(formData, field)
      .split(/[,;\n]/)
      .map((a) => a.trim())
      .filter((a) => a && !isEmail(a));
    if (bad.length) return { error: `Not a valid email address: ${bad.join(', ')}` };
  }
  const replyTo = text(formData, 'reply_to');
  if (replyTo && replyTo !== '{{email}}' && !isEmail(replyTo)) {
    return { error: 'Reply-To must be an email address or {{email}}.' };
  }

  const supabase = await createClient();
  const providerId = text(formData, 'provider_id');
  const { error } = await callRpc(supabase, 'fn_save_email_template', {
    p_id: Number(formData.get('id')),
    p_provider_id: providerId ? Number(providerId) : null,
    p_to: parseAddresses(text(formData, 'to')).join(', '),
    p_cc: parseAddresses(text(formData, 'cc')).join(', '),
    p_bcc: parseAddresses(text(formData, 'bcc')).join(', '),
    p_reply_to: replyTo,
    p_subject: text(formData, 'subject'),
    p_body_html: text(formData, 'body_html'),
    p_send_ack: formData.get('send_ack') === 'on',
    p_ack_subject: text(formData, 'ack_subject'),
    p_ack_body_html: text(formData, 'ack_body_html'),
    p_is_active: formData.get('is_active') === 'on',
  });
  if (error) return { error };

  revalidatePath('/admin/email-templates', 'layout');
  return { error: null, message: 'Saved.' };
}

export async function saveProvider(_prev: FormState, formData: FormData): Promise<FormState> {
  const kind = text(formData, 'provider') as ProviderKind;
  if (!Object.hasOwn(PROVIDERS, kind)) return { error: 'Choose a provider.' };
  const fromEmail = text(formData, 'from_email');
  if (!isEmail(fromEmail)) return { error: 'From email is not a valid address.' };

  const id = text(formData, 'id');
  const config: Record<string, string> = {};
  const secrets: Record<string, string> = {};
  try {
    for (const field of PROVIDERS[kind].fields) {
      const value = text(formData, `field_${field.key}`);
      if (!field.secret) {
        if (!value) return { error: `${field.label} is required.` };
        config[field.key] = value;
      } else if (value) {
        secrets[field.key] = encrypt(value);
      } else if (formData.get(`has_${field.key}`) !== '1') {
        return { error: `${field.label} is required.` };
      }
    }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Could not encrypt the secret.' };
  }

  const supabase = await createClient();
  const { error } = await callRpc(supabase, 'fn_save_email_provider', {
    p_id: id ? Number(id) : null,
    p_name: text(formData, 'name'),
    p_provider: kind,
    p_from_email: fromEmail,
    p_from_name: text(formData, 'from_name'),
    p_config: config,
    p_secrets: secrets,
    p_is_default: formData.get('is_default') === 'on',
    p_is_active: formData.get('is_active') === 'on',
  });
  if (error) return { error };

  revalidatePath('/admin/email-providers');
  return { error: null, message: 'Saved.' };
}

export async function deleteProvider(id: number): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await callRpc(supabase, 'fn_delete_email_provider', { p_id: id });
  if (error) return { error };
  revalidatePath('/admin/email-providers');
  return { error: null };
}

export async function testProvider(id: number, to: string): Promise<FormState> {
  if (!isEmail(to)) return { error: 'Enter a valid email address to send the test to.' };
  const supabase = await createClient();
  // Admin-checked and tenant-scoped, so it also authorises the send below.
  const { data, error } = await callRpc<EmailSettings>(supabase, 'fn_get_email_settings');
  if (error || !data) return { error: error ?? 'Could not load providers.' };
  if (!data.providers.some((p) => p.id === id)) return { error: 'Provider not found.' };

  const failure = await sendTestEmail(data.tenant_id, id, to);
  revalidatePath('/admin/email-log');
  return failure ? { error: failure } : { error: null, message: `Test email sent to ${to}.` };
}

export async function resendEmail(logId: number): Promise<FormState> {
  const supabase = await createClient();
  // Admin-checked, and gives the admin's own tenant.
  const { data, error } = await callRpc<EmailSettings>(supabase, 'fn_get_email_settings');
  if (error || !data) return { error: error ?? 'Could not check your access.' };

  const failure = await resendFromLog(data.tenant_id, Number(logId));
  revalidatePath('/admin/email-log');
  return failure ? { error: failure } : { error: null, message: 'Email sent.' };
}
