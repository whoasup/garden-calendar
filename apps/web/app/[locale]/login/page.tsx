import { Header } from "@/components/shell";
import { Entry } from "@/components/account-entry";
import { Botanical } from "@/components/botanical";
import { type Route } from "@/lib/locale";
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
          <Entry target={target} />
        </section>
      </main>
    </div>
  );
}
