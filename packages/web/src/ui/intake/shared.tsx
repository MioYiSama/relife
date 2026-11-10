import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

import { SCHOOL } from "@/content/names";

import "./intake.css";

export const stickerSpring = { type: "spring", stiffness: 500, damping: 28 } as const;

export function IntakeFrame({
  title,
  children,
  className = "",
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <main className={`intake-screen ${className}`}>
      <div className="intake-brand">
        <span className="font-bold tracking-[-0.04em]">Re:LIFE</span>
        <span>{SCHOOL}</span>
      </div>
      <motion.div
        className="intake-content"
        initial={reduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduced ? 0 : 0.3 }}
      >
        <h1 className="intake-title">{title}</h1>
        {children}
      </motion.div>
    </main>
  );
}
