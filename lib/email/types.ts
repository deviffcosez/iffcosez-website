export type ProviderKind = 'resend' | 'microsoft' | 'google';

// Fields each provider needs. `secret` ones are encrypted before they are
// stored and are never sent back to the browser. Shared by the admin form and
// the server actions, so adding a provider starts here.
export const PROVIDERS: Record<
  ProviderKind,
  { label: string; help: string; fields: { key: string; label: string; secret?: boolean }[] }
> = {
  resend: {
    label: 'Resend',
    help: 'The From email must be on a domain verified in Resend.',
    fields: [{ key: 'api_key', label: 'API key', secret: true }],
  },
  microsoft: {
    label: 'Microsoft 365',
    help: 'Entra app registration with the Mail.Send application permission and admin consent. The From email is the mailbox that sends.',
    fields: [
      { key: 'tenant_id', label: 'Directory (tenant) ID' },
      { key: 'client_id', label: 'Application (client) ID' },
      { key: 'client_secret', label: 'Client secret', secret: true },
    ],
  },
  google: {
    label: 'Google (Gmail)',
    help: 'OAuth client with the gmail.send scope, and a refresh token for the account in From email.',
    fields: [
      { key: 'client_id', label: 'Client ID' },
      { key: 'client_secret', label: 'Client secret', secret: true },
      { key: 'refresh_token', label: 'Refresh token', secret: true },
    ],
  },
};

export interface EmailProvider {
  id: number;
  name: string;
  provider: ProviderKind;
  from_email: string;
  from_name: string | null;
  config: Record<string, string>;
  secret_keys: string[];
  is_default: boolean;
  is_active: boolean;
}

export interface EmailTemplate {
  id: number;
  event_key: string;
  name: string;
  provider_id: number | null;
  to_addresses: string;
  cc_addresses: string;
  bcc_addresses: string;
  reply_to: string;
  subject: string;
  body_html: string;
  send_ack: boolean;
  ack_subject: string;
  ack_body_html: string;
  is_active: boolean;
}

export interface EmailLogRow {
  id: number;
  event_key: string;
  kind: 'notification' | 'acknowledgement' | 'test';
  provider: string | null;
  to_addresses: string | null;
  subject: string | null;
  status: 'sent' | 'failed';
  error: string | null;
  created_at: string;
  resent_at: string | null;
  can_resend: boolean;
}

export interface EmailSettings {
  providers: EmailProvider[];
  templates: EmailTemplate[];
  tenant_id: number;
}
