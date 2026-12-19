/*
Description : The previous hero photo is no longer used. Soft-deletes the seeded slide that
              pointed at it (the new banner photo stays). Slides are managed in Admin > Home Banner.
*/
UPDATE public.website_hero_slides
SET is_active = false, updated_at = now()
WHERE image_url = '/images/hero-building.jpg' AND is_active;
