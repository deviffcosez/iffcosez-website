/*
  Email service: providers, per-event templates and a send log.

  RLS is on with no policies. Admins go through the SECURITY DEFINER functions
  below; the server-side sender (lib/email) uses the secret key.
  Provider secrets arrive already encrypted by the app (AES-GCM) and are never
  returned to the browser.
*/

CREATE TABLE IF NOT EXISTS public.email_providers (
    id         bigserial PRIMARY KEY,
    tenant_id  bigint      NOT NULL,
    name       text        NOT NULL,
    provider   text        NOT NULL CHECK (provider IN ('resend', 'microsoft', 'google')),
    from_email text        NOT NULL,
    from_name  text,
    config     jsonb       NOT NULL DEFAULT '{}'::jsonb,
    secrets    jsonb       NOT NULL DEFAULT '{}'::jsonb,
    is_default boolean     NOT NULL DEFAULT false,
    is_active  boolean     NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz
);

CREATE UNIQUE INDEX IF NOT EXISTS email_providers_one_default
    ON public.email_providers (tenant_id) WHERE is_default;

CREATE TABLE IF NOT EXISTS public.email_templates (
    id            bigserial PRIMARY KEY,
    tenant_id     bigint      NOT NULL,
    event_key     text        NOT NULL,
    name          text        NOT NULL,
    provider_id   bigint      REFERENCES public.email_providers(id) ON DELETE SET NULL,
    to_addresses  text        NOT NULL DEFAULT '',
    cc_addresses  text        NOT NULL DEFAULT '',
    bcc_addresses text        NOT NULL DEFAULT '',
    reply_to      text        NOT NULL DEFAULT '',
    subject       text        NOT NULL,
    body_html     text        NOT NULL,
    send_ack      boolean     NOT NULL DEFAULT false,
    ack_subject   text        NOT NULL DEFAULT '',
    ack_body_html text        NOT NULL DEFAULT '',
    is_active     boolean     NOT NULL DEFAULT true,
    updated_at    timestamptz NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, event_key)
);

