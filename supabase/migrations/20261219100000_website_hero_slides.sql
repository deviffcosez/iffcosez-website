/*
============================================================================================
Description   : Home page hero banner — admin-managed slides. Each slide is a background
                image plus optional eyebrow, title, subtitle and up to two buttons.
                One published slide shows like the old fixed hero; several rotate.

                Table  website_hero_slides (tenant scoped, soft delete)

                Functions
                  fn_get_website_hero_slides(p_id)       admin list, includes drafts
                  fn_save_website_hero_slide(...)        admin insert / update
                  fn_delete_website_hero_slide(p_id)     admin soft delete
                  fn_list_public_website_hero_slides()   public, published only, ordered

                Lower sort_order shows first. Seeds the existing hero (tenant 1) plus the
                new banner photo. With no published slide the site falls back to the
                built-in hero in code.
============================================================================================
*/

CREATE TABLE IF NOT EXISTS public.website_hero_slides (
    id              bigserial PRIMARY KEY,
    tenant_id       bigint      NOT NULL,
    image_url       text        NOT NULL,
    image_alt       text,
    eyebrow         text,
    title           text,
    subtitle        text,
    primary_label   text,
    primary_url     text,
    secondary_label text,
    secondary_url   text,
    sort_order      integer     NOT NULL DEFAULT 0,
    published       boolean     NOT NULL DEFAULT true,
    is_active       boolean     NOT NULL DEFAULT true,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz
);

CREATE INDEX IF NOT EXISTS website_hero_slides_tenant_idx
    ON public.website_hero_slides (tenant_id, sort_order) WHERE is_active;

ALTER TABLE public.website_hero_slides ENABLE ROW LEVEL SECURITY;

