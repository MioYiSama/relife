import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { useState, type ReactNode } from "react";

import { ITEMS, ITEM_RULE_TEXT } from "@/content/items";
import { MAJORS } from "@/content/majors";
import { MUTATORS, MUTATOR_RULE_TEXT } from "@/content/mutators";
import { NPCS } from "@/content/npcs";
import { REGRETS } from "@/content/regrets";
import { NPC_ART } from "@/content/scenes";
import { TALENTS } from "@/content/talents";
import { ATTRS, gpa } from "@/game/balance";
import { GOAL_BY_ID } from "@/game/goals";
import { regretDone } from "@/game/regrets";
import { fill, semLabel, turnLabel } from "@/game/summary";
import type { AttrId, RunState } from "@/game/types";
import { useGame } from "@/store/game";
import { useMeta } from "@/store/meta";
import { Button, Drawer, RollingNumber, STAT_VISUALS, Sticker, Tooltip } from "@/ui/primitives";

import "./shell.css";

function Stat({
  id,
  value,
  compact = false,
}: {
  id: AttrId | "stress" | "money" | "gpa";
  value: number;
  compact?: boolean;
}) {
  const visual = STAT_VISUALS[id];
  return (
    <Tooltip content={visual.name}>
      <div
        data-stat={id}
        className={compact ? "shell-stat-compact" : "shell-stat"}
        aria-label={`${visual.name} ${value}`}
      >
        <Sticker id={visual.sticker} size={compact ? 21 : 25} />
        <RollingNumber value={value} duration={0.35} decimals={id === "gpa" ? 2 : 0} />
        {!compact && id !== "money" && (
          <span className="shell-stat-track" aria-hidden>
            <motion.span
              initial={false}
              animate={{
                width: `${Math.max(0, Math.min(100, (value / (id === "gpa" ? 4 : 100)) * 100))}%`,
              }}
              transition={{ duration: 0.35 }}
              style={{ background: visual.color }}
            />
          </span>
        )}
      </div>
    </Tooltip>
  );
}

function Profile({ run }: { run: RunState }) {
  const settings = useMeta((s) => s.settings);
  const setSettings = useMeta((s) => s.setSettings);
  const major = MAJORS[run.majorId];
  return (
    <div className="shell-profile">
      <div className="flex items-center gap-3 pb-5">
        <Sticker id="student" size={56} />
        <div>
          <h2 className="text-xl font-bold">{run.name}</h2>
          <span className="text-ink-3 text-sm">{major.name}</span>
        </div>
      </div>
      <div>
        {ATTRS.map((attr) => (
          <Stat key={attr} id={attr} value={run.attrs[attr]} />
        ))}
        <Stat id="stress" value={run.stress} />
      </div>
      <div className="border-hairline mt-3 grid grid-cols-2 gap-3 border-y py-3">
        <Stat id="money" value={run.money} />
        <Stat id="gpa" value={gpa(run)} />
      </div>
      <div className="space-y-4 py-5">
        {run.regrets.map((id) => (
          <div key={id} className="flex items-center gap-2 text-sm">
            <Sticker id={REGRETS[id].sticker} size={25} />
            <span className={regretDone(run, id) ? "text-ink-3 decoration-green line-through" : ""}>
              {REGRETS[id].text}
            </span>
            {regretDone(run, id) && <span className="text-green ml-auto">✓</span>}
          </div>
        ))}
      </div>
      <div className="border-hairline flex flex-wrap gap-2 border-t pt-4">
        {run.talents.map((id) => (
          <Tooltip key={`talent:${id}`} content={`${TALENTS[id].name} · ${TALENTS[id].desc}`}>
            <button
              type="button"
              aria-label={TALENTS[id].name}
              className="hover:bg-paper flex size-11 items-center justify-center rounded-md"
            >
              <Sticker id={TALENTS[id].sticker} size={34} />
            </button>
          </Tooltip>
        ))}
        {run.items.map((id) => (
          <Tooltip key={`item:${id}`} content={`${ITEMS[id].name} · ${ITEM_RULE_TEXT[id]}`}>
            <button
              type="button"
              aria-label={`${ITEMS[id].name}，${ITEM_RULE_TEXT[id]}`}
              className="hover:bg-paper focus-visible:outline-primary flex size-11 items-center justify-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              <Sticker id={ITEMS[id].sticker} size={34} />
            </button>
          </Tooltip>
        ))}
      </div>
      <footer className="border-hairline mt-6 flex gap-2 border-t pt-4">
        <Tooltip content="声音">
          <Button
            aria-label="声音"
            aria-pressed={settings.sound}
            className="px-3"
            onClick={() => setSettings({ sound: !settings.sound })}
          >
            {settings.sound ? (
              <Sticker id="speaker-high-volume" size={24} />
            ) : (
              <Sticker id="muted-speaker" size={24} />
            )}
          </Button>
        </Tooltip>
        <Tooltip content="即兴剧情">
          <Button
            aria-label="即兴剧情"
            aria-pressed={settings.ai}
            className={`px-3 ${settings.ai ? "" : "opacity-40"}`}
            onClick={() => setSettings({ ai: !settings.ai })}
          >
            <Sticker id="sparkles" size={24} />
          </Button>
        </Tooltip>
      </footer>
    </div>
  );
}

