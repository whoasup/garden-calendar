import { Header } from "@/components/shell";
import { Reset } from "@/components/reset";
import { Botanical } from "@/components/botanical";
import { type Route } from "@/lib/locale";
import { privateMeta } from "@/lib/server";

export async function generateMetadata({ params }: Route) {
  return privateMeta((await params).locale, "nav.login");
}
export default function Page() {
  return (
    <div className="public">
      <Header login />
      <main className="auth">
        <div className="art">
          <Botanical />
        </div>
        <section className="panel stack">
          <Reset />
        </section>
      </main>
    </div>
  );
}
