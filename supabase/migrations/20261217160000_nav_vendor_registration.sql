-- "Vendor Registration" header item, directly after Contact (sort_order 1000).
INSERT INTO public.website_nav_items (parent_id, slug, kind, title, href, sort_order, tenant_id, created_by)
SELECT NULL, 'vendor-registration', 'link', 'Vendor Registration', '/vendor-registration/', 1001, c.tenant_id, c.created_by
FROM public.website_nav_items c
WHERE c.is_active AND c.parent_id IS NULL AND c.slug = 'contact-us'
  AND NOT EXISTS (SELECT 1 FROM public.website_nav_items n
                  WHERE n.is_active AND n.parent_id IS NULL AND n.slug = 'vendor-registration' AND n.tenant_id = c.tenant_id);

INSERT INTO public.website_nav_item_translations (item_id, locale, title, tenant_id, created_by)
SELECT n.id, 'te', 'విక్రేత నమోదు', n.tenant_id, n.created_by
FROM public.website_nav_items n
WHERE n.is_active AND n.parent_id IS NULL AND n.slug = 'vendor-registration'
ON CONFLICT (item_id, locale) DO NOTHING;
