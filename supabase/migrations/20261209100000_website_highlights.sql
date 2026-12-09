/*
============================================================================================
Description   : Home page "Highlights" — admin-managed blocks, each with a title, a
                subtitle and either an image or a YouTube video.

                Table  website_highlights (one row per block, tenant scoped, soft delete)
                  media_type 'image'   -> image_url (absolute URL or a site path like /images/x.jpg)
                  media_type 'youtube' -> youtube_id (11-char video id)

                Functions
                  fn_get_website_highlights(p_id)          admin list, includes drafts
                  fn_save_website_highlight(...)           admin insert / update
                  fn_delete_website_highlight(p_id)        admin soft delete
                  fn_list_public_website_highlights()      public, published only, ordered

                Lower sort_order shows first. Seeds the two blocks that were hard-coded on
                the home page (Chairman with PM, Chief Minister video) for tenant 1.
============================================================================================
*/

CREATE TABLE IF NOT EXISTS public.website_highlights (
    id          bigserial PRIMARY KEY,
    tenant_id   bigint      NOT NULL,
    title       text        NOT NULL,
    subtitle    text,
    media_type  text        NOT NULL DEFAULT 'image' CHECK (media_type IN ('image', 'youtube')),
    image_url   text,
    image_alt   text,
    youtube_id  text,
    sort_order  integer     NOT NULL DEFAULT 0,
    published   boolean     NOT NULL DEFAULT true,
    is_active   boolean     NOT NULL DEFAULT true,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz
);

CREATE INDEX IF NOT EXISTS website_highlights_tenant_idx
    ON public.website_highlights (tenant_id, sort_order) WHERE is_active;

-- All access goes through the SECURITY DEFINER functions below.
ALTER TABLE public.website_highlights ENABLE ROW LEVEL SECURITY;

