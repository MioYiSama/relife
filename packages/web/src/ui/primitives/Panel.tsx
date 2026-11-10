import { motion, useReducedMotion } from "motion/react";
import type { HTMLAttributes, ReactNode } from "react";

import type { Rarity } from "@/game/types";

export type PanelProps = HTMLAttributes<HTMLDivElement>;
export function Panel({ className = "", ...props }: PanelProps) {
  return (
    <div
      {...props}
      className={`border-hairline bg-canvas shadow-soft rounded-lg border p-6 ${className}`}
    />
  );
}

export interface RarityFrameProps {
  rarity: Rarity;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}

export function RarityFrame({
  rarity,
  children,
  className = "",
  contentClassName = "",
}: RarityFrameProps) {
  const reduced = useReducedMotion();
  const borders = {
    n: "border border-hairline",
    r: "border-2 border-sky",
    sr: "border-2 border-orange",
    ssr: "p-0.5",
  };
  return (
    <div
      data-rarity={rarity}
      className={`bg-canvas shadow-soft relative isolate overflow-hidden rounded-lg ${borders[rarity]} ${className}`}
    >
      {rarity === "ssr" && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute -inset-[100%] -z-10 bg-[conic-gradient(#ff64c8,#dd5b00,#2a9d99,#62aef0,#ff64c8)]"
          animate={{ rotate: reduced ? 0 : 360 }}
          transition={{ duration: 6, ease: "linear", repeat: reduced ? 0 : Infinity }}
        />
      )}
      <div className={`bg-canvas h-full rounded-[10px] ${contentClassName}`}>{children}</div>
    </div>
  );
}
