import { Send } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { callRpc } from '@/lib/supabase/rpc';
import type { EmailSettings } from '@/lib/email/types';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { CollapsibleSection } from '@/components/admin/CollapsibleSection';
import { EmailProviderForm } from '@/components/admin/EmailProviderForm';
import { errorCls } from '@/components/admin/emailStyles';

export default async function EmailProvidersPage() {
  const supabase = await createClient();
  const { data, error } = await callRpc<EmailSettings>(supabase, 'fn_get_email_settings');

  return (
    <>
      <AdminPageHeader
        icon={<Send className="w-4 h-4" />}
        title="Email Providers"
        subtitle="The services the website sends mail through."
      />
      <div className="px-4 sm:px-6 py-6 space-y-4">
        {error && <p className={errorCls}>{error}</p>}
        {data?.providers.map((p) => (
          <CollapsibleSection key={p.id} title={`${p.name}${p.is_default ? ' (default)' : ''}${p.is_active ? '' : ' — inactive'}`}>
            <EmailProviderForm provider={p} />
          </CollapsibleSection>
        ))}
        {data && (
          <CollapsibleSection title="Add a provider">
            {/* Remounts after an add, clearing the form. */}
            <EmailProviderForm key={data.providers.length} />
          </CollapsibleSection>
        )}
      </div>
    </>
  );
}
