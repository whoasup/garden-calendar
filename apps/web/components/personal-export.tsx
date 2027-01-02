"use client";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Download } from "lucide-react";
import { exportStatus } from "@contracts";
import { api } from "@/lib/client";
import { Button } from "./ui/button";
export function PersonalExport({ login }: { login: string }) {
  const t = useTranslations("personalExport");
  const query = useQuery({
    queryKey: ["personal-export", login],
    queryFn: ({ signal }) =>
      api("/exports", exportStatus, "GET", undefined, undefined, signal),
    refetchInterval: (q) => (q.state.data?.status === "pending" ? 3000 : 60000),
    gcTime: 0,
  });
  const request = useMutation({
    mutationFn: () => api("/exports", exportStatus, "POST", {}),
    onSuccess: async () => {
      await query.refetch();
    },
  });
  const item = query.data;
  const pending = request.isPending || item?.status === "pending";
  return (
    <section className="panel stack" data-testid="personal-export">
      <h2 className="row">
        <Download size={19} /> {t("title")}
      </h2>
      <p>{t("description")}</p>
      <div className="export-actions">
        <Button
          disabled={pending || query.isPending}
          onClick={() => request.mutate()}
        >
          {pending ? t("pending") : t("request")}
        </Button>
        {!pending &&
          item?.status === "ready" &&
          ["json", "csv"].map((format) => (
            <a
              key={format}
              className="btn outline-btn"
              download
              href={`/api/v1/exports/${item.id}/${format}`}
            >
              {t("download", { format: format.toUpperCase() })}
            </a>
          ))}
      </div>
      {(request.isError || query.isError) && <p role="alert">{t("failed")}</p>}
    </section>
  );
}
