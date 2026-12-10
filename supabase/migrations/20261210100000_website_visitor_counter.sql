/*
============================================================================================
Description   : Footer "Visitors" counter. One row per tenant holding the running total of
                unique visitors (browsers) since December 2026. The total starts at 10001
                and goes up by one for every browser that has not been counted before.

                Table  website_visitor_counter (tenant_id, total, since)
                Function fn_hit_website_visitor_counter(p_count_new boolean)
                  p_count_new = true   add one, return the new total
                  p_count_new = false  return the current total only
                Public: callable with the publishable key, tenant 1 (same as the highlights).
============================================================================================
*/

CREATE TABLE IF NOT EXISTS public.website_visitor_counter (
    tenant_id  bigint      PRIMARY KEY,
    total      bigint      NOT NULL,
    since      date        NOT NULL DEFAULT DATE '2026-12-01',
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- All access goes through the SECURITY DEFINER function below.
ALTER TABLE public.website_visitor_counter ENABLE ROW LEVEL SECURITY;

INSERT INTO public.website_visitor_counter (tenant_id, total)
VALUES (1, 10001)
ON CONFLICT (tenant_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.fn_hit_website_visitor_counter(
    p_count_new boolean DEFAULT false
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_total bigint;
BEGIN
    IF p_count_new THEN
        UPDATE public.website_visitor_counter
        SET    total = total + 1, updated_at = now()
        WHERE  tenant_id = 1
        RETURNING total INTO v_total;
    ELSE
        SELECT total INTO v_total FROM public.website_visitor_counter WHERE tenant_id = 1;
    END IF;

    RETURN jsonb_build_object('is_success', v_total IS NOT NULL, 'total', v_total);
END;
$function$;

GRANT EXECUTE ON FUNCTION public.fn_hit_website_visitor_counter(boolean) TO anon, authenticated;
