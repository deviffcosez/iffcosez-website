/*
  One column per vendor master field. `data` is left empty for future custom
  fields. p_data in the functions is what the form submitted, keyed by column
  name; it is written to the columns, not stored as is.
*/

ALTER TABLE public.website_vendors
    ADD COLUMN IF NOT EXISTS vendor_name          text,
    ADD COLUMN IF NOT EXISTS company_name         text,
    ADD COLUMN IF NOT EXISTS source_of_supply     text,
    ADD COLUMN IF NOT EXISTS currency_code        text,
    ADD COLUMN IF NOT EXISTS website              text,
    ADD COLUMN IF NOT EXISTS salutation           text,
    ADD COLUMN IF NOT EXISTS first_name           text,
    ADD COLUMN IF NOT EXISTS last_name            text,
    ADD COLUMN IF NOT EXISTS email                text,
    ADD COLUMN IF NOT EXISTS phone                text,
    ADD COLUMN IF NOT EXISTS mobile_phone         text,
    ADD COLUMN IF NOT EXISTS gst_treatment        text,
    ADD COLUMN IF NOT EXISTS gstin                text,
    ADD COLUMN IF NOT EXISTS pan                  text,
    ADD COLUMN IF NOT EXISTS tds_name             text,
    ADD COLUMN IF NOT EXISTS tds_section_code     text,
    ADD COLUMN IF NOT EXISTS tds_percentage       numeric,
    ADD COLUMN IF NOT EXISTS billing_attention    text,
    ADD COLUMN IF NOT EXISTS billing_address      text,
    ADD COLUMN IF NOT EXISTS billing_street2      text,
    ADD COLUMN IF NOT EXISTS billing_city         text,
    ADD COLUMN IF NOT EXISTS billing_state        text,
    ADD COLUMN IF NOT EXISTS billing_country      text,
    ADD COLUMN IF NOT EXISTS billing_code         text,
    ADD COLUMN IF NOT EXISTS billing_phone        text,
    ADD COLUMN IF NOT EXISTS billing_fax          text,
    ADD COLUMN IF NOT EXISTS bank_name            text,
    ADD COLUMN IF NOT EXISTS bank_account_number  text,
    ADD COLUMN IF NOT EXISTS beneficiary          text,
    ADD COLUMN IF NOT EXISTS ifsc                 text,
    ADD COLUMN IF NOT EXISTS msme_number          text,
    ADD COLUMN IF NOT EXISTS msme_type            text;

UPDATE public.website_vendors v SET
    vendor_name = r.vendor_name,
    company_name = r.company_name,
    source_of_supply = r.source_of_supply,
    currency_code = r.currency_code,
    website = r.website,
    salutation = r.salutation,
    first_name = r.first_name,
    last_name = r.last_name,
    email = r.email,
    phone = r.phone,
    mobile_phone = r.mobile_phone,
    gst_treatment = r.gst_treatment,
    gstin = r.gstin,
    pan = r.pan,
    tds_name = r.tds_name,
    tds_section_code = r.tds_section_code,
    tds_percentage = r.tds_percentage,
    billing_attention = r.billing_attention,
    billing_address = r.billing_address,
    billing_street2 = r.billing_street2,
    billing_city = r.billing_city,
    billing_state = r.billing_state,
    billing_country = r.billing_country,
    billing_code = r.billing_code,
    billing_phone = r.billing_phone,
    billing_fax = r.billing_fax,
    bank_name = r.bank_name,
    bank_account_number = r.bank_account_number,
    beneficiary = r.beneficiary,
    ifsc = r.ifsc,
    msme_number = r.msme_number,
    msme_type = r.msme_type
FROM (
    SELECT w.id AS vendor_id, p.*
    FROM public.website_vendors w
    CROSS JOIN LATERAL jsonb_populate_record(NULL::public.website_vendors, w.data) p
    WHERE w.data ? 'vendor_name'
) r
WHERE v.id = r.vendor_id;

UPDATE public.website_vendors SET data = data - ARRAY[
        'vendor_name', 'company_name', 'source_of_supply', 'currency_code', 'website', 'salutation',
        'first_name', 'last_name', 'email', 'phone', 'mobile_phone', 'gst_treatment',
        'gstin', 'pan', 'tds_name', 'tds_section_code', 'tds_percentage', 'billing_attention',
        'billing_address', 'billing_street2', 'billing_city', 'billing_state', 'billing_country', 'billing_code',
        'billing_phone', 'billing_fax', 'bank_name', 'bank_account_number', 'beneficiary', 'ifsc',
        'msme_number', 'msme_type'
    ];

