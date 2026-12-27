import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "@/components/shell";
import { Providers } from "@/components/shell";
import en from "../../../../docs/messages/en.json";
import ru from "../../../../docs/messages/ru.json";
import "../globals.css";
export default async function Layout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale !== "ru" && locale !== "en") notFound();
  const theme = (await cookies()).get("plant_theme")?.value;
  return (
    <html
      lang={locale}
      data-theme={theme === "mocha" || theme === "latte" ? theme : undefined}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "if(!document.documentElement.dataset.theme)document.documentElement.dataset.theme=matchMedia('(prefers-color-scheme:dark)').matches?'mocha':'latte'",
          }}
        />
      </head>
      <body>
        <NextIntlClientProvider
          locale={locale}
          timeZone="Europe/Moscow"
          messages={locale === "ru" ? ru : en}
        >
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
