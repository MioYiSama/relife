import { animate, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type HTMLAttributes, type ReactNode } from "react";

import { sfx } from "@/lib/sfx";

export interface TypeTextProps {
  text: string;
  interval?: number;
  onComplete?: () => void;
  className?: string;
}
export function TypeText({ text, interval = 30, onComplete, className = "" }: TypeTextProps) {
  const reduced = useReducedMotion();
  const [progress, setProgress] = useState({ text, count: 0 });
  const count = progress.text === text ? progress.count : 0;
  const complete = Boolean(reduced) || count >= text.length;
  const callback = useRef(onComplete);
  const notified = useRef<string | null>(null);
  callback.current = onComplete;
  useEffect(() => {
    if (complete) {
      if (notified.current !== text) {
        notified.current = text;
        callback.current?.();
      }
      return;
    }
    notified.current = null;
    const timer = window.setInterval(
      () =>
        setProgress((current) => ({
          text,
          count: Math.min(text.length, current.text === text ? current.count + 1 : 1),
        })),
      interval,
    );
    return () => window.clearInterval(timer);
  }, [text, interval, complete]);
  return (
    <span className={`relative block leading-relaxed whitespace-pre-wrap ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>{complete ? text : text.slice(0, count)}</span>
      {!complete && (
        <button
          type="button"
          aria-label="显示全文"
          className="focus-visible:outline-primary absolute inset-0 min-h-11 w-full cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-offset-2"
          onClick={() => setProgress({ text, count: text.length })}
        />
      )}
    </span>
  );
}

export interface RollingNumberProps {
  value: number;
  duration?: number;
  decimals?: number;
  className?: string;
}
export function RollingNumber({
  value,
  duration = 1.2,
  decimals = 0,
  className = "",
}: RollingNumberProps) {
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(reduced ? value : 0);
  const current = useRef(reduced ? value : 0);
  useEffect(() => {
    if (reduced) {
      current.current = value;
      setDisplay(value);
      return;
    }
    const control = animate(current.current, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (next) => {
        current.current = next;
        setDisplay(next);
      },
    });
    return () => control.stop();
  }, [value, duration, reduced]);
  return (
    <span aria-label={value.toFixed(decimals)} className={`tabular-nums ${className}`}>
      <span aria-hidden>{display.toFixed(decimals)}</span>
    </span>
  );
}

export interface StampProps {
  children: ReactNode;
  className?: string;
  page?: ReactNode;
  onComplete?: () => void;
}
/** `page` is the surface that dips 6px as the stamp makes contact. */
export function Stamp({ children, className = "", page, onComplete }: StampProps) {
  const reduced = useReducedMotion();
  const callback = useRef(onComplete);
  callback.current = onComplete;
  useEffect(() => {
    const timer = window.setTimeout(
      () => {
        sfx("stamp");
        callback.current?.();
      },
      reduced ? 0 : 160,
    );
    return () => window.clearTimeout(timer);
  }, [reduced]);
  return (
    <motion.div
      className="relative"
      initial={false}
      animate={reduced ? { y: 0 } : { y: [0, 0, 6, 0] }}
      transition={{ duration: 0.45, times: [0, 0.35, 0.46, 1] }}
    >
      {page}
      <motion.div
        className={className}
        initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 1.7, rotate: -12 }}
        animate={{ opacity: 1, scale: 1, rotate: -8 }}
        transition={reduced ? { duration: 0.1 } : { type: "spring", stiffness: 500, damping: 28 }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

export function Kbd({ className = "", ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <kbd
      {...props}
      className={`border-hairline bg-paper text-ink-3 rounded-xs border px-1.5 py-0.5 font-sans text-xs shadow-[0_1px_0_#e6e6e6] ${className}`}
    />
  );
}

export type HotkeyBindings = Record<string, () => void>;
/** Keys are KeyboardEvent.key values. Inputs, composition and modified shortcuts are ignored. */
export function useHotkeys(bindings: HotkeyBindings, enabled = true): void {
  const latest = useRef(bindings);
  latest.current = bindings;
  useEffect(() => {
    if (!enabled) return;
    const handle = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        target?.closest("input,textarea,select,[contenteditable=true],[role=dialog]")
      )
        return;
      if (event.key === "Enter" && target?.closest("button,a")) return;
      const handler = latest.current[event.key];
      if (handler) {
        event.preventDefault();
        handler();
      }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [enabled]);
}
