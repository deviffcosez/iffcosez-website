/* Admin > Email Log: the send log, newest first, filtered and paged. */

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

        SELECT COALESCE(jsonb_agg(to_jsonb(l) ORDER BY l.created_at DESC, l.id DESC), '[]'::jsonb) INTO v_rows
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

REVOKE ALL ON FUNCTION public.fn_get_email_log(text, text, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_get_email_log(text, text, integer, integer) TO authenticated, service_role;

NOTIFY pgrst, 'reload schema';
