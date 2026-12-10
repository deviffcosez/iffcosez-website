import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/siteUrl";

// Served at /robots.txt. Everything public is crawlable; the admin area and
// the JSON API are not. Named AI crawlers are allowed explicitly so the site
// can appear in AI answers and search (see also /llms.txt).
export default function robots(): MetadataRoute.Robots {
  const disallow = ["/admin/", "/api/"];
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow },
      {
        userAgent: ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-User", "Claude-SearchBot", "PerplexityBot", "Google-Extended", "Applebot-Extended", "CCBot"],
        allow: "/",
        disallow,
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
