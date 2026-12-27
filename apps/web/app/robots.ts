export const dynamic = "force-dynamic";
export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: ["/en$", "/ru$", "/_next/"],
      disallow: ["/api/", "/*/wiki", "/*/dashboard", "/*/login"],
    },
    sitemap: process.env.APP_ORIGIN + "/sitemap.xml",
  };
}
