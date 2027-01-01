import { Header } from "@/components/shell";
import { Security } from "@/components/security";
import { check, privateMeta } from "@/lib/server";
import type { Route } from "@/lib/locale";
export async function generateMetadata({ params }: Route) {
  return privateMeta((await params).locale, "nav.security");
}
export default async function SecurityPage({ params }: Route) {
  const { locale } = await params;
  const owner = await check(locale, "/security");
  return (
    <>
      <Header privatePage />
      <Security login={owner.login} />
    </>
  );
}
