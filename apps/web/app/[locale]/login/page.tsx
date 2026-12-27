import { Header } from "@/components/shell";
import { Login } from "@/components/login";
import { Botanical } from "@/components/botanical";
import { translator, type Route } from "@/lib/locale";
import { check, privateMeta } from "@/lib/server";
import { safeTarget } from "@contracts";
export async function generateMetadata({ params }: Route) {
  return privateMeta((await params).locale, "nav.login");
}
export default async function Page({
  params,
  searchParams,
}: Route & { searchParams: Promise<{ returnTo?: string }> }) {
  const { locale } = await params,
    q = (await searchParams).returnTo,
    target = safeTarget(typeof q === "string" ? q : undefined);
  await check(locale, target, true);
  return (
    <div className="public">
      <Header login />
      <main className="auth">
        <div className="art">
          <Botanical />
        </div>
        <section className="panel stack">
          <h1 className="serif">{translator(locale)("auth.heading")}</h1>
          <Login target={target} />
        </section>
      </main>
    </div>
  );
}