function Journal({ run }: { run: RunState }) {
  const currentPing = run.event?.def.kind === "ping" ? run.event.def : null;
  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-2">
        {Object.entries(run.npcs)
          .filter(([, npc]) => npc.met)
          .map(([id]) => (
            <Tooltip key={id} content={NPCS[id as keyof typeof NPCS].name}>
              <img
                className="border-hairline size-10 rounded-full border object-cover"
                src={NPC_ART[id as keyof typeof NPC_ART]}
                alt={NPCS[id as keyof typeof NPCS].name}
              />
            </Tooltip>
          ))}
      </div>
      {currentPing && (
        <div className="bg-paper mb-6 rounded-xl p-3">
          {currentPing.text.map((text, index) => (
            <p key={index} className="mb-2 text-sm leading-relaxed">
              {fill(text, run)}
            </p>
          ))}
        </div>
      )}
      <ol className="shell-timeline">
        {run.log
          .slice(-40)
          .reverse()
          .map((entry, index) => (
            <li key={`${run.log.length - index}`}>
              <Sticker id={entry.sticker} size={25} />
              <div>
                <time className="text-ink-4 text-[11px]">
                  {semLabel(entry.sem)} · {turnLabel(entry.sem, entry.turn)}
                </time>
                <p className="mt-1 text-sm leading-relaxed">{fill(entry.text, run)}</p>
              </div>
            </li>
          ))}
      </ol>
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const run = useGame((s) => s.run)!;
  const [drawer, setDrawer] = useState<"profile" | "journal" | null>(null);
  const rule = run.mutator === null ? null : MUTATORS[run.mutator];
  return (
    <div className="play-shell">
      <header className="shell-header flex-wrap">
        <Link to="/" className="text-xl font-bold tracking-tight">
          Re:LIFE
        </Link>
        <span className="text-ink-3 text-sm">{semLabel(run.sem)}</span>
        <div className="ml-auto flex gap-1">
          <Button
            className="shell-profile-trigger px-3 text-sm"
            onClick={() => setDrawer("profile")}
          >
            档案
          </Button>
          <Button
            className="shell-journal-trigger px-3 text-sm"
            onClick={() => setDrawer("journal")}
          >
            日志
          </Button>
        </div>
        {rule && (
          <Tooltip content={MUTATOR_RULE_TEXT[rule.id]}>
            <button
              type="button"
              aria-label={`${rule.name}，${MUTATOR_RULE_TEXT[rule.id]}`}
              className="border-hairline bg-paper text-ink-2 focus-visible:outline-primary inline-flex min-h-11 shrink-0 items-center gap-2 rounded-md border px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <Sticker id={rule.sticker} size={22} />
              {rule.name}
            </button>
          </Tooltip>
        )}
      </header>
      <div className="shell-top-status">
        <div className="shell-top-attrs">
          {ATTRS.map((attr) => (
            <Stat key={attr} id={attr} value={run.attrs[attr]} compact />
          ))}
        </div>
        <div className="shell-top-resources">
          <Stat id="stress" value={run.stress} compact />
          <span className="shell-mini-stress" aria-hidden>
            <motion.span initial={false} animate={{ width: `${run.stress}%` }} />
          </span>
          <Stat id="money" value={run.money} compact />
        </div>
      </div>
      {run.goal && (
        <div className="mx-auto max-w-[688px] px-3 pt-4 min-[1200px]:px-6 md:px-6 lg:max-w-[1320px] lg:px-4 lg:pt-6">
          <div className="border-hairline bg-canvas text-ink-2 inline-flex max-w-full items-center gap-2 rounded-lg border px-3 py-2 text-sm leading-6">
            <Sticker id={GOAL_BY_ID[run.goal.id].sticker} size={24} />
            <span className="min-w-0 break-words">{GOAL_BY_ID[run.goal.id].text}</span>
          </div>
        </div>
      )}
      <div className="shell-columns">
        <aside className="shell-left">
          <Profile run={run} />
        </aside>
        <main className="shell-stage" id="stage">
          {children}
        </main>
        <aside className="shell-right">
          <h2 className="mb-5 text-lg font-semibold">日志</h2>
          <Journal run={run} />
        </aside>
      </div>
      <Drawer
        title="档案"
        open={drawer === "profile"}
        onOpenChange={(open) => {
          if (!open) setDrawer(null);
        }}
      >
        <Profile run={run} />
      </Drawer>
      <Drawer
        title="日志"
        open={drawer === "journal"}
        onOpenChange={(open) => {
          if (!open) setDrawer(null);
        }}
      >
        <Journal run={run} />
      </Drawer>
    </div>
  );
}
