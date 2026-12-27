import { createTranslator } from "next-intl";
import en from "../../../docs/messages/en.json";
import ru from "../../../docs/messages/ru.json";
export function translator(locale: string) {
  return createTranslator({ locale, messages: locale === "ru" ? ru : en });
}
export type Route = { params: Promise<{ locale: string }> };
