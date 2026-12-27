import { Header } from "@/components/shell";
import { translator, type Route } from "@/lib/locale";
export default async function Login({ params }: Route) {
  const { locale } = await params;
  return (
    <>
      <Header login />
      <main>
        <h1>{translator(locale)("auth.heading")}</h1>
      </main>
    </>
  );
}
