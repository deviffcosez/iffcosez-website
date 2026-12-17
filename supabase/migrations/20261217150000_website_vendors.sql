/*
  Vendor registration: categories (from "Vendor Categories.xlsx"), the vendors
  who register on /vendor-registration/, and the "New vendor" email template.

  The vendor master fields are kept in `data` (keys as in lib/vendorFields.ts).
  They include PAN and bank details, so RLS is on with no policies: the only
  public functions list the categories and insert a registration; reading a
  vendor needs an admin.
*/

CREATE TABLE IF NOT EXISTS public.website_vendor_categories (
    id         bigserial PRIMARY KEY,
    tenant_id  bigint  NOT NULL,
    code       text    NOT NULL,
    name       text    NOT NULL,
    sort_order integer NOT NULL DEFAULT 0,
    is_active  boolean NOT NULL DEFAULT true,
    UNIQUE (tenant_id, code)
);

CREATE TABLE IF NOT EXISTS public.website_vendors (
    id          bigserial PRIMARY KEY,
    tenant_id   bigint      NOT NULL,
    category_id bigint      NOT NULL REFERENCES public.website_vendor_categories(id),
    data        jsonb       NOT NULL DEFAULT '{}'::jsonb,
    is_active   boolean     NOT NULL DEFAULT true,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz
);

CREATE INDEX IF NOT EXISTS website_vendors_tenant_idx ON public.website_vendors (tenant_id, created_at DESC);

ALTER TABLE public.website_vendor_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_vendors           ENABLE ROW LEVEL SECURITY;

INSERT INTO public.website_vendor_categories (tenant_id, code, name, sort_order)
VALUES
    (1, 'IKSEZ-CIV-001', 'Civil works up to ₹5 lakh', 1),
    (1, 'IKSEZ-CIV-002', 'Civil works above ₹5 lakh and up to ₹50 lakh', 2),
    (1, 'IKSEZ-CIV-003', 'Civil works above ₹50 lakh and up to ₹200 lakh', 3),
    (1, 'IKSEZ-CIV-004', 'Civil works above ₹200 lakh', 4),
    (1, 'IKSEZ-ELE-001', 'Electrical works up to ₹5 lakh', 5),
    (1, 'IKSEZ-ELE-002', 'Electrical works above ₹5 lakh and up to ₹50 lakh', 6),
    (1, 'IKSEZ-ELE-003', 'Electrical works above ₹50 lakh and up to ₹200 lakh', 7),
    (1, 'IKSEZ-ELE-004', 'Electrical works above ₹200 lakh', 8),
    (1, 'IKSEZ-ELE-007', 'Electrical works - DG sets', 9),
    (1, 'IKSEZ-ELE-008', 'Electrical works - Solar PV systems, inverters and renewable power equipment', 10),
    (1, 'IKSEZ-ELE-009', 'Electrical works - UPS, batteries, chargers and power backup systems', 11),
    (1, 'IKSEZ-MEC-001', 'Mechanical works up to Rs. 5 lakh', 12),
    (1, 'IKSEZ-MEC-002', 'Mechanical work from Rs. 5 to 50 lakhs', 13),
    (1, 'IKSEZ-MEC-003', 'Mechanical works from Rs. 50 lakh up to Rs. 200 lakh', 14),
    (1, 'IKSEZ-MEC-004', 'Mechanical works above Rs. 200 lakh', 15),
    (1, 'IKSEZ-MEC-005', 'Mechanical works - Pumps, pump sets, motors and accessories', 16),
    (1, 'IKSEZ-MEC-006', 'Mechanical works - Maintenance, repair and overhauling', 17),
    (1, 'IKSEZ-MEC-007', 'Mechanical works - STP - Supply, Installation & Maintenance', 18),
    (1, 'IKSEZ-MEC-009', 'Mechanical works - Water supply pipelines, distribution networks, Mechanical works - Pipeline testing, leak detection and maintenance and fittings', 19),
    (1, 'IKSEZ-MEC-010', 'Mechanical works - Water storage tanks, sumps and overhead tanks', 20),
    (1, 'IKSEZ-MEC-013', 'Mechanical works - Borewell drilling', 21),
    (1, 'IKSEZ-MEC-014', 'Mechanical works - Flow Meters', 22),
    (1, 'IKSEZ-MEC-015', 'Mechanical works – HVAC supply and installation & Maintenance', 23),
    (1, 'IKSEZ-MEC-016', 'Mechanical works – Weigh Bridge supply and installation & Maintenance', 24),
    (1, 'IKSEZ-ITS-001', 'IT - Desktop computers, laptops, Printers, scanners, photocopiers and peripherals workstations and servers', 25),
    (1, 'IKSEZ-ITS-002', 'IT – OFC, LAN, WAN, Wi-Fi, routers, switches and structured cabling', 26),
    (1, 'IKSEZ-ITS-005', 'IT AMC, hardware repair and technical support', 27),
    (1, 'IKSEZ-ITS-007', 'IT – Other Information Technology, Software & Networking', 28),
    (1, 'IKSEZ-TST-001', 'Survey - Topographical, DGPS and total-station land surveys', 29),
    (1, 'IKSEZ-TST-002', 'Survey - Geotechnical investigation, soil testing and bore logs', 30),
    (1, 'IKSEZ-TST-003', 'Survey - Environmental sampling and laboratory analysis', 31),
    (1, 'IKSEZ-CON-001', 'Consultancy - Detailed engineering and architectural consultancy', 32),
    (1, 'IKSEZ-CON-002', 'Consultancy – Other Consultancy & Professional Services', 33)
