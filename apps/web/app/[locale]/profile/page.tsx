import { Header } from "@/components/shell";
import { Profile } from "@/components/profile";
import { check, privateMeta, read } from "@/lib/server";
import { profile } from "@contracts";
import type { Route } from "@/lib/locale";
import { redirect } from "next/navigation";
export async function generateMetadata({ params }: Route) {
  return privateMeta((await params).locale, "nav.profile");
}
export default async function Page({ params }: Route) {
  const { locale } = await params;
  const owner = await check(locale, "/profile");
  const data = await read("/profile", profile);
  if (!data || data.login !== owner.login)
    redirect("/" + locale + "/login?returnTo=/profile");
  return (
    <>
      <Header privatePage />
      <Profile initial={data} />
    </>
  );
}
