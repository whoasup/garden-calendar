import { test, expect, vi } from "vitest";
import { signOut, leave } from "../../apps/web/lib/client";
test("A04 explicit logout wins over background session expiry", async () => {
  const replace = vi.fn();
  vi.stubGlobal("location", { pathname: "/en/wiki", replace });
  vi.stubGlobal("document", {
    documentElement: { lang: "en" },
    body: { style: {} },
  });
  vi.stubGlobal("window", {});
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response(null, { status: 204 })),
  );
  try {
    const pending = signOut();
    leave(true);
    expect(replace).not.toHaveBeenCalled();
    await pending;
    expect(replace).toHaveBeenCalledExactlyOnceWith("/en");
  } finally {
    vi.unstubAllGlobals();
  }
});
