import type { MetadataRoute } from "next";
import { GUIDE_ARTICLES } from "@/lib/guide";
import { BLOG_ARTICLES } from "@/lib/blog";
import { ERROR_PAGES } from "@/lib/errors";
import { LANDING_PAGES } from "@/lib/landings";
import { VIDEOS } from "@/lib/videos";

const SITE_URL = "https://solanasweeper.com";

/**
 * lastmod per route — de datum waarop de inhoud voor het laatst is veranderd.
 *
 * Stond hier eerder als `new Date()`: dan kreeg elke URL de build-timestamp, dus
 * elke deploy meldde alle pagina's als gewijzigd. Dat maakt het signaal waardeloos
 * (en Google negeert het daarna). Pas een datum hieronder alleen aan als de tekst
 * op die pagina echt verandert — niet bij een styling- of dependency-deploy.
 *
 * Guides en blogposts staan hier niet: die halen hun datum uit lib/guide (dateModified)
 * en lib/blog (datePublished), zodat de datum bij het artikel zelf blijft staan.
 */
const CONTENT_UPDATED: Record<string, string> = {
  "": "2026-08-15",
  "/how-it-works": "2026-08-15",
  "/safety": "2026-08-15",
  "/faq": "2027-01-02",
  "/guide": "2026-07-09",
  "/blog": "2026-09-19",
  "/errors": "2026-09-20",
  "/referral": "2026-07-19",
  "/links": "2026-07-23",
  "/founders": "2026-07-26",
  "/roadmap": "2026-07-22",
  "/ko": "2026-12-19",
  "/id": "2026-12-19",
  "/tr": "2026-12-19",
  "/ru": "2026-12-19",
  "/ng": "2026-12-19",
  "/videos": "2027-01-02",
  "/check-multiple-wallets": "2027-01-01",
};

export default function sitemap(): MetadataRoute.Sitemap {
  // Geen priority: Google negeert het, en een verzonnen rangorde tussen eigen
  // pagina's zegt niets. changeFrequency blijft als hint voor andere crawlers.
  const staticEntries: MetadataRoute.Sitemap = Object.entries(CONTENT_UPDATED).map(
    ([route, lastModified]) => ({
      url: `${SITE_URL}${route}`,
      lastModified,
      changeFrequency: "monthly",
    }),
  );

  const guideEntries: MetadataRoute.Sitemap = GUIDE_ARTICLES.map((a) => ({
    url: `${SITE_URL}/guide/${a.slug}`,
    lastModified: a.dateModified,
    changeFrequency: "monthly",
  }));

  const blogEntries: MetadataRoute.Sitemap = BLOG_ARTICLES.map((a) => ({
    url: `${SITE_URL}/blog/${a.slug}`,
    lastModified: a.datePublished,
    changeFrequency: "monthly",
  }));

  // Foutmeldingen: lastmod uit de registry, zodat een gecorrigeerde uitleg zichtbaar is
  // en een styling-deploy niet alles als gewijzigd meldt.
  const errorEntries: MetadataRoute.Sitemap = ERROR_PAGES.map((e) => ({
    url: `${SITE_URL}/errors/${e.slug}`,
    lastModified: e.dateModified,
    changeFrequency: "monthly",
  }));

  const landingEntries: MetadataRoute.Sitemap = LANDING_PAGES.map((p) => ({
    url: `${SITE_URL}/${p.slug}`,
    lastModified: p.dateModified,
    changeFrequency: "monthly",
  }));

  const videoEntries: MetadataRoute.Sitemap = VIDEOS.map((v) => ({
    url: `${SITE_URL}/videos/${v.id}`,
    lastModified: "2027-01-02",
    changeFrequency: "yearly",
  }));

  return [...staticEntries, ...landingEntries, ...guideEntries, ...blogEntries, ...errorEntries, ...videoEntries];
}