-- ── Admin: list / get ───────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.fn_get_website_highlights(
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
        v_ctx := fn_get_request_context('fn_get_website_highlights');

        SELECT COALESCE(jsonb_agg(to_jsonb(h) ORDER BY h.sort_order, h.id), '[]'::jsonb), count(*)
        INTO   v_result, v_total
        FROM (
            SELECT hl.id, hl.title, hl.subtitle, hl.media_type, hl.image_url, hl.image_alt,
                   hl.youtube_id, hl.sort_order, hl.published, hl.is_active,
                   hl.created_at, hl.updated_at
            FROM   public.website_highlights hl
            WHERE  hl.tenant_id = v_ctx.tenant_id
              AND  hl.is_active
              AND (p_id IS NULL OR hl.id = p_id)
        ) h;

        RETURN fn_response_success(
            p_data          := v_result,
            p_message       := 'Highlights retrieved successfully',
            p_total_records := v_total,
            p_page_size     := v_total,
            p_page_index    := 1
        );
    EXCEPTION WHEN OTHERS THEN
        RETURN fn_response_error('fn_get_website_highlights', SQLERRM, '[]'::jsonb,
                                 v_ctx.tenant_id, v_ctx.user_id);
    END;
END;
$function$;

-- ── Admin: save ─────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.fn_save_website_highlight(
    p_id         bigint  DEFAULT NULL::bigint,
    p_title      text    DEFAULT NULL::text,
    p_subtitle   text    DEFAULT NULL::text,
    p_media_type text    DEFAULT 'image'::text,
    p_image_url  text    DEFAULT NULL::text,
    p_image_alt  text    DEFAULT NULL::text,
    p_youtube_id text    DEFAULT NULL::text,
    p_sort_order integer DEFAULT 0,
    p_published  boolean DEFAULT true
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_ctx   t_request_context;
    v_id    bigint;
    v_row   jsonb;
    v_title text := NULLIF(trim(COALESCE(p_title, '')), '');
    v_image text := NULLIF(trim(COALESCE(p_image_url, '')), '');
    v_yt    text := NULLIF(trim(COALESCE(p_youtube_id, '')), '');
BEGIN
    BEGIN
        v_ctx := fn_get_request_context('fn_save_website_highlight');

        IF v_title IS NULL THEN
            RAISE EXCEPTION 'Title is required';
        END IF;
        IF p_media_type NOT IN ('image', 'youtube') THEN
            RAISE EXCEPTION 'Media type must be image or youtube';
        END IF;
        IF p_media_type = 'image' THEN
            IF v_image IS NULL THEN
                RAISE EXCEPTION 'Image is required';
            END IF;
            IF v_image !~* '^(https?://|/)' THEN
                RAISE EXCEPTION 'Image must be an http(s) URL or a site path starting with /';
            END IF;
            v_yt := NULL;
        ELSE
            IF v_yt IS NULL OR v_yt !~ '^[A-Za-z0-9_-]{11}$' THEN
                RAISE EXCEPTION 'A valid YouTube video link or 11-character video ID is required';
            END IF;
            v_image := NULL;
        END IF;

        IF p_id IS NULL OR p_id = 0 THEN
            INSERT INTO public.website_highlights (
                tenant_id, title, subtitle, media_type, image_url, image_alt,
                youtube_id, sort_order, published
            ) VALUES (
                v_ctx.tenant_id, v_title, NULLIF(trim(COALESCE(p_subtitle, '')), ''),
                p_media_type, v_image, NULLIF(trim(COALESCE(p_image_alt, '')), ''),
                v_yt, COALESCE(p_sort_order, 0), COALESCE(p_published, true)
            )
            RETURNING id INTO v_id;
        ELSE
            UPDATE public.website_highlights hl
            SET title      = v_title,
                subtitle   = NULLIF(trim(COALESCE(p_subtitle, '')), ''),
                media_type = p_media_type,
                image_url  = v_image,
                image_alt  = NULLIF(trim(COALESCE(p_image_alt, '')), ''),
                youtube_id = v_yt,
                sort_order = COALESCE(p_sort_order, 0),
                published  = COALESCE(p_published, true),
                updated_at = now()
            WHERE hl.id = p_id
              AND hl.tenant_id = v_ctx.tenant_id
              AND hl.is_active;

            IF NOT FOUND THEN
                RAISE EXCEPTION 'Highlight with ID % not found or access denied', p_id;
            END IF;
            v_id := p_id;
        END IF;

        SELECT to_jsonb(t) INTO v_row
        FROM (
            SELECT hl.id, hl.title, hl.subtitle, hl.media_type, hl.image_url, hl.image_alt,
                   hl.youtube_id, hl.sort_order, hl.published, hl.is_active,
                   hl.created_at, hl.updated_at
            FROM public.website_highlights hl WHERE hl.id = v_id
        ) t;

        -- Single object (not an array) so the admin action can read data.id directly.
        RETURN fn_response_success(
            p_data          := v_row,
            p_message       := CASE WHEN p_id IS NULL OR p_id = 0
                                    THEN 'Highlight saved successfully'
                                    ELSE 'Highlight updated successfully' END,
            p_total_records := 1,
            p_page_size     := 1,
            p_page_index    := 1
        );
    EXCEPTION WHEN OTHERS THEN
        RETURN fn_response_error('fn_save_website_highlight', SQLERRM, '[]'::jsonb,
                                 v_ctx.tenant_id, v_ctx.user_id);
    END;
END;
$function$;

-- ── Admin: delete (soft) ────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.fn_delete_website_highlight(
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
        v_ctx := fn_get_request_context('fn_delete_website_highlight');

        UPDATE public.website_highlights hl
        SET is_active = false, updated_at = now()
        WHERE hl.id = p_id AND hl.tenant_id = v_ctx.tenant_id AND hl.is_active;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Highlight with ID % not found or access denied', p_id;
        END IF;

        RETURN fn_response_success(
            p_data          := '{}'::jsonb,
            p_message       := 'Highlight deleted successfully',
            p_total_records := 1,
            p_page_size     := 1,
            p_page_index    := 1
        );
    EXCEPTION WHEN OTHERS THEN
        RETURN fn_response_error('fn_delete_website_highlight', SQLERRM, '[]'::jsonb,
                                 v_ctx.tenant_id, v_ctx.user_id);
    END;
END;
$function$;

-- ── Public read ─────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.fn_list_public_website_highlights()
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
            v_ctx := fn_get_request_context('published.fn_list_public_website_highlights');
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
            SELECT hl.id, hl.title, hl.subtitle, hl.media_type, hl.image_url, hl.image_alt,
                   hl.youtube_id, hl.sort_order
            FROM   public.website_highlights hl
            WHERE  hl.tenant_id = v_ctx.tenant_id
              AND  hl.is_active AND hl.published
        ) h;

        RETURN fn_response_success(
            p_data          := v_result,
            p_message       := 'Highlights retrieved successfully',
            p_total_records := v_total,
            p_page_size     := v_total,
            p_page_index    := 1
        );
    EXCEPTION WHEN OTHERS THEN
        RETURN fn_response_error('fn_list_public_website_highlights', SQLERRM, '[]'::jsonb,
                                 v_ctx.tenant_id, v_ctx.user_id);
    END;
END;
$function$;

-- ── Grants ──────────────────────────────────────────────────────────────

REVOKE ALL ON FUNCTION public.fn_get_website_highlights(bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_get_website_highlights(bigint) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.fn_save_website_highlight(bigint, text, text, text, text, text, text, integer, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_save_website_highlight(bigint, text, text, text, text, text, text, integer, boolean) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.fn_delete_website_highlight(bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_delete_website_highlight(bigint) TO authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.fn_list_public_website_highlights() TO anon, authenticated, service_role;

-- ── Seed: the two blocks previously hard-coded on the home page ─────────

INSERT INTO public.website_highlights
    (tenant_id, title, subtitle, media_type, image_url, image_alt, youtube_id, sort_order)
SELECT 1,
       'Chairman, IFFCO Meets Hon''ble Prime Minister Shri Narendra Modi',
       'The Chairman of IFFCO met Hon''ble Prime Minister Shri Narendra Modi in New Delhi.',
       'image', '/images/chairman-with-pm-modi.jpeg',
       'IFFCO Chairman in meeting with Hon''ble Prime Minister Shri Narendra Modi', NULL, 1
WHERE NOT EXISTS (SELECT 1 FROM public.website_highlights WHERE tenant_id = 1);

INSERT INTO public.website_highlights
    (tenant_id, title, subtitle, media_type, image_url, image_alt, youtube_id, sort_order)
SELECT 1,
       'Hon''ble Chief Minister of Andhra Pradesh Visits IKSEZ Stall',
       'Hon''ble Chief Minister of Andhra Pradesh Sri Nara Chandra Babu Naidu Garu visited the IKSEZ Stall at the AP REIMAGING Public Finance Summit 2026 at Vijayawada on 02.12.2026 and 03.12.2026.',
       'youtube', NULL, NULL, 'djiJHxGUb6Q', 2
WHERE (SELECT count(*) FROM public.website_highlights WHERE tenant_id = 1) = 1;
