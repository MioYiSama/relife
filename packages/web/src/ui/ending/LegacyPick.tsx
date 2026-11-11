import { useState } from "react";

import { TALENTS } from "@/content/talents";
import { BALANCE } from "@/game/balance";
import { legacyChoices } from "@/game/legacy";
import type { LegacyPick as Pick, RunState, StickerId } from "@/game/types";
import { legacyForRun, useMeta } from "@/store/meta";
import { STAT_VISUALS, Sticker } from "@/ui/primitives";

export function LegacyPick({ run }: { run: RunState }) {
  const slots = useMeta((s) => s.legacySlots);
  const items = useMeta((meta) => legacyForRun(meta, run.runId));
  const selected = items.map((item) => item.kind);
  const choices = legacyChoices(run);
  const talents = choices.filter((pick) => pick.kind === "talent");
  const money = choices.find((pick) => pick.kind === "money")!;
  const attr = choices.find((pick) => pick.kind === "attr")!;
  const [draftTalent, setDraftTalent] = useState(talents[0]!.id);
  const storedTalent = items.find((pick) => pick.kind === "talent");
  const talent = storedTalent?.id ?? draftTalent;
  const options: {
    key: Pick["kind"];
    pick: Pick;
    name: string;
    sticker: StickerId;
    value: string;
  }[] = [
    {
      key: "talent",
      pick: { kind: "talent", id: talent },
      name: "一个天赋",
      sticker: TALENTS[talent].sticker,
      value: TALENTS[talent].name,
    },
    {
      key: "money",
      pick: money,
      name: "一成存款",
      sticker: "money-bag",
      value: "¥ " + money.amount.toLocaleString("zh-CN"),
    },
    {
      key: "attr",
      pick: attr,
      name: STAT_VISUALS[attr.attr].name,
      sticker: STAT_VISUALS[attr.attr].sticker,
      value: "+" + BALANCE.outcomes.legacyAttrBonus,
    },
  ];
  const save = (keys: Pick["kind"][], talentId = talent) => {
    useMeta.getState().setLegacy(
      run.runId,
      options
        .filter((option) => keys.includes(option.key))
        .map((option) =>
          option.pick.kind === "talent" ? { kind: "talent", id: talentId } : option.pick,
        ),
    );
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
      {talents.length > 1 && (
        <select
          aria-label="传承的天赋"
          value={talent}
          onChange={(e) => {
            const choice = talents.find((pick) => pick.id === e.target.value);
            if (!choice) return;
            setDraftTalent(choice.id);
            if (selected.includes("talent")) save(selected, choice.id);
          }}
          className="border-hairline bg-paper mt-4 min-h-11 w-full rounded-md border px-3"
        >
          {talents.map(({ id }) => (
            <option value={id} key={id}>
              {TALENTS[id].name}
            </option>
          ))}
        </select>
      )}
    </section>
  );
}
