import { useEffect, useState } from "react";

import { bioInput, templateBiography } from "@/game/summary";
import type { RunState } from "@/game/types";
import { api } from "@/lib/rpc";
import { useMeta } from "@/store/meta";

export function Biography({ run }: { run: RunState }) {
  const [text, setText] = useState("");
  const enabled = useMeta((s) => s.settings.ai);
  const clientId = useMeta((s) => s.clientId);
  useEffect(() => {
    const fallback = templateBiography(run);
    if (!enabled) {
      setText(fallback);
      return;
    }
    const controller = new AbortController();
    let active = true;
    let received = false;
    let complete = false;
    let content = "";
    setText("");
    const timer = window.setTimeout(() => {
      if (active && !received) {
        complete = true;
        setText(fallback);
        controller.abort();
      }
    }, 6000);
    void (async () => {
      try {
        for await (const chunk of await api.client.ai.bio(
          { clientId, runId: run.runId, dossier: bioInput(run) },
          { signal: controller.signal },
        )) {
          if (!active || complete) break;
          if (!chunk) continue;
          received = true;
          window.clearTimeout(timer);
          content += chunk;
          setText(content);
        }
        if (active && !complete && !content) setText(fallback);
      } catch {
        if (active && !complete) setText(fallback);
      } finally {
        window.clearTimeout(timer);
      }
    })();
    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [run, enabled, clientId]);
  return (
    <section className="border-hairline border-t pt-6">
      <h2 className="mb-4 text-xl font-semibold">这四年</h2>
      <p
        className="text-ink-2 min-h-24 text-[15px] leading-8 whitespace-pre-wrap"
        aria-live="polite"
        aria-busy={!text}
      >
        {text || "…"}
      </p>
    </section>
  );
}
