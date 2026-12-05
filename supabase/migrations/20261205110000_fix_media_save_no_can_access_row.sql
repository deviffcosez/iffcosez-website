/*
  fn_save_website_media: drop the fn_can_access_row call. iffcosez_db has no such
  function (see 20261124130000), so editing a media row — e.g. changing its
  order in Admin > Media — failed with "function fn_can_access_row(website_media,
  t_request_context) does not exist". Tenant is already checked on the row.
*/

CREATE OR REPLACE FUNCTION public.fn_save_website_media(
    p_id           bigint  DEFAULT NULL::bigint,
    p_file_name    text    DEFAULT NULL::text,
    p_storage_path text    DEFAULT NULL::text,
    p_url          text    DEFAULT NULL::text,
    p_mime_type    text    DEFAULT NULL::text,
    p_size_bytes   bigint  DEFAULT NULL::bigint,
    p_alt_text     text    DEFAULT NULL::text,
    p_is_public    boolean DEFAULT true,
    p_tags         text[]  DEFAULT NULL::text[],
    p_data         jsonb   DEFAULT '{}'::jsonb,
    p_link_url     text    DEFAULT NULL::text,
    p_sort_order   integer DEFAULT NULL::integer
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_ctx      t_request_context;
    v_id       bigint;
    v_row      jsonb;
    v_link_url text := NULLIF(trim(COALESCE(p_link_url, '')), '');
    v_order    integer := p_sort_order;
BEGIN
    BEGIN
        v_ctx := fn_get_request_context('fn_save_website_media');

        IF p_file_name IS NULL OR length(trim(p_file_name)) = 0 THEN
            RAISE EXCEPTION 'file_name is required';
        END IF;
        IF p_storage_path IS NULL OR length(trim(p_storage_path)) = 0 THEN
            RAISE EXCEPTION 'storage_path is required';
        END IF;
        IF p_url IS NULL OR length(trim(p_url)) = 0 THEN
            RAISE EXCEPTION 'url is required';
        END IF;
        IF v_link_url IS NOT NULL AND v_link_url !~* '^https?://' THEN
            RAISE EXCEPTION 'Website link must start with http:// or https://';
        END IF;

        IF p_id IS NULL OR p_id = 0 THEN

            -- No order given: go one above the current highest in the same
            -- media type (gallery / company-logo / ...), so new uploads list first.
            IF v_order IS NULL THEN
                SELECT COALESCE(max(wm.sort_order), 0) + 1
                INTO   v_order
                FROM   public.website_media wm
                WHERE  wm.tenant_id = v_ctx.tenant_id
                  AND  COALESCE(wm.is_active, true) = true
                  AND (p_tags IS NULL OR wm.tags && p_tags);
            END IF;

            INSERT INTO public.website_media (
                tenant_id, file_name, storage_path, url, mime_type, size_bytes,
                alt_text, is_public, tags, data, link_url, sort_order,
                is_active, created_by, created_at
            ) VALUES (
                v_ctx.tenant_id,
                trim(p_file_name),
                trim(p_storage_path),
                trim(p_url),
                NULLIF(trim(COALESCE(p_mime_type, '')), ''),
                p_size_bytes,
                NULLIF(trim(COALESCE(p_alt_text, '')), ''),
                COALESCE(p_is_public, true),
                p_tags,
                COALESCE(p_data, '{}'::jsonb),
                v_link_url,
                v_order,
                true,
                v_ctx.user_id,
                now()
            )
            RETURNING id INTO v_id;

        ELSE

            UPDATE public.website_media wm
            SET
                file_name   = trim(p_file_name),
                alt_text    = NULLIF(trim(COALESCE(p_alt_text, '')), ''),
                is_public   = COALESCE(p_is_public, wm.is_public),
                tags        = p_tags,
                data        = COALESCE(p_data, wm.data),
                link_url    = v_link_url,
                sort_order  = p_sort_order,
                updated_at  = now(),
                updated_by  = v_ctx.user_id
            WHERE wm.id        = p_id
              AND wm.tenant_id IS NOT DISTINCT FROM v_ctx.tenant_id;

            IF NOT FOUND THEN
                RAISE EXCEPTION 'Media with ID % not found or access denied', p_id;
            END IF;

            v_id := p_id;

        END IF;

        SELECT to_jsonb(t) INTO v_row
        FROM (
            SELECT
                wm.id, wm.tenant_id, wm.file_name, wm.storage_path, wm.url, wm.mime_type,
                wm.size_bytes, wm.alt_text, wm.is_public, wm.tags,
                wm.link_url, wm.sort_order,
                COALESCE(wm.data, '{}'::jsonb) AS data,
                wm.is_active, wm.created_at, wm.updated_at
            FROM public.website_media wm
            WHERE wm.id = v_id
        ) t;

        RETURN fn_response_success(
            p_data          := jsonb_build_array(v_row),
            p_message       := CASE
                                   WHEN p_id IS NULL OR p_id = 0
                                   THEN 'Media saved successfully'
                                   ELSE 'Media updated successfully'
                               END,
            p_total_records := 1,
            p_page_size     := 1,
            p_page_index    := 1
        );

    EXCEPTION WHEN OTHERS THEN
        RETURN fn_response_error(
            'fn_save_website_media',
            SQLERRM,
            '[]'::jsonb,
            v_ctx.tenant_id,
            v_ctx.user_id
        );
    END;
END;
$function$;
