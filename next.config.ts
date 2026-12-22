import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Crawlers vragen de WordPress-gewoonte /sitemap-index.xml op (Vercel Analytics: 4
  // bezoekers in 7 dagen, allemaal 404). Stuur ze door naar de echte sitemap.
  async redirects() {
    return [
      { source: "/sitemap-index.xml", destination: "/sitemap.xml", permanent: true },
      { source: "/sitemap_index.xml", destination: "/sitemap.xml", permanent: true },
    ];
  },
};

export default nextConfig;
