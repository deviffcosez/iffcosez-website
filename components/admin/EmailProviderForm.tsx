'use client';

import { Combobox } from '@buildframe/ui';
import { useActionState, useState, useTransition } from 'react';
import { Loader2 } from 'lucide-react';
import {
  deleteProvider,
  saveProvider,
  testProvider,
  type FormState,
} from '@/app/admin/(protected)/email-templates/actions';
import { PROVIDERS, type EmailProvider, type ProviderKind } from '@/lib/email/types';
import { ConfirmDialog } from './ConfirmDialog';
import { submitWithoutReset } from './submitWithoutReset';
import { buttonCls, checkCls, errorCls, inputCls, labelCls, okCls } from './emailStyles';

const linkCls = 'text-xs font-bold text-slate-600 dark:text-slate-300 hover:underline disabled:opacity-60';

export function EmailProviderForm({ provider }: { provider?: EmailProvider }) {
  const [state, formAction, pending] = useActionState(saveProvider, { error: null });
  const [kind, setKind] = useState<ProviderKind>(provider?.provider ?? 'resend');
  const [testTo, setTestTo] = useState('');
  const [other, setOther] = useState<FormState>({ error: null });
  const [busy, startTransition] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const uid = provider?.id ?? 'new';

  const input = (name: string, label: string, value: string, extra: Record<string, unknown> = {}) => (
    <div key={name}>
      <label className={labelCls} htmlFor={`${uid}-${name}`}>{label}</label>
      <input id={`${uid}-${name}`} name={name} defaultValue={value} className={inputCls} {...extra} />
    </div>
  );

  return (
    <div className="space-y-4">
      <form onSubmit={submitWithoutReset(formAction)} className="space-y-4">
        {provider && <input type="hidden" name="id" defaultValue={provider.id} />}
        {state.error && <p className={errorCls}>{state.error}</p>}
        {state.message && !pending && <p className={okCls}>{state.message}</p>}

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls} htmlFor={`${uid}-provider`}>Provider</label>
            <Combobox
              id={`${uid}-provider`}
              name="provider"
              required
              value={kind}
              onChange={(v) => setKind(v as ProviderKind)}
              options={Object.entries(PROVIDERS).map(([value, { label }]) => ({ value, label }))}
            />
          </div>
          {input('name', 'Name', provider?.name ?? '', { required: true, placeholder: 'e.g. Website mail' })}
          {input('from_email', 'From email', provider?.from_email ?? '', { required: true, type: 'email' })}
          {input('from_name', 'From name', provider?.from_name ?? '')}
          {PROVIDERS[kind].fields.map((f) => {
            const stored = provider?.provider === kind && provider.secret_keys.includes(f.key);
            return (
              <div key={`${kind}-${f.key}`}>
                {input(
                  `field_${f.key}`,
                  f.label,
                  !f.secret && provider?.provider === kind ? provider.config[f.key] ?? '' : '',
                  f.secret
                    ? { type: 'password', autoComplete: 'new-password', placeholder: stored ? 'Saved — leave blank to keep' : '' }
                    : {}
                )}
                {stored && <input type="hidden" name={`has_${f.key}`} value="1" />}
              </div>
            );
          })}
        </div>

        <p className="text-xs text-slate-500">{PROVIDERS[kind].help}</p>

        <div className="flex flex-wrap items-center gap-4">
          <label className={checkCls}>
            <input type="checkbox" name="is_default" defaultChecked={provider?.is_default ?? false} className="rounded" />
            Default
          </label>
          <label className={checkCls}>
            <input type="checkbox" name="is_active" defaultChecked={provider?.is_active ?? true} className="rounded" />
            Active
          </label>
          <button type="submit" disabled={pending} className={`${buttonCls} ml-auto`}>
            {pending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {provider ? 'Save' : 'Add Provider'}
          </button>
        </div>
      </form>

      {provider && (
        <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4">
          {other.error && <p className={errorCls}>{other.error}</p>}
          {other.message && <p className={okCls}>{other.message}</p>}
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="email"
              value={testTo}
              onChange={(e) => setTestTo(e.target.value)}
              placeholder="Send a test to…"
              aria-label="Test email address"
              className={`${inputCls} max-w-xs`}
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => startTransition(async () => setOther(await testProvider(provider.id, testTo.trim())))}
              className={linkCls}
            >
              {busy ? 'Working…' : 'Send test (uses saved settings)'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmOpen(true)}
              className="ml-auto text-xs font-bold text-red-500 hover:underline disabled:opacity-60"
            >
              Delete
            </button>
          </div>
        </div>
      )}

      {provider && confirmOpen && (
        <ConfirmDialog
          title="Delete this provider?"
          message={`"${provider.name}" will be removed. Email templates that use it will fall back to the default provider.`}
          confirmLabel="Delete Provider"
          pending={busy}
          onConfirm={() =>
            startTransition(async () => {
              setOther(await deleteProvider(provider.id));
              setConfirmOpen(false);
            })
          }
          onCancel={() => setConfirmOpen(false)}
        />
      )}
    </div>
  );
}
