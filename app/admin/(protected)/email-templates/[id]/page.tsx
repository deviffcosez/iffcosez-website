import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { callRpc } from '@/lib/supabase/rpc';
import type { EmailSettings } from '@/lib/email/types';
import { EmailTemplateForm } from '@/components/admin/EmailTemplateForm';

export default async function EmailTemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await callRpc<EmailSettings>(supabase, 'fn_get_email_settings');
  const template = data?.templates.find((t) => t.id === Number(id));
  if (!data || !template) notFound();

  return <EmailTemplateForm template={template} providers={data.providers} />;
}
