'use client';

import { Combobox } from '@buildframe/ui';
import { useActionState, useState } from 'react';
import { Mail, Loader2 } from 'lucide-react';
import { saveTemplate } from '@/app/admin/(protected)/email-templates/actions';
import type { EmailProvider, EmailTemplate } from '@/lib/email/types';
import { AdminPageHeader } from './AdminPageHeader';
import { CollapsibleSection } from './CollapsibleSection';
import { submitWithoutReset } from './submitWithoutReset';
import { buttonCls, checkCls, errorCls, inputCls, labelCls, okCls } from './emailStyles';

const FORM_ID = 'email-template-form';

export function EmailTemplateForm({ template, providers }: { template: EmailTemplate; providers: EmailProvider[] }) {
  const [state, formAction, pending] = useActionState(saveTemplate, { error: null });
  const [sendAck, setSendAck] = useState(template.send_ack);

  const field = (name: string, label: string, value: string, placeholder?: string) => (
    <div>
      <label className={labelCls} htmlFor={name}>{label}</label>
      <input id={name} name={name} defaultValue={value} placeholder={placeholder} className={inputCls} />
    </div>
  );
  const body = (name: string, label: string, value: string) => (
    <div>
      <label className={labelCls} htmlFor={name}>{label}</label>
      <textarea id={name} name={name} rows={8} defaultValue={value} className={`${inputCls} font-mono`} />
    </div>
  );

  return (
    <>
      <AdminPageHeader
        icon={<Mail className="w-4 h-4" />}
        title={template.name}
        subtitle={`Email sent on ${template.event_key}`}
        action={
          <button type="submit" form={FORM_ID} disabled={pending} className={buttonCls}>
            {pending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {pending ? 'Saving…' : 'Save Changes'}
          </button>
        }
      />

      <div className="px-4 sm:px-6 py-6">
        <form id={FORM_ID} onSubmit={submitWithoutReset(formAction)} className="space-y-4">
          <input type="hidden" name="id" defaultValue={template.id} />
          {state.error && <p className={errorCls}>{state.error}</p>}
          {state.message && !pending && <p className={okCls}>{state.message}</p>}

          <CollapsibleSection title="Receivers">
            <div className="space-y-4">
              {field('to', 'To (separate addresses with commas)', template.to_addresses, 'sales@iffcosez.in')}
              {field('cc', 'CC', template.cc_addresses)}
              {field('bcc', 'BCC', template.bcc_addresses)}
              {field('reply_to', 'Reply-To', template.reply_to, '{{email}}')}
              <div>
                <label className={labelCls} htmlFor="provider_id">Send with</label>
                <Combobox
                  id="provider_id"
                  name="provider_id"
                  defaultValue={String(template.provider_id ?? '')}
                  emptyLabel="Default provider"
                  options={providers.map((p) => ({ value: String(p.id), label: p.name }))}
                />
              </div>
              <label className={checkCls}>
                <input type="checkbox" name="is_active" defaultChecked={template.is_active} className="rounded" />
                Active (unchecked = no mail for this event)
              </label>
            </div>
          </CollapsibleSection>

          <CollapsibleSection title="Notification">
            <div className="space-y-4">
              <p className="text-xs text-slate-500">
                Placeholders: {template.event_key === 'vendor.created'
                  ? '{{vendor_name}} {{company_name}} {{category}} {{first_name}} {{email}} {{mobile}} {{city}} {{state}}'
                  : '{{first_name}} {{email}} {{phone}} {{company}} {{subject}} {{description}} {{lead_source}}'}.
                {' {{details_table}}'} lists everything that was submitted.
              </p>
              {field('subject', 'Subject', template.subject)}
              {body('body_html', 'Body (HTML)', template.body_html)}
            </div>
          </CollapsibleSection>

          <CollapsibleSection title="Acknowledgement">
            <div className="space-y-4">
              <label className={checkCls}>
                <input
                  type="checkbox"
                  name="send_ack"
                  checked={sendAck}
                  onChange={(e) => setSendAck(e.target.checked)}
                  className="rounded"
                />
                Send an acknowledgement to the person who submitted the form
              </label>
              {/* Kept mounted so the wording is saved while switched off. */}
              <div className={sendAck ? 'space-y-4' : 'hidden'}>
                <p className="text-xs text-slate-500">
                  Only {'{{first_name}}'} works here, so the form cannot be used to mail strangers custom text.
                </p>
                {field('ack_subject', 'Subject', template.ack_subject)}
                {body('ack_body_html', 'Body (HTML)', template.ack_body_html)}
              </div>
            </div>
          </CollapsibleSection>
        </form>
      </div>
    </>
  );
}
