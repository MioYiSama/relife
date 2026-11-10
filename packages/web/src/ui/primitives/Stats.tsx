import { motion, useReducedMotion } from "motion/react";

import type { AttrId, Delta, DeltaKey, StickerId } from "@/game/types";

import { Sticker } from "./Sticker";
import { Tooltip } from "./Tooltip";

export const STAT_VISUALS: Record<
  DeltaKey | "gpa",
  { sticker: StickerId; name: string; color: string }
> = {
  xueshi: { sticker: "books", name: "学识", color: "#62aef0" },
  renyuan: { sticker: "handshake", name: "人缘", color: "#ff64c8" },
  tipo: { sticker: "flexed-biceps", name: "体魄", color: "#1aae39" },
  linggan: { sticker: "light-bulb", name: "灵感", color: "#dd5b00" },
  yueli: { sticker: "compass", name: "阅历", color: "#2a9d99" },
  stress: { sticker: "anxious-face-with-sweat", name: "压力", color: "#dd5b00" },
  money: { sticker: "money-bag", name: "存款", color: "#1aae39" },
  luck: { sticker: "four-leaf-clover", name: "运气", color: "#2a9d99" },
  track: { sticker: "graduation-cap", name: "去向进度", color: "#62aef0" },
  gpa: { sticker: "hundred-points", name: "GPA", color: "#dd5b00" },
};

export interface EffectChipsProps {
  deltas: Delta[];
  className?: string;
}
export function EffectChips({ deltas, className = "" }: EffectChipsProps) {
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {deltas
        .filter((delta) => delta.value !== 0)
        .map((delta, i) => {
          const visual =
            "key" in delta
              ? STAT_VISUALS[delta.key]
              : ({ sticker: "handshake", name: "好感" } as const);
          return (
            <span
              key={`${"key" in delta ? delta.key : delta.npc}-${i}`}
              aria-label={`${visual.name} ${delta.value > 0 ? "+" : ""}${delta.value}`}
              className="bg-paper inline-flex items-center gap-1 rounded-full px-2 py-1 text-sm font-medium tabular-nums"
            >
              <Sticker id={visual.sticker} size={20} />
              <span aria-hidden>
                {delta.value > 0 ? "+" : ""}
                {delta.value}
              </span>
            </span>
          );
        })}
    </div>
  );
}

export interface StatBarProps {
  id: AttrId | "stress" | "money" | "luck" | "track" | "gpa";
  value: number;
  max?: number;
  className?: string;
}
export function StatBar({ id, value, max = id === "gpa" ? 4 : 100, className = "" }: StatBarProps) {
  const reduced = useReducedMotion();
  const visual = STAT_VISUALS[id];
  return (
    <Tooltip content={visual.name}>
      <button
        type="button"
        aria-label={`${visual.name} ${value}`}
        className={`focus-visible:outline-primary flex min-h-11 w-full items-center gap-2 rounded-md px-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 ${className}`}
      >
        <Sticker id={visual.sticker} size={24} />
        <span className="min-w-9 text-sm font-semibold tabular-nums">
          {value.toLocaleString("zh-CN", { maximumFractionDigits: 2 })}
        </span>
        <span className="bg-paper h-1.5 min-w-6 flex-1 overflow-hidden rounded-full" aria-hidden>
          <motion.span
            className="block h-full rounded-full"
            style={{ backgroundColor: visual.color }}
            initial={false}
            animate={{ width: `${Math.max(0, Math.min(100, (value / max) * 100))}%` }}
            transition={{ duration: reduced ? 0 : 0.35 }}
          />
        </span>
      </button>
    </Tooltip>
  );
}

export interface CheckRingProps {
  prob: number;
  result?: boolean;
  spinning?: boolean;
  size?: number;
  className?: string;
}
export function CheckRing({
  prob,
  result,
  spinning = false,
  size = 44,
  className = "",
}: CheckRingProps) {
  const reduced = useReducedMotion();
  const percent = Math.round(Math.min(1, Math.max(0, prob)) * 20) * 5;
  const color = result === undefined ? "#615d59" : result ? "#1aae39" : "#dd5b00";
  return (
    <motion.span
      role="img"
      aria-label={`${percent}%${result === undefined ? "" : result ? "，成功" : "，失败"}`}
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums ${className}`}
      style={{ width: size, height: size, color }}
      animate={
        reduced
          ? {}
          : {
              x: result === false ? [0, -3, 3, -2, 0] : 0,
              backgroundColor: result === true ? ["#1aae3933", "#1aae3900"] : "#00000000",
            }
      }
      transition={{ duration: 0.4 }}
    >
      <motion.svg
        aria-hidden
        className="absolute inset-0"
        width={size}
        height={size}
        viewBox="0 0 44 44"
        animate={{
          rotate: reduced ? -90 : spinning ? [-90, 270] : result === undefined ? -90 : 270,
        }}
        transition={{
          duration: reduced ? 0 : 0.65,
          ease: spinning ? "linear" : "easeOut",
          repeat: spinning && !reduced ? Infinity : 0,
        }}
      >
        <circle cx="22" cy="22" r="18" stroke="#e6e6e6" strokeWidth="3" fill="none" />
        <circle
          cx="22"
          cy="22"
          r="18"
          stroke={color}
          strokeWidth="3"
          fill="none"
          pathLength="100"
          strokeDasharray={`${percent} 100`}
          strokeLinecap="round"
        />
      </motion.svg>
      <span aria-hidden>{percent}%</span>
    </motion.span>
  );
}
