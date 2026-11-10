import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

import { ENDINGS } from "@/content/endings";
import { MAJORS } from "@/content/majors";
import { NPCS } from "@/content/npcs";
import { REGRETS } from "@/content/regrets";
import { NPC_ART } from "@/content/scenes";
import { TITLES } from "@/content/titles";
import { fill } from "@/game/summary";
import type { Dossier as DossierData, RunState } from "@/game/types";
import { RarityFrame, RollingNumber, Stamp, Sticker } from "@/ui/primitives";

import { Biography } from "./Biography";
import { DailyBar, type Distribution } from "./DailyBar";

function SheetSection({
  children,
  order,
  className = "",
}: {
  children: ReactNode;
  order: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduced ? false : { opacity: 0, scale: 1.035, y: -8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{
        delay: reduced ? 0 : order * 0.17,
        type: "spring",
        stiffness: 500,
        damping: 28,
      }}
    >
      {children}
    </motion.div>
  );
}
export function Dossier({
  run,
  dossier,
  all,
  daily,
}: {
  run: RunState;
  dossier: DossierData;
  all: Distribution | null;
  daily: Distribution | null;
}) {
  const ending = ENDINGS[dossier.endingId];
  const stats = [
    { label: "GPA", value: dossier.stats.gpa, decimals: 2 },
    { label: "翘课", value: dossier.stats.skips },
    { label: "被点名", value: dossier.stats.caught },
    { label: "熬夜", value: dossier.stats.allnighters },
    { label: "存款", value: dossier.stats.money },
    { label: "连招", value: dossier.stats.combos },
  ];
  return (
    <RarityFrame rarity={dossier.rarity} contentClassName="p-6 sm:p-12">
      <article className="space-y-8">
        <SheetSection order={0} className="border-hairline border-b pb-8 text-center">
          <div className="text-ink-3 mb-7 flex items-center justify-between text-xs tracking-[0.18em]">
            <span>鹿鸣大学</span>
            <span>毕业档案 · {dossier.rarity.toUpperCase()}</span>
          </div>
          <Sticker id={ending.sticker} size={112} className="mx-auto mb-6" />
          <h1 className="text-[34px] leading-tight font-bold tracking-tight sm:text-[40px]">
            {ending.name}
          </h1>
          <p className="text-ink-3 mt-3 text-base leading-relaxed">{ending.subtitle}</p>
          <p className="mt-7 text-xl font-semibold">
            {dossier.name}
            <span className="text-ink-4 mx-3 font-normal">/</span>
            {MAJORS[dossier.majorId].name}
          </p>
        </SheetSection>
        <SheetSection order={1} className="flex flex-wrap justify-center gap-2">
          {dossier.titles.map((id) => (
            <span
              key={id}
              className="border-hairline inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm"
            >
              <Sticker id={TITLES[id].sticker} size={24} />
              {TITLES[id].name}
            </span>
          ))}
        </SheetSection>
        <SheetSection order={2} className="space-y-5">
          {dossier.npcLines.map(({ npc, tier }) => (
            <div key={npc} className="flex items-start gap-4">
              <img
                src={NPC_ART[npc]}
                alt={NPCS[npc].name}
                className="shadow-soft h-12 w-12 shrink-0 rounded-full border-2 border-white object-cover"
              />
              <div>
                <h2 className="mb-1 text-sm font-semibold">{NPCS[npc].name}</h2>
                <p className="text-ink-3 text-sm leading-6">
                  {fill(NPCS[npc].endLines[tier], run)}
                </p>
              </div>
            </div>
          ))}
        </SheetSection>
        <SheetSection order={3} className="grid gap-3">
          {dossier.regrets.map(({ id, done }) => (
            <div
              key={id}
              className="border-hairline flex min-h-16 items-center gap-3 border-b border-dashed py-3"
            >
              <Sticker id={REGRETS[id].sticker} size={28} />
              <span className="flex-1 text-sm">{REGRETS[id].text}</span>
              {done ? (
                <Stamp className="border-teal text-teal shrink-0 rounded-sm border-2 px-2 py-1 font-semibold">
                  释怀
                </Stamp>
              ) : (
                <span className="h-9 w-16 shrink-0" />
              )}
            </div>
          ))}
        </SheetSection>
        <SheetSection
          order={4}
          className="bg-paper grid grid-cols-3 gap-x-3 gap-y-6 rounded-lg p-5"
        >
          {stats.map((stat) => (
            <div key={stat.label} className="min-w-0 text-center">
              <RollingNumber
                value={stat.value}
                decimals={stat.decimals}
                className="block text-xl font-bold sm:text-2xl"
              />
              <span className="text-ink-3 mt-1 block text-xs">{stat.label}</span>
            </div>
          ))}
        </SheetSection>
        <SheetSection order={5}>
          <Biography run={run} />
        </SheetSection>
        {(all?._total ?? 0) >= 30 && (
          <p className="text-ink-3 text-center text-sm">
            全服 {(((all?.[dossier.endingId] ?? 0) / all!._total!) * 100).toFixed(1)}% 的人走到这里
          </p>
        )}
        {dossier.daily && (
          <div className="border-hairline border-t pt-7">
            <DailyBar counts={daily} />
          </div>
        )}
      </article>
    </RarityFrame>
  );
}
