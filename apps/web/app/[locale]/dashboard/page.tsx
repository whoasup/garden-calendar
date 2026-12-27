import { Draft } from "@/components/picker";
import { Header } from "@/components/shell";
import { translator, type Route } from "@/lib/locale";
import { check, privateMeta } from "@/lib/server";
export async function generateMetadata({ params }: Route) {
  return privateMeta((await params).locale, "nav.dashboard");
}
export default async function Dashboard({ params }: Route) {
  const { locale } = await params;
  await check(locale);
  return (
    <>
      <Header privatePage />
      <main>
        <h1>{translator(locale)("garden.label")}</h1>
        <Draft />
      </main>
    </>
  );
}
