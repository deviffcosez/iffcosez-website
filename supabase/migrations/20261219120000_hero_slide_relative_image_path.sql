/*
============================================================================================
Description : Home banner images are now stored as a path inside the website-media bucket
              (e.g. hero-slides/<uuid>.jpeg) instead of a full Supabase URL. The app turns the
              path into a URL when it renders. Full URLs and site paths (/images/x.jpg) are
              still accepted.

              - fn_save_website_hero_slide: image check relaxed to "no spaces"
              - existing slides: full website-media URLs are shortened to the bucket path
              - the seeded slide that pointed at /images/hero-banner-1.jpeg is removed (that
                file is deleted from the repo; the photo now lives in Storage)
============================================================================================
*/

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
        IF v_image ~ '\s' THEN
            RAISE EXCEPTION 'Image path must not contain spaces';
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

UPDATE public.website_hero_slides
SET image_url = regexp_replace(image_url, '^https?://[^/]+/storage/v1/object/public/website-media/', ''),
    updated_at = now()
WHERE image_url ~ '^https?://[^/]+/storage/v1/object/public/website-media/';

UPDATE public.website_hero_slides
SET is_active = false, updated_at = now()
WHERE image_url = '/images/hero-banner-1.jpeg' AND is_active;
