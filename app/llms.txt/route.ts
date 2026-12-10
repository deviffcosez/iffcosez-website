import { SITE_URL } from "@/lib/siteUrl";

export const dynamic = "force-static";

// Served at /llms.txt — a short, plain-text summary of the site for LLM
// crawlers and AI search (https://llmstxt.org). Keep the facts in step with
// the site's own pages.
export function GET() {
  const u = (path: string) => `${SITE_URL}${path}`;
  const body = `# IFFCO Kisan SEZ

> IFFCO Kisan SEZ Limited (IKSEZ) is a wholly owned subsidiary of the Indian Farmers Fertiliser Cooperative Limited (IFFCO). It is developing an Agribusiness Special Economic Zone on the concept of an Integrated Agropark at Racharlapadu, Kodavaluru Mandalam, SPSR Nellore district, Andhra Pradesh, India, with customs duty, income tax and sales tax concessions provided by the Government of India.

Key facts:
- 1,899 acres of Multiproduct Special Economic Zone (SEZ)
- 877.23 acres of Domestic Tariff Area (DTA)
- 8 km frontage on National Highway 16
- 220 kV power station for power supply
- 45 MLD water supply

## Main pages
- [Home](${u("/")}): overview, zones and highlights
- [About Us](${u("/about-us/")}): IKSEZ and its parent IFFCO
- [Eco Systems](${u("/eco-systems/")}): the Integrated Agropark concept
- [Business Opportunities](${u("/business-opportunities/")}): sectors and investment
- [Infrastructure](${u("/infrastructure/")}): power, water, roads and utilities
- [Connectivity](${u("/connectivity/")}): location, highway, ports, rail and airports
- [Master Plan](${u("/master-plan/")}): layout of the zone
- [Tenants](${u("/tenants/")}): existing units and customers
- [Leadership](${u("/leadership/")}): chairman, board of directors, management team

## Updates and documents
- [News and Events](${u("/news-and-events/")})
- [Blog](${u("/blog/")})
- [Reports and Policies](${u("/reports-policies/")}): annual reports and compliance documents
- [Knowledge Center](${u("/knowledge-center/")})

## Contact
- [Contact Us](${u("/contact-us/")})
- Email: ceooffice@iffcosez.in
- Mobile: +91-9652993599

## Optional
- [Sitemap](${u("/sitemap.xml")})
`;
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