ON CONFLICT (tenant_id, code) DO UPDATE SET name = EXCLUDED.name, sort_order = EXCLUDED.sort_order;

-- Raises when the registration is not acceptable. Used by both save paths.
CREATE OR REPLACE FUNCTION public.fn_check_website_vendor(p_tenant_id bigint, p_category_id bigint, p_data jsonb)
 RETURNS void LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
BEGIN
    IF p_data IS NULL OR jsonb_typeof(p_data) <> 'object' OR length(p_data::text) > 12000 THEN
        RAISE EXCEPTION 'data must be a JSON object of at most 12000 characters';
    END IF;
    IF trim(COALESCE(p_data->>'vendor_name', '')) = '' OR trim(COALESCE(p_data->>'first_name', '')) = ''
       OR trim(COALESCE(p_data->>'email', '')) = '' OR trim(COALESCE(p_data->>'mobile_phone', '')) = '' THEN
        RAISE EXCEPTION 'Vendor name, first name, email and mobile phone are required';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.website_vendor_categories
                   WHERE id = p_category_id AND tenant_id = p_tenant_id AND is_active) THEN
        RAISE EXCEPTION 'Choose a vendor category';
    END IF;
END;
$function$;

-- ── Public ──────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.fn_get_website_vendor_categories()
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
    v_ctx  t_request_context;
    v_data jsonb;
BEGIN
    BEGIN
        v_ctx := fn_get_request_context('published.fn_get_website_vendor_categories');
        SELECT COALESCE(jsonb_agg(jsonb_build_object('id', c.id, 'code', c.code, 'name', c.name)
                                  ORDER BY c.sort_order, c.id), '[]'::jsonb) INTO v_data
        FROM public.website_vendor_categories c WHERE c.tenant_id = v_ctx.tenant_id AND c.is_active;
        RETURN fn_response_success(p_data := v_data, p_message := 'Vendor categories retrieved',
                                   p_total_records := jsonb_array_length(v_data), p_page_size := 1000, p_page_index := 1);
    EXCEPTION WHEN OTHERS THEN
        RETURN fn_response_error('fn_get_website_vendor_categories', SQLERRM, '[]'::jsonb, v_ctx.tenant_id, v_ctx.user_id);
    END;
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_create_website_vendor(p_category_id bigint, p_data jsonb)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
    v_ctx t_request_context;
    v_id  bigint;
    v_category text;
BEGIN
    BEGIN
        v_ctx := fn_get_request_context('published.fn_create_website_vendor');
        PERFORM fn_check_website_vendor(v_ctx.tenant_id, p_category_id, p_data);
        INSERT INTO public.website_vendors (tenant_id, category_id, data)
        VALUES (v_ctx.tenant_id, p_category_id, p_data) RETURNING id INTO v_id;
        SELECT name INTO v_category FROM public.website_vendor_categories WHERE id = p_category_id;
        RETURN fn_response_success(
            p_data := jsonb_build_array(jsonb_build_object('id', v_id, 'tenant_id', v_ctx.tenant_id, 'category', v_category)),
            p_message := 'Registration received', p_total_records := 1, p_page_size := 1, p_page_index := 1);
    EXCEPTION WHEN OTHERS THEN
        RETURN fn_response_error('fn_create_website_vendor', SQLERRM, '[]'::jsonb, v_ctx.tenant_id, v_ctx.user_id);
    END;
END;
$function$;

-- ── Admin ───────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.fn_get_website_vendors(p_id bigint DEFAULT NULL)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
    v_ctx  t_request_context;
    v_data jsonb;