ALTER TABLE public.website_vendors
    ALTER COLUMN vendor_name SET NOT NULL,
    ALTER COLUMN first_name SET NOT NULL,
    ALTER COLUMN email SET NOT NULL,
    ALTER COLUMN mobile_phone SET NOT NULL;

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
        INSERT INTO public.website_vendors (tenant_id, category_id,
            vendor_name, company_name, source_of_supply, currency_code, website, salutation,
            first_name, last_name, email, phone, mobile_phone, gst_treatment,
            gstin, pan, tds_name, tds_section_code, tds_percentage, billing_attention,
            billing_address, billing_street2, billing_city, billing_state, billing_country, billing_code,
            billing_phone, billing_fax, bank_name, bank_account_number, beneficiary, ifsc,
            msme_number, msme_type)
        SELECT v_ctx.tenant_id, p_category_id,
            r.vendor_name, r.company_name, r.source_of_supply, r.currency_code, r.website, r.salutation,
            r.first_name, r.last_name, r.email, r.phone, r.mobile_phone, r.gst_treatment,
            r.gstin, r.pan, r.tds_name, r.tds_section_code, r.tds_percentage, r.billing_attention,
            r.billing_address, r.billing_street2, r.billing_city, r.billing_state, r.billing_country, r.billing_code,
            r.billing_phone, r.billing_fax, r.bank_name, r.bank_account_number, r.beneficiary, r.ifsc,
            r.msme_number, r.msme_type
        FROM jsonb_populate_record(NULL::public.website_vendors, p_data) r
        RETURNING id INTO v_id;
        SELECT name INTO v_category FROM public.website_vendor_categories WHERE id = p_category_id;
        RETURN fn_response_success(
            p_data := jsonb_build_array(jsonb_build_object('id', v_id, 'tenant_id', v_ctx.tenant_id, 'category', v_category)),
            p_message := 'Registration received', p_total_records := 1, p_page_size := 1, p_page_index := 1);
    EXCEPTION WHEN OTHERS THEN
        RETURN fn_response_error('fn_create_website_vendor', SQLERRM, '[]'::jsonb, v_ctx.tenant_id, v_ctx.user_id);
    END;
END;
$function$;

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
                   'fields', (SELECT jsonb_object_agg(f.key, f.value)
                              FROM jsonb_each_text(to_jsonb(v) - ARRAY['id', 'tenant_id', 'category_id', 'data',
                                                                        'is_active', 'created_at', 'updated_at']) f
                              WHERE f.value IS NOT NULL),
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
        UPDATE public.website_vendors SET category_id = p_category_id, updated_at = now(),
            (vendor_name, company_name, source_of_supply, currency_code, website, salutation,
            first_name, last_name, email, phone, mobile_phone, gst_treatment,
            gstin, pan, tds_name, tds_section_code, tds_percentage, billing_attention,
            billing_address, billing_street2, billing_city, billing_state, billing_country, billing_code,
            billing_phone, billing_fax, bank_name, bank_account_number, beneficiary, ifsc,
            msme_number, msme_type) =
            (SELECT r.vendor_name, r.company_name, r.source_of_supply, r.currency_code, r.website, r.salutation,
            r.first_name, r.last_name, r.email, r.phone, r.mobile_phone, r.gst_treatment,
            r.gstin, r.pan, r.tds_name, r.tds_section_code, r.tds_percentage, r.billing_attention,
            r.billing_address, r.billing_street2, r.billing_city, r.billing_state, r.billing_country, r.billing_code,
            r.billing_phone, r.billing_fax, r.bank_name, r.bank_account_number, r.beneficiary, r.ifsc,
            r.msme_number, r.msme_type
             FROM jsonb_populate_record(NULL::public.website_vendors, p_data) r)
        WHERE id = p_id AND tenant_id = v_ctx.tenant_id AND is_active;
        IF NOT FOUND THEN RAISE EXCEPTION 'Vendor not found'; END IF;
        RETURN fn_response_success(p_data := jsonb_build_object('id', p_id), p_message := 'Vendor saved',
                                   p_total_records := 1, p_page_size := 1, p_page_index := 1);
    EXCEPTION WHEN OTHERS THEN
        RETURN fn_response_error('fn_save_website_vendor', SQLERRM, '{}'::jsonb, v_ctx.tenant_id, v_ctx.user_id);
    END;
END;
$function$;

NOTIFY pgrst, 'reload schema';
