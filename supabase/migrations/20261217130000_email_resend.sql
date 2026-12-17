/*
  Resend for failed emails: the log keeps the message, and marks a row once it
  has been resent. The message never goes to the browser; the log functions
  report only whether a row can be resent.
*/

ALTER TABLE public.email_log
    ADD COLUMN IF NOT EXISTS message   jsonb,
    ADD COLUMN IF NOT EXISTS resent_at timestamptz;

CREATE OR REPLACE FUNCTION public.fn_get_email_log(
    p_status text DEFAULT NULL, p_kind text DEFAULT NULL,
    p_page_index integer DEFAULT 1, p_page_size integer DEFAULT 25
)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
    v_ctx   t_request_context;
    v_size  integer := LEAST(GREATEST(COALESCE(p_page_size, 25), 1), 100);
    v_page  integer := GREATEST(COALESCE(p_page_index, 1), 1);
    v_total integer;
    v_rows  jsonb;
BEGIN
    BEGIN
        v_ctx := fn_get_request_context('fn_get_email_log');
        IF NOT COALESCE(fn_is_admin(), false) THEN RAISE EXCEPTION 'Admin access required'; END IF;

        SELECT count(*) INTO v_total FROM public.email_log e
        WHERE e.tenant_id = v_ctx.tenant_id
          AND (p_status IS NULL OR e.status = p_status)
          AND (p_kind IS NULL OR e.kind = p_kind);

        SELECT COALESCE(jsonb_agg(
                   (to_jsonb(l) - 'message') || jsonb_build_object(
                       'can_resend', l.status = 'failed' AND l.message IS NOT NULL AND l.resent_at IS NULL)
                   ORDER BY l.created_at DESC, l.id DESC), '[]'::jsonb) INTO v_rows
        FROM (
            SELECT * FROM public.email_log e
            WHERE e.tenant_id = v_ctx.tenant_id
              AND (p_status IS NULL OR e.status = p_status)
              AND (p_kind IS NULL OR e.kind = p_kind)
            ORDER BY e.created_at DESC, e.id DESC
            LIMIT v_size OFFSET (v_page - 1) * v_size
        ) l;

        RETURN fn_response_success(
            p_data := jsonb_build_object('rows', v_rows, 'total', v_total, 'page_size', v_size),
            p_message := 'Email log retrieved', p_total_records := v_total,
            p_page_size := v_size, p_page_index := v_page);
    EXCEPTION WHEN OTHERS THEN
        RETURN fn_response_error('fn_get_email_log', SQLERRM, '{}'::jsonb, v_ctx.tenant_id, v_ctx.user_id);
    END;
END;
$function$;

-- The settings function no longer needs to carry the log (the Email Log page
-- has its own function), so it cannot leak stored messages.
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
            'tenant_id', v_ctx.tenant_id
        ) INTO v_data;

        RETURN fn_response_success(p_data := v_data, p_message := 'Email settings retrieved',
                                   p_total_records := 1, p_page_size := 1, p_page_index := 1);
    EXCEPTION WHEN OTHERS THEN
        RETURN fn_response_error('fn_get_email_settings', SQLERRM, '{}'::jsonb, v_ctx.tenant_id, v_ctx.user_id);
    END;
END;
$function$;

NOTIFY pgrst, 'reload schema';