BEGIN
    BEGIN
        v_ctx := fn_get_request_context('fn_get_website_vendors');
        IF NOT COALESCE(fn_is_admin(), false) THEN RAISE EXCEPTION 'Admin access required'; END IF;
        SELECT COALESCE(jsonb_agg(jsonb_build_object(
                   'id', v.id, 'category_id', v.category_id, 'category', c.name, 'category_code', c.code,
                   'data', v.data, 'created_at', v.created_at, 'updated_at', v.updated_at)
                   ORDER BY v.created_at DESC, v.id DESC), '[]'::jsonb) INTO v_data
        FROM public.website_vendors v
        JOIN public.website_vendor_categories c ON c.id = v.category_id
        WHERE v.tenant_id = v_ctx.tenant_id AND v.is_active AND (p_id IS NULL OR v.id = p_id);
        RETURN fn_response_success(p_data := v_data, p_message := 'Vendors retrieved',
                                   p_total_records := jsonb_array_length(v_data), p_page_size := 1000, p_page_index := 1);
    EXCEPTION WHEN OTHERS THEN
        RETURN fn_response_error('fn_get_website_vendors', SQLERRM, '[]'::jsonb, v_ctx.tenant_id, v_ctx.user_id);
    END;
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_save_website_vendor(p_id bigint, p_category_id bigint, p_data jsonb)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
    v_ctx t_request_context;
BEGIN
    BEGIN
        v_ctx := fn_get_request_context('fn_save_website_vendor');
        IF NOT COALESCE(fn_is_admin(), false) THEN RAISE EXCEPTION 'Admin access required'; END IF;
        PERFORM fn_check_website_vendor(v_ctx.tenant_id, p_category_id, p_data);
        UPDATE public.website_vendors SET category_id = p_category_id, data = p_data, updated_at = now()
        WHERE id = p_id AND tenant_id = v_ctx.tenant_id AND is_active;
        IF NOT FOUND THEN RAISE EXCEPTION 'Vendor not found'; END IF;
        RETURN fn_response_success(p_data := jsonb_build_object('id', p_id), p_message := 'Vendor saved',
                                   p_total_records := 1, p_page_size := 1, p_page_index := 1);
    EXCEPTION WHEN OTHERS THEN
        RETURN fn_response_error('fn_save_website_vendor', SQLERRM, '{}'::jsonb, v_ctx.tenant_id, v_ctx.user_id);
    END;
END;
$function$;

-- Soft delete, so junk from the public form can be removed from the list.
CREATE OR REPLACE FUNCTION public.fn_delete_website_vendor(p_id bigint)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
    v_ctx t_request_context;
BEGIN
    BEGIN
        v_ctx := fn_get_request_context('fn_delete_website_vendor');
        IF NOT COALESCE(fn_is_admin(), false) THEN RAISE EXCEPTION 'Admin access required'; END IF;
        UPDATE public.website_vendors SET is_active = false, updated_at = now()
        WHERE id = p_id AND tenant_id = v_ctx.tenant_id AND is_active;
        IF NOT FOUND THEN RAISE EXCEPTION 'Vendor not found'; END IF;
        RETURN fn_response_success(p_data := '{}'::jsonb, p_message := 'Vendor deleted',
                                   p_total_records := 1, p_page_size := 1, p_page_index := 1);
    EXCEPTION WHEN OTHERS THEN
        RETURN fn_response_error('fn_delete_website_vendor', SQLERRM, '{}'::jsonb, v_ctx.tenant_id, v_ctx.user_id);
    END;
END;
$function$;

REVOKE ALL ON FUNCTION public.fn_check_website_vendor(bigint, bigint, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_get_website_vendor_categories() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_get_website_vendor_categories() TO anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.fn_create_website_vendor(bigint, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_create_website_vendor(bigint, jsonb) TO anon, authenticated, service_role;

DO $$
DECLARE f text;
BEGIN
    FOREACH f IN ARRAY ARRAY[
        'fn_get_website_vendors(bigint)',
        'fn_save_website_vendor(bigint, bigint, jsonb)',
        'fn_delete_website_vendor(bigint)'
    ] LOOP
        EXECUTE format('REVOKE ALL ON FUNCTION public.%s FROM PUBLIC, anon', f);
        EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO authenticated, service_role', f);
    END LOOP;
END $$;

-- "New vendor" email: same receivers and provider as "New lead" to start with.
INSERT INTO public.email_templates
    (tenant_id, event_key, name, provider_id, to_addresses, cc_addresses, bcc_addresses, reply_to,
     subject, body_html, send_ack, ack_subject, ack_body_html)
SELECT 1, 'vendor.created', 'New vendor', l.provider_id,
       COALESCE(l.to_addresses, ''), COALESCE(l.cc_addresses, ''), COALESCE(l.bcc_addresses, ''), '{{email}}',
       'New vendor registration: {{vendor_name}}',
       '<p>A new vendor registered on the website.</p>{{details_table}}<p>Open Admin &gt; Vendors for the full details.</p>',
       false,
       'We have received your vendor registration',
       '<p>Dear {{first_name}},</p><p>Thank you for registering as a vendor with IFFCO Kisan SEZ. We have received your details and our team will get in touch with you.</p><p>Regards,<br>IFFCO Kisan SEZ</p>'
FROM (SELECT 1) one
LEFT JOIN public.email_templates l ON l.tenant_id = 1 AND l.event_key = 'lead.created'
ON CONFLICT (tenant_id, event_key) DO NOTHING;

NOTIFY pgrst, 'reload schema';
