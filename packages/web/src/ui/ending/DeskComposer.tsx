import { useState } from "react";

import { DESK_TEMPLATES, DESK_WORDS } from "@/content/desk";
import type { RunState } from "@/game/types";
import { api } from "@/lib/rpc";
import { useMeta } from "@/store/meta";
import { Button, Sticker } from "@/ui/primitives";

export function DeskComposer({ run }: { run: RunState }) {
  const previous = useMeta((s) => s.deskSeen.find((message) => message.id === run.runId));
  const [templateId, setTemplateId] = useState(previous?.templateId ?? 0);
  const [words, setWords] = useState(previous?.words ?? [0, 0]);
  const [status, setStatus] = useState<"ready" | "sending" | "sent" | "failed">(
    previous ? "sent" : "ready",
  );
  const slots = [...DESK_TEMPLATES[templateId]!.matchAll(/\{([NVT])\}/g)].map(
    (match) => match[1] as keyof typeof DESK_WORDS,
  );
  let slot = 0;
  const preview = DESK_TEMPLATES[templateId]!.replace(
    /\{([NVT])\}/g,
    (_, key: keyof typeof DESK_WORDS) => DESK_WORDS[key][words[slot++] ?? 0]!,
  );
  const submit = async () => {
    if (status === "sending" || status === "sent") return;
    setStatus("sending");
    const message = {
      id: run.runId,
      templateId,
      words: words.slice(0, slots.length),
      majorId: run.majorId,
      endingId: run.dossier!.endingId,
      likes: 0,
    };
    try {
      await api.client.desk.post({
        runId: run.runId,
        templateId,
        words: message.words,
        majorId: message.majorId,
        endingId: message.endingId,
      });
      useMeta.getState().seeDesk(message);
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  };
  const locked = status === "sent" || status === "sending";
  return (
    <section className="border-hairline bg-canvas rounded-lg border p-6 sm:p-8">
      <h2 className="mb-6 flex items-center gap-3 text-[26px] font-bold">
        <Sticker id="memo" size={36} />
        留给下一位
      </h2>
      <blockquote className="mb-6 rounded-sm bg-[#f6ead2] px-5 py-8 text-center text-xl leading-relaxed font-medium">
        {preview}
      </blockquote>
      <div className="grid gap-3">
        <label className="grid gap-2 text-sm">
          句式
          <select
            aria-label="句式"
            disabled={locked}
            value={templateId}
            onChange={(e) => {
              setTemplateId(Number(e.target.value));
              setWords([0, 0]);
            }}
            className="border-hairline bg-paper focus:outline-primary min-h-11 w-full min-w-0 rounded-md border px-3 text-base"
          >
            {DESK_TEMPLATES.map((text, i) => (
              <option value={i} key={text}>
                {text}
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          {slots.map((key, i) => (
            <label key={i} className="grid gap-2 text-sm">
              词 {i + 1}
              <select
                aria-label={"词 " + (i + 1)}
                disabled={locked}
                value={words[i] ?? 0}
                onChange={(e) =>
                  setWords((old) =>
                    old.map((value, index) => (index === i ? Number(e.target.value) : value)),
                  )
                }
                className="border-hairline bg-paper focus:outline-primary min-h-11 w-full min-w-0 rounded-md border px-3 text-base"
              >
                {DESK_WORDS[key].map((word, index) => (
                  <option value={index} key={word}>
                    {word}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        {status === "failed" && (
          <p role="alert" className="text-orange-deep text-sm">
            没刻上，再试一次。
          </p>
        )}
        <Button disabled={locked} className="mt-2 w-full" onClick={() => void submit()}>
          {status === "sent" ? "已刻在课桌上" : status === "sending" ? "正在刻下…" : "刻在课桌上"}
        </Button>
      </div>
    </section>
  );
}
