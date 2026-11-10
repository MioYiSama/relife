import { ATTR_IDS } from "@relife/server/shared";
import { useState } from "react";

import { TALENTS } from "@/content/talents";
import type { LegacyPick as Pick, RunState, StickerId } from "@/game/types";
import { useMeta } from "@/store/meta";
import { STAT_VISUALS, Sticker } from "@/ui/primitives";

export function LegacyPick({ run }: { run: RunState }) {
  const slots = useMeta((s) => s.legacySlots);
  const [talent, setTalent] = useState(run.talents[0]!);
  const [selected, setSelected] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("relife.legacy." + run.runId) ?? "[]") as string[];
    } catch {
      return [];
    }
  });
  const highest = ATTR_IDS.reduce((a, b) => (run.attrs[a] >= run.attrs[b] ? a : b));
  const amount = Math.max(0, Math.min(3000, Math.floor(run.money / 10)));
  const options: { key: string; pick: Pick; name: string; sticker: StickerId; value: string }[] = [
    {
      key: "talent",
      pick: { kind: "talent", id: talent },
      name: "一个天赋",
      sticker: TALENTS[talent].sticker,
      value: TALENTS[talent].name,
    },
    {
      key: "money",
      pick: { kind: "money", amount },
      name: "一成存款",
      sticker: "money-bag",
      value: "¥ " + amount.toLocaleString("zh-CN"),
    },
    {
      key: "attr",
      pick: { kind: "attr", attr: highest },
      name: STAT_VISUALS[highest].name,
      sticker: STAT_VISUALS[highest].sticker,
      value: "+6",
    },
  ];
  const save = (keys: string[], talentId = talent) => {
    setSelected(keys);
    useMeta
      .getState()
      .setLegacy(
        options
          .filter((o) => keys.includes(o.key))
          .map((o) => (o.key === "talent" ? { kind: "talent", id: talentId } : o.pick)),
      );
    try {
      localStorage.setItem("relife.legacy." + run.runId, JSON.stringify(keys));
    } catch {
      /* Storage may be unavailable. */
    }
  };
  return (
    <section className="border-hairline bg-canvas rounded-lg border p-6 sm:p-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h2 className="text-[26px] font-bold">带去下一次</h2>
        <span className="text-ink-3 tabular-nums">
          {selected.length} / {slots}
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {options.map((option) => (
          <button
            key={option.key}
            type="button"
            aria-pressed={selected.includes(option.key)}
            className={
              "focus-visible:outline-primary flex min-h-40 flex-col items-center justify-center gap-3 rounded-lg border-2 p-4 text-center transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 " +
              (selected.includes(option.key)
                ? "border-primary bg-sky/10"
                : "border-hairline bg-paper")
            }
            onClick={() =>
              save(
                selected.includes(option.key)
                  ? selected.filter((key) => key !== option.key)
                  : selected.length < slots
                    ? [...selected, option.key]
                    : slots === 1
                      ? [option.key]
                      : selected,
              )
            }
          >
            <Sticker id={option.sticker} size={44} />
            <span className="text-ink-3 text-sm">{option.name}</span>
            <strong>{option.value}</strong>
          </button>
        ))}
      </div>
      {run.talents.length > 1 && (
        <select
          aria-label="传承的天赋"
          value={talent}
          onChange={(e) => {
            const id = e.target.value as typeof talent;
            setTalent(id);
            if (selected.includes("talent")) save(selected, id);
          }}
          className="border-hairline bg-paper mt-4 min-h-11 w-full rounded-md border px-3"
        >
          {run.talents.map((id) => (
            <option value={id} key={id}>
              {TALENTS[id].name}
            </option>
          ))}
        </select>
      )}
    </section>
  );
}
