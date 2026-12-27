import { Entry, type EntryRoute } from "@/components/entry";
import { privateMeta } from "@/lib/server";
export async function generateMetadata({ params }: EntryRoute) {
  return privateMeta((await params).locale, "nav.wiki");
}
export default function Page({ params }: EntryRoute) {
  return <Entry params={params} editing />;
}
