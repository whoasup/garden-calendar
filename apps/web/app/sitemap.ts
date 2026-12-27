export const dynamic = "force-dynamic";
export default function sitemap() {
  return ["en", "ru"].map((l) => ({ url: process.env.APP_ORIGIN + "/" + l }));
}