CREATE TABLE IF NOT EXISTS public.email_log (
    id            bigserial PRIMARY KEY,
    tenant_id     bigint      NOT NULL,
    event_key     text        NOT NULL,
    kind          text        NOT NULL CHECK (kind IN ('notification', 'acknowledgement', 'test')),
    provider      text,
    to_addresses  text,
    subject       text,
    status        text        NOT NULL CHECK (status IN ('sent', 'failed')),
    error         text,
    reference_id  bigint,
    created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS email_log_tenant_idx ON public.email_log (tenant_id, created_at DESC);

ALTER TABLE public.email_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_log       ENABLE ROW LEVEL SECURITY;

-- ── Admin: everything the two admin pages show ──────────────────────────

CREATE OR REPLACE FUNCTION public.fn_get_email_settings()
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
    v_ctx  t_request_context;
    v_data jsonb;
BEGIN
    BEGIN
        v_ctx := fn_get_request_context('fn_get_email_settings');
        IF NOT COALESCE(fn_is_admin(), false) THEN RAISE EXCEPTION 'Admin access required'; END IF;

        SELECT jsonb_build_object(
            'providers', COALESCE((
                SELECT jsonb_agg(jsonb_build_object(
                    'id', p.id, 'name', p.name, 'provider', p.provider,
                    'from_email', p.from_email, 'from_name', p.from_name,
                    'config', p.config,
                    'secret_keys', COALESCE((SELECT jsonb_agg(k) FROM jsonb_object_keys(p.secrets) k), '[]'::jsonb),
                    'is_default', p.is_default, 'is_active', p.is_active) ORDER BY p.id)
                FROM public.email_providers p WHERE p.tenant_id = v_ctx.tenant_id), '[]'::jsonb),
            'templates', COALESCE((
                SELECT jsonb_agg(to_jsonb(t) ORDER BY t.id)
                FROM public.email_templates t WHERE t.tenant_id = v_ctx.tenant_id), '[]'::jsonb),
            'log', COALESCE((
                SELECT jsonb_agg(to_jsonb(l) ORDER BY l.created_at DESC)
                FROM (SELECT * FROM public.email_log e WHERE e.tenant_id = v_ctx.tenant_id
                      ORDER BY e.created_at DESC LIMIT 50) l), '[]'::jsonb),
            'tenant_id', v_ctx.tenant_id
        ) INTO v_data;

        RETURN fn_response_success(p_data := v_data, p_message := 'Email settings retrieved',
                                   p_total_records := 1, p_page_size := 1, p_page_index := 1);
    EXCEPTION WHEN OTHERS THEN
        RETURN fn_response_error('fn_get_email_settings', SQLERRM, '{}'::jsonb, v_ctx.tenant_id, v_ctx.user_id);
    END;
END;
$function$;

-- ── Admin: save provider ────────────────────────────────────────────────
-- p_secrets holds only the secrets being changed; the rest are kept.

CREATE OR REPLACE FUNCTION public.fn_save_email_provider(
    p_id bigint, p_name text, p_provider text, p_from_email text, p_from_name text,
    p_config jsonb, p_secrets jsonb, p_is_default boolean, p_is_active boolean
)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
    v_ctx t_request_context;
    v_id  bigint;
BEGIN
    BEGIN
        v_ctx := fn_get_request_context('fn_save_email_provider');
        IF NOT COALESCE(fn_is_admin(), false) THEN RAISE EXCEPTION 'Admin access required'; END IF;
        IF trim(COALESCE(p_name, '')) = '' OR trim(COALESCE(p_from_email, '')) = '' THEN
            RAISE EXCEPTION 'Name and From email are required';
        END IF;

        IF COALESCE(p_is_default, false) THEN
            UPDATE public.email_providers SET is_default = false
            WHERE tenant_id = v_ctx.tenant_id AND is_default;
        END IF;

        IF p_id IS NULL THEN
            INSERT INTO public.email_providers
                (tenant_id, name, provider, from_email, from_name, config, secrets, is_default, is_active)
            VALUES
                (v_ctx.tenant_id, trim(p_name), p_provider, trim(p_from_email), NULLIF(trim(COALESCE(p_from_name, '')), ''),
                 COALESCE(p_config, '{}'::jsonb), COALESCE(p_secrets, '{}'::jsonb),
                 COALESCE(p_is_default, false), COALESCE(p_is_active, true))
            RETURNING id INTO v_id;
        ELSE
            UPDATE public.email_providers e SET
                name = trim(p_name),
                secrets = CASE WHEN e.provider = p_provider THEN e.secrets ELSE '{}'::jsonb END
                          || COALESCE(p_secrets, '{}'::jsonb),
                provider = p_provider,
                from_email = trim(p_from_email),
                from_name = NULLIF(trim(COALESCE(p_from_name, '')), ''),
                config = COALESCE(p_config, '{}'::jsonb),
                is_default = COALESCE(p_is_default, false),
                is_active = COALESCE(p_is_active, true),
                updated_at = now()
            WHERE e.id = p_id AND e.tenant_id = v_ctx.tenant_id
            RETURNING e.id INTO v_id;
            IF v_id IS NULL THEN RAISE EXCEPTION 'Provider not found'; END IF;
        END IF;

        RETURN fn_response_success(p_data := jsonb_build_object('id', v_id), p_message := 'Provider saved',
                                   p_total_records := 1, p_page_size := 1, p_page_index := 1);
    EXCEPTION WHEN OTHERS THEN
        RETURN fn_response_error('fn_save_email_provider', SQLERRM, '{}'::jsonb, v_ctx.tenant_id, v_ctx.user_id);
    END;
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_delete_email_provider(p_id bigint)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
    v_ctx t_request_context;
BEGIN
    BEGIN
        v_ctx := fn_get_request_context('fn_delete_email_provider');
        IF NOT COALESCE(fn_is_admin(), false) THEN RAISE EXCEPTION 'Admin access required'; END IF;
        DELETE FROM public.email_providers WHERE id = p_id AND tenant_id = v_ctx.tenant_id;
        IF NOT FOUND THEN RAISE EXCEPTION 'Provider not found'; END IF;
        RETURN fn_response_success(p_data := '{}'::jsonb, p_message := 'Provider deleted',
                                   p_total_records := 1, p_page_size := 1, p_page_index := 1);
    EXCEPTION WHEN OTHERS THEN
        RETURN fn_response_error('fn_delete_email_provider', SQLERRM, '{}'::jsonb, v_ctx.tenant_id, v_ctx.user_id);
    END;
END;
$function$;

-- ── Admin: save template ────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.fn_save_email_template(
    p_id bigint, p_provider_id bigint, p_to text, p_cc text, p_bcc text, p_reply_to text,
    p_subject text, p_body_html text, p_send_ack boolean, p_ack_subject text,
    p_ack_body_html text, p_is_active boolean
)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
    v_ctx t_request_context;
BEGIN
    BEGIN
        v_ctx := fn_get_request_context('fn_save_email_template');
        IF NOT COALESCE(fn_is_admin(), false) THEN RAISE EXCEPTION 'Admin access required'; END IF;
        IF trim(COALESCE(p_subject, '')) = '' OR trim(COALESCE(p_body_html, '')) = '' THEN
            RAISE EXCEPTION 'Subject and body are required';
        END IF;
        IF p_send_ack AND (trim(COALESCE(p_ack_subject, '')) = '' OR trim(COALESCE(p_ack_body_html, '')) = '') THEN
            RAISE EXCEPTION 'Acknowledgement subject and body are required when it is switched on';
        END IF;
        IF p_provider_id IS NOT NULL AND NOT EXISTS (
            SELECT 1 FROM public.email_providers WHERE id = p_provider_id AND tenant_id = v_ctx.tenant_id) THEN
            RAISE EXCEPTION 'Provider not found';
        END IF;

        UPDATE public.email_templates SET
            provider_id = p_provider_id,
            to_addresses = trim(COALESCE(p_to, '')),
            cc_addresses = trim(COALESCE(p_cc, '')),
            bcc_addresses = trim(COALESCE(p_bcc, '')),
            reply_to = trim(COALESCE(p_reply_to, '')),
            subject = trim(p_subject),
            body_html = p_body_html,
            send_ack = COALESCE(p_send_ack, false),
            ack_subject = trim(COALESCE(p_ack_subject, '')),
            ack_body_html = COALESCE(p_ack_body_html, ''),
            is_active = COALESCE(p_is_active, true),
            updated_at = now()
        WHERE id = p_id AND tenant_id = v_ctx.tenant_id;
        IF NOT FOUND THEN RAISE EXCEPTION 'Template not found'; END IF;

        RETURN fn_response_success(p_data := '{}'::jsonb, p_message := 'Template saved',
                                   p_total_records := 1, p_page_size := 1, p_page_index := 1);
    EXCEPTION WHEN OTHERS THEN
        RETURN fn_response_error('fn_save_email_template', SQLERRM, '{}'::jsonb, v_ctx.tenant_id, v_ctx.user_id);
    END;
END;
$function$;

DO $$
DECLARE f text;
BEGIN
    FOREACH f IN ARRAY ARRAY[
        'fn_get_email_settings()',
        'fn_save_email_provider(bigint, text, text, text, text, jsonb, jsonb, boolean, boolean)',
        'fn_delete_email_provider(bigint)',
        'fn_save_email_template(bigint, bigint, text, text, text, text, text, text, boolean, text, text, boolean)'
    ] LOOP
        EXECUTE format('REVOKE ALL ON FUNCTION public.%s FROM PUBLIC, anon', f);
        EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO authenticated, service_role', f);
    END LOOP;
END $$;

-- ── Seed templates for tenant 1. Nothing is sent until "To" is filled in. ─

INSERT INTO public.email_templates
    (tenant_id, event_key, name, reply_to, subject, body_html, ack_subject, ack_body_html)
VALUES
    (1, 'lead.created', 'New lead', '{{email}}',
     'New enquiry: {{first_name}} ({{lead_source}})',
     '<p>A new enquiry was received on the website.</p>{{details_table}}',
     'We have received your enquiry',
     '<p>Dear {{first_name}},</p><p>Thank you for contacting IFFCO Kisan SEZ. We have received your enquiry and our team will get in touch with you.</p><p>Regards,<br>IFFCO Kisan SEZ</p>'),
    (1, 'ticket.created', 'New ticket', '{{email}}',
     'New ticket: {{subject}}',
     '<p>A new support ticket was raised.</p>{{details_table}}',
     'We have received your request',
     '<p>Dear {{first_name}},</p><p>We have received your request and our team will get back to you.</p><p>Regards,<br>IFFCO Kisan SEZ</p>')
ON CONFLICT (tenant_id, event_key) DO NOTHING;

NOTIFY pgrst, 'reload schema';
