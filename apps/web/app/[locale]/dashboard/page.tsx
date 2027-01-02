import { Collection } from "@/components/dashboard";
import { Header } from "@/components/shell";
import { type Route } from "@/lib/locale";
import { check, privateMeta } from "@/lib/server";
export async function generateMetadata({ params }: Route) {
  return privateMeta((await params).locale, "nav.dashboard");
}
export default async function Dashboard({ params }: Route) {
  const { locale } = await params;
  const owner = await check(locale);
  return (
    <>
      <Header privatePage />
      <main>
        <Collection zone={owner.timeZone} today={owner.today} />
      </main>
    </>
  );
}