-- ── Admin: list / get ───────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.fn_get_website_hero_slides(
    p_id bigint DEFAULT NULL::bigint
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_ctx    t_request_context;
    v_result jsonb;
    v_total  integer;
BEGIN
    BEGIN
        v_ctx := fn_get_request_context('fn_get_website_hero_slides');

        SELECT COALESCE(jsonb_agg(to_jsonb(h) ORDER BY h.sort_order, h.id), '[]'::jsonb), count(*)
        INTO   v_result, v_total
        FROM (
            SELECT s.id, s.image_url, s.image_alt, s.eyebrow, s.title, s.subtitle,
                   s.primary_label, s.primary_url, s.secondary_label, s.secondary_url,
                   s.sort_order, s.published, s.is_active, s.created_at, s.updated_at
            FROM   public.website_hero_slides s
            WHERE  s.tenant_id = v_ctx.tenant_id
              AND  s.is_active
              AND (p_id IS NULL OR s.id = p_id)
        ) h;

        RETURN fn_response_success(
            p_data          := v_result,
            p_message       := 'Hero slides retrieved successfully',
            p_total_records := v_total,
            p_page_size     := v_total,
            p_page_index    := 1
        );
    EXCEPTION WHEN OTHERS THEN
        RETURN fn_response_error('fn_get_website_hero_slides', SQLERRM, '[]'::jsonb,
                                 v_ctx.tenant_id, v_ctx.user_id);
    END;
END;
$function$;

-- ── Admin: save ─────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.fn_save_website_hero_slide(
    p_id              bigint  DEFAULT NULL::bigint,
    p_image_url       text    DEFAULT NULL::text,
    p_image_alt       text    DEFAULT NULL::text,
    p_eyebrow         text    DEFAULT NULL::text,
    p_title           text    DEFAULT NULL::text,
    p_subtitle        text    DEFAULT NULL::text,
    p_primary_label   text    DEFAULT NULL::text,
    p_primary_url     text    DEFAULT NULL::text,
    p_secondary_label text    DEFAULT NULL::text,
    p_secondary_url   text    DEFAULT NULL::text,
    p_sort_order      integer DEFAULT 0,
    p_published       boolean DEFAULT true
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_ctx    t_request_context;
    v_id     bigint;
    v_row    jsonb;
    v_image  text := NULLIF(trim(COALESCE(p_image_url, '')), '');
    v_p_lbl  text := NULLIF(trim(COALESCE(p_primary_label, '')), '');
    v_p_url  text := NULLIF(trim(COALESCE(p_primary_url, '')), '');
    v_s_lbl  text := NULLIF(trim(COALESCE(p_secondary_label, '')), '');
    v_s_url  text := NULLIF(trim(COALESCE(p_secondary_url, '')), '');
BEGIN
    BEGIN
        v_ctx := fn_get_request_context('fn_save_website_hero_slide');

        IF v_image IS NULL THEN
            RAISE EXCEPTION 'Image is required';
        END IF;
        IF v_image !~* '^(https?://|/)' THEN
            RAISE EXCEPTION 'Image must be an http(s) URL or a site path starting with /';
        END IF;
        IF (v_p_lbl IS NULL) <> (v_p_url IS NULL) THEN
            RAISE EXCEPTION 'Button 1 needs both a label and a link';
        END IF;
        IF (v_s_lbl IS NULL) <> (v_s_url IS NULL) THEN
            RAISE EXCEPTION 'Button 2 needs both a label and a link';
        END IF;
        IF (v_p_url IS NOT NULL AND v_p_url !~* '^(https?://|/)')
           OR (v_s_url IS NOT NULL AND v_s_url !~* '^(https?://|/)') THEN
            RAISE EXCEPTION 'Button links must be an http(s) URL or a site path starting with /';
        END IF;

        IF p_id IS NULL OR p_id = 0 THEN
            INSERT INTO public.website_hero_slides (
                tenant_id, image_url, image_alt, eyebrow, title, subtitle,
                primary_label, primary_url, secondary_label, secondary_url,
                sort_order, published
            ) VALUES (
                v_ctx.tenant_id, v_image, NULLIF(trim(COALESCE(p_image_alt, '')), ''),
                NULLIF(trim(COALESCE(p_eyebrow, '')), ''),
                NULLIF(trim(COALESCE(p_title, '')), ''),
                NULLIF(trim(COALESCE(p_subtitle, '')), ''),
                v_p_lbl, v_p_url, v_s_lbl, v_s_url,
                COALESCE(p_sort_order, 0), COALESCE(p_published, true)
            )
            RETURNING id INTO v_id;
        ELSE
            UPDATE public.website_hero_slides s
            SET image_url       = v_image,
                image_alt       = NULLIF(trim(COALESCE(p_image_alt, '')), ''),
                eyebrow         = NULLIF(trim(COALESCE(p_eyebrow, '')), ''),
                title           = NULLIF(trim(COALESCE(p_title, '')), ''),
                subtitle        = NULLIF(trim(COALESCE(p_subtitle, '')), ''),
                primary_label   = v_p_lbl,
                primary_url     = v_p_url,
                secondary_label = v_s_lbl,
                secondary_url   = v_s_url,
                sort_order      = COALESCE(p_sort_order, 0),
                published       = COALESCE(p_published, true),
                updated_at      = now()
            WHERE s.id = p_id
              AND s.tenant_id = v_ctx.tenant_id
              AND s.is_active;

            IF NOT FOUND THEN
                RAISE EXCEPTION 'Hero slide with ID % not found or access denied', p_id;
            END IF;
            v_id := p_id;
        END IF;

        SELECT to_jsonb(t) INTO v_row
        FROM (
            SELECT s.id, s.image_url, s.image_alt, s.eyebrow, s.title, s.subtitle,
                   s.primary_label, s.primary_url, s.secondary_label, s.secondary_url,
                   s.sort_order, s.published, s.is_active, s.created_at, s.updated_at
            FROM public.website_hero_slides s WHERE s.id = v_id
        ) t;

        RETURN fn_response_success(
            p_data          := v_row,
            p_message       := CASE WHEN p_id IS NULL OR p_id = 0
                                    THEN 'Hero slide saved successfully'
                                    ELSE 'Hero slide updated successfully' END,
            p_total_records := 1,
            p_page_size     := 1,
            p_page_index    := 1
        );
    EXCEPTION WHEN OTHERS THEN
        RETURN fn_response_error('fn_save_website_hero_slide', SQLERRM, '[]'::jsonb,
                                 v_ctx.tenant_id, v_ctx.user_id);
    END;
END;
$function$;

-- ── Admin: delete (soft) ────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.fn_delete_website_hero_slide(
    p_id bigint DEFAULT NULL::bigint
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_ctx t_request_context;
BEGIN
    BEGIN
        v_ctx := fn_get_request_context('fn_delete_website_hero_slide');

        UPDATE public.website_hero_slides s
        SET is_active = false, updated_at = now()
        WHERE s.id = p_id AND s.tenant_id = v_ctx.tenant_id AND s.is_active;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Hero slide with ID % not found or access denied', p_id;
        END IF;

        RETURN fn_response_success(
            p_data          := '{}'::jsonb,
            p_message       := 'Hero slide deleted successfully',
            p_total_records := 1,
            p_page_size     := 1,
            p_page_index    := 1
        );
    EXCEPTION WHEN OTHERS THEN
        RETURN fn_response_error('fn_delete_website_hero_slide', SQLERRM, '[]'::jsonb,
                                 v_ctx.tenant_id, v_ctx.user_id);
    END;
END;
$function$;

-- ── Public read ─────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.fn_list_public_website_hero_slides()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_ctx    t_request_context;
    v_result jsonb;
    v_total  integer;
BEGIN
    BEGIN
        BEGIN
            v_ctx := fn_get_request_context('published.fn_list_public_website_hero_slides');
        EXCEPTION WHEN OTHERS THEN
            IF SQLERRM LIKE 'No valid authentication found%' THEN
                v_ctx.tenant_id := 1;
            ELSE
                RAISE;
            END IF;
        END;

        SELECT COALESCE(jsonb_agg(to_jsonb(h) ORDER BY h.sort_order, h.id), '[]'::jsonb), count(*)
        INTO   v_result, v_total
        FROM (
            SELECT s.id, s.image_url, s.image_alt, s.eyebrow, s.title, s.subtitle,
                   s.primary_label, s.primary_url, s.secondary_label, s.secondary_url,
                   s.sort_order
            FROM   public.website_hero_slides s
            WHERE  s.tenant_id = v_ctx.tenant_id
              AND  s.is_active AND s.published
        ) h;

        RETURN fn_response_success(
            p_data          := v_result,
            p_message       := 'Hero slides retrieved successfully',
            p_total_records := v_total,
            p_page_size     := v_total,
            p_page_index    := 1
        );
    EXCEPTION WHEN OTHERS THEN
        RETURN fn_response_error('fn_list_public_website_hero_slides', SQLERRM, '[]'::jsonb,
                                 v_ctx.tenant_id, v_ctx.user_id);
    END;
END;
$function$;

-- ── Grants ──────────────────────────────────────────────────────────────

REVOKE ALL ON FUNCTION public.fn_get_website_hero_slides(bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_get_website_hero_slides(bigint) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.fn_save_website_hero_slide(bigint, text, text, text, text, text, text, text, text, text, integer, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_save_website_hero_slide(bigint, text, text, text, text, text, text, text, text, text, integer, boolean) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.fn_delete_website_hero_slide(bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_delete_website_hero_slide(bigint) TO authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.fn_list_public_website_hero_slides() TO anon, authenticated, service_role;

-- ── Seed: the current hero, plus the new banner photo ───────────────────

INSERT INTO public.website_hero_slides
    (tenant_id, image_url, image_alt, eyebrow, title, subtitle,
     primary_label, primary_url, secondary_label, secondary_url, sort_order)
SELECT 1, v.image_url, 'IFFCO Kisan SEZ', 'A Industrial Park With Notified Multi Product SEZ and Domestic Tariff area',
       'Your Gateway to Industrial Excellence',
       'A Strategic Industrial Destination Backed by IFFCO''s Cooperative Legacy',
       'Business Opportunities', '/business-opportunities/', 'About IKSEZ', '/about-us/', v.sort_order
FROM (VALUES ('/images/hero-building.jpg', 1), ('/images/hero-banner-1.jpeg', 2)) AS v(image_url, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.website_hero_slides WHERE tenant_id = 1);
