"use client";
import { useLocale, useTranslations } from "next-intl";
import { useState, useEffect, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Leaf,
  Sprout,
  Flower,
  Flower2,
  TreePine,
  TreeDeciduous,
  Trees,
  Clover,
  X,
  Plus,
  Search,
  ChevronRight,
} from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { icons, directory, type Species } from "@contracts";
import { Button } from "./ui/button";
import { api } from "@/lib/client";
export const images = [
  Leaf,
  Sprout,
  Flower,
  Flower2,
  TreePine,
  TreeDeciduous,
  Trees,
  Clover,
];
export function Avatar({ icon }: { icon: Species["icon"] }) {
  const i = icons.indexOf(icon),
    Icon = images[i];
  return (
    <span className={"avatar a" + i}>
      <Icon aria-hidden />
    </span>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const t = useTranslations();
  return (
    <Dialog.Root
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="scrim" />
        <Dialog.Content className="sheet" aria-describedby={undefined}>
          <div className="row spread">
            <Dialog.Title>{title}</Dialog.Title>
            <Button
              size="icon"
              variant="ghost"
              onClick={close}
              aria-label={t("common.close")}
            >
              <X />
            </Button>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export function useDebounce(v: string) {
  const [deferred, set] = useState(v);
  useEffect(() => {
    const id = setTimeout(() => set(v), 250);
    return () => clearTimeout(id);
  }, [v]);
  return deferred.trim();
}
export function Picker({
  initial = "",
  select,
}: {
  initial?: string;
  select: (name: string, item?: Species) => void;
}) {
  const t = useTranslations(),
    l = useLocale() === "ru" ? "ru" : "en",
    [value, set] = useState(initial),
    q = useDebounce(value);
  const { data, isError, isPending, refetch } = useQuery({
    queryKey: ["species", q],
    queryFn: ({ signal }) =>
      api(
        "/species?q=" + encodeURIComponent(q),
        directory,
        "GET",
        undefined,
        undefined,
        signal,
      ),
  });
  return (
    <div className="stack">
      <div className="search">
        <Search />
        <input
          aria-label={t("plants.catalog")}
          placeholder={t("plants.catalog")}
          maxLength={80}
          value={value}
          onChange={(e) => set(e.target.value)}
        />
      </div>
      <Button variant="outline" onClick={() => select(value.trim())}>
        <Plus />
        {t("plants.manual")}
      </Button>
      {isError ? (
        <Button variant="ghost" onClick={() => refetch()}>
          {t("common.retry")}
        </Button>
      ) : isPending || q !== value.trim() ? (
        <p>{t("common.loading")}</p>
      ) : !data?.items.length ? (
        <p>{t("plants.noMatch")}</p>
      ) : (
        <div className="results">
          {[...data.items]
            .sort((a, b) => a.names[l].localeCompare(b.names[l], l))
            .map((s) => (
              <button
                key={s.key}
                className="row result"
                onClick={() => select(s.names[l], s)}
              >
                <Avatar icon={s.icon} />
                <span>
                  {s.names[l]}
                  <em>{s.latinName}</em>
                </span>
                <ChevronRight />
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
export function Draft() {
  const t = useTranslations(),
    [open, set] = useState(false),
    [name, save] = useState<string>();
  return (
    <>
      <Button onClick={() => set(true)}>{t("plants.add")}</Button>
      {open && (
        <Modal title={t("plants.selectSpecies")} close={() => set(false)}>
          {name === undefined ? (
            <Picker select={save} />
          ) : (
            <input aria-label={t("plants.name")} defaultValue={name} />
          )}
        </Modal>
      )}
    </>
  );
}
