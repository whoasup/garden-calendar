import { Header } from "@/components/shell";
import { Admin } from "@/components/admin";
import { check, privateMeta, read } from "@/lib/server";
import { profile } from "@contracts";
import type { Route } from "@/lib/locale";
import { notFound } from "next/navigation";
export async function generateMetadata({ params }: Route) {
  return privateMeta((await params).locale, "nav.admin");
}
export default async function Page({ params }: Route) {
  const { locale } = await params;
  await check(locale, "/admin");
  const user = await read("/profile", profile);
  if (!user?.admin) notFound();
  return (
    <>
      <Header privatePage />
      <Admin login={user.login} />
    </>
  );
}
