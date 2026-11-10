import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { COMBOS } from "@/content/combos";
import { DESK_TEMPLATES, DESK_WORDS } from "@/content/desk";
import type { Delta, DeskMessage, ResolveStep } from "@/game/types";
import { api } from "@/lib/rpc";
import { sfx } from "@/lib/sfx";
import { useGame } from "@/store/game";
import { useMeta } from "@/store/meta";
import { Button, EffectChips, STAT_VISUALS, Sticker } from "@/ui/primitives";

import { Timetable } from "./Board";

import "./board.css";

function deskText(message: DeskMessage): string {
  let word = 0;
  return DESK_TEMPLATES[message.templateId]!.replace(
    /\{([NVT])\}/g,
    (_, kind: "N" | "V" | "T") => DESK_WORDS[kind][message.words[word++]!]!,
  );
}

interface Flight {
  x: number;
  y: number;
  toX: number;
  toY: number;
}
function FlyingDelta({ delta, step, index }: { delta: Delta; step: ResolveStep; index: number }) {
  const reduced = useReducedMotion();
  const [flight, setFlight] = useState<Flight | null>(null);
  useLayoutEffect(() => {
    if (reduced || !("key" in delta) || delta.value === 0) return;
    const source = document.querySelector(
      step.slot ? `[data-resolve-slot="${step.slot}"]` : "[data-resolve-source]",
    );
    // The shell keeps both responsive versions mounted; only the visible target is meaningful.
    const target = Array.from(document.querySelectorAll(`[data-stat="${delta.key}"]`)).find(
      (node) => {
        const box = node.getBoundingClientRect();
        return box.width > 0 && box.height > 0;
      },
    );
    if (!source || !target) return;
    const from = source.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    setFlight({
      x: from.left + from.width / 2 - 22,
      y: from.top + from.height / 2 + index * 9,
      toX: to.left + to.width / 2 - 22,
      toY: to.top + to.height / 2 - 12,
    });
  }, [delta, step, index, reduced]);
  if (!flight || reduced || !("key" in delta)) return null;
  return createPortal(
    <motion.span
      className="week-flying-delta"
      aria-hidden
      initial={{ x: flight.x, y: flight.y, opacity: 1, scale: 1 }}
      animate={{ x: flight.toX, y: flight.toY, opacity: [1, 1, 0], scale: [1, 1.1, 0.7] }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1], opacity: { times: [0, 0.8, 1] } }}
    >
      <Sticker id={STAT_VISUALS[delta.key].sticker} size={24} />
      {delta.value > 0 ? "+" : ""}
      {delta.value}
    </motion.span>,
    document.body,
  );
}

function DeskNote({ note }: { note: DeskMessage }) {
  const liked = useMeta((state) => state.deskLiked.includes(note.id));
  const seeDesk = useMeta((state) => state.seeDesk);
  const [likes, setLikes] = useState(note.likes);
  useEffect(() => {
    seeDesk(note);
  }, [note, seeDesk]);
  function like() {
    // Persist before the request: rapid taps, remounts and offline play cannot submit twice.
    const meta = useMeta.getState();
    if (meta.deskLiked.includes(note.id)) return;
    meta.likeDesk(note.id);
    setLikes((count) => count + 1);
    if (!note.local)
      void api.client.desk
        .like({ id: note.id })
        .then((result) => setLikes(result.likes))
        .catch(() => {});
  }
  return (
    <motion.aside
      className="week-desk-note"
      aria-label="课桌留言"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <blockquote>{deskText(note)}</blockquote>
      <div className="week-desk-like">
        <Button
          aria-label={liked ? "已经加一" : "给这条留言加一"}
          aria-pressed={liked}
          disabled={liked}
          onClick={like}
        >
          +1
        </Button>
        <span aria-live="polite">{likes}</span>
      </div>
    </motion.aside>
  );
}

export function Resolve() {
  const run = useGame((state) => state.run);
  const dispatch = useGame((state) => state.dispatch);
  const reduced = useReducedMotion();
  const [cursor, setCursor] = useState(0);
  const sounded = useRef(-1);
  const steps = run?.resolve ?? [];
  const complete = cursor >= steps.length;
  const active = complete ? undefined : steps[cursor];
  useEffect(() => {
    if (complete) return;
    const timer = window.setTimeout(() => setCursor((current) => current + 1), 350);
    return () => window.clearTimeout(timer);
  }, [cursor, complete]);
  useEffect(() => {
    if (!active || sounded.current === cursor) return;
    sounded.current = cursor;
    sfx(active.kind === "combo" ? "combo" : active.caught ? "lose" : "tick");
  }, [active, cursor]);
  if (!run) return null;
  const shownCombos = steps
    .slice(0, Math.min(steps.length, cursor + 1))
    .filter((step) => step.kind === "combo");
  function advance() {
    if (complete) dispatch({ t: "ack" });
    else setCursor(steps.length);
  }
  return (
    <section
      className="week-resolve"
      aria-label="本周结算"
      onClick={(event) => {
        if (!complete && !(event.target as HTMLElement).closest("button")) setCursor(steps.length);
      }}
    >
      <div className="week-resolve-playback">
        <Timetable run={run} active={active} />
        {!complete && (
          <button
            type="button"
            className="week-resolve-skip"
            aria-label="跳过结算动画"
            onClick={() => setCursor(steps.length)}
          />
        )}
      </div>
      <div
        data-resolve-source
        className="week-resolve-status"
        aria-live="polite"
        aria-atomic="true"
        onClick={() => {
          if (!complete) setCursor(steps.length);
        }}
      >
        {active && active.kind !== "combo" ? (
          <>
            <Sticker id={active.sticker} size={30} />
            <strong>{active.label}</strong>
            <EffectChips deltas={active.deltas} />
          </>
        ) : complete ? (
          <Sticker id="check-mark-button" size={30} label="结算完成" />
        ) : null}
      </div>
      {active && (
        <AnimatePresence>
          {active.deltas.map((delta, index) => (
            <FlyingDelta key={`${cursor}-${index}`} delta={delta} step={active} index={index} />
          ))}
        </AnimatePresence>
      )}
      <div className="week-combos">
        {shownCombos.map((step, index) => (
          <motion.div
            key={`${step.combo}-${index}`}
            className="week-combo"
            initial={reduced ? { opacity: 0 } : { x: -100, opacity: 0, scale: 1.06 }}
            animate={{ x: 0, opacity: 1, scale: 1 }}
            transition={
              reduced ? { duration: 0.1 } : { type: "spring", stiffness: 500, damping: 28 }
            }
          >
            <div className="week-combo-heading">
              <Sticker id={step.combo ? COMBOS[step.combo].sticker : step.sticker} size={42} />
              <h2>{step.label}</h2>
              <Sticker id="sparkles" size={30} />
            </div>
            <EffectChips deltas={step.deltas} />
          </motion.div>
        ))}
      </div>
      {complete && run.deskNote && <DeskNote key={run.deskNote.id} note={run.deskNote} />}
      <div className="week-resolve-actions">
        <Button variant="primary" data-primary onClick={advance}>
          {complete ? "继续" : "跳过"}
        </Button>
      </div>
    </section>
  );
}
