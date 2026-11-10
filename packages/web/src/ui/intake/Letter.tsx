import { Button as BaseButton } from "@base-ui/react/button";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type PointerEvent } from "react";

import { MAJORS } from "@/content/majors";
import { SCHOOL } from "@/content/names";
import type { AttrId, MajorId } from "@/game/types";
import { sfx } from "@/lib/sfx";
import { useGame } from "@/store/game";
import { EffectChips, Stamp, Sticker, useHotkeys } from "@/ui/primitives";

import { IntakeFrame } from "./shared";

type Point = { x: number; y: number };
const tapTear =
  "0,112 70,106 140,117 210,108 275,119 305,102 340,115 410,107 480,118 550,108 600,112";

export function Letter() {
  const run = useGame((state) => state.run);
  const dispatch = useGame((state) => state.dispatch);
  const reduced = useReducedMotion();
  const [opened, setOpened] = useState(false);
  const [tear, setTear] = useState("");
  const [picked, setPicked] = useState<MajorId | "adjust" | null>(null);
  const drag = useRef<{ pointer: number; points: Point[]; distance: number } | null>(null);
  const suppressClick = useRef(false);
  const picking = useRef(false);

  function open() {
    if (opened) return;
    setTear((current) => current || tapTear);
    sfx("peel");
    setOpened(true);
  }
  function pick(major: MajorId | "adjust") {
    if (!opened || picking.current) return;
    picking.current = true;
    setPicked(major);
  }
  useEffect(() => {
    if (!picked) return;
    const timer = window.setTimeout(
      () => dispatch({ t: "pickMajor", major: picked }),
      reduced ? 180 : 700,
    );
    return () => window.clearTimeout(timer);
  }, [picked, dispatch, reduced]);
  useHotkeys(
    {
      Enter: () => {
        if (!opened) open();
      },
      "1": () => {
        if (run?.majorOptions[0]) pick(run.majorOptions[0]);
      },
      "2": () => {
        if (run?.majorOptions[1]) pick(run.majorOptions[1]);
      },
      "3": () => {
        if (run?.majorOptions[2]) pick(run.majorOptions[2]);
      },
      "4": () => pick("adjust"),
    },
    run?.phase === "letter",
  );
  if (!run || run.phase !== "letter") return null;

  function point(event: PointerEvent<HTMLButtonElement>): Point {
    const bounds = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(600, ((event.clientX - bounds.left) / bounds.width) * 600)),
      y: Math.max(0, Math.min(330, ((event.clientY - bounds.top) / bounds.height) * 330)),
    };
  }
  function pointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0 || opened) return;
    suppressClick.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointer: event.pointerId, points: [point(event)], distance: 0 };
  }
  function pointerMove(event: PointerEvent<HTMLButtonElement>) {
    const current = drag.current;
    if (!current || current.pointer !== event.pointerId) return;
    const next = point(event);
    const last = current.points[current.points.length - 1]!;
    const distance = Math.hypot(next.x - last.x, next.y - last.y);
    if (distance < 4) return;
    current.distance += distance;
    current.points.push(next);
    setTear(current.points.map(({ x, y }) => `${x},${y}`).join(" "));
  }
  function pointerUp(event: PointerEvent<HTMLButtonElement>) {
    if (drag.current?.pointer !== event.pointerId) return;
    const moved = drag.current.distance > 20;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
    if (moved) {
      suppressClick.current = true;
      open();
    }
  }

  const page = (
    <motion.article
      className="intake-letter"
      initial={reduced || picked ? false : { y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 180, damping: 25 }}
      aria-label="选择录取专业"
    >
      <div className="intake-letter-head">
        <Sticker id="graduation-cap" size={44} />
        <span>{SCHOOL}</span>
      </div>
      <p className="intake-letter-name">{run.name}同学：</p>
      <p className="text-ink-2 mb-6 leading-relaxed">请选择你的录取专业。</p>
      <div className="intake-major-grid">
        {run.majorOptions.map((id, index) => {
          const major = MAJORS[id];
          return (
            <BaseButton
              key={id}
              type="button"
              className="intake-major intake-choice"
              disabled={picked !== null}
              aria-label={`${index + 1}，${major.name}`}
              aria-pressed={picked === id}
              onClick={() => pick(id)}
            >
              <Sticker id={major.sticker} size={52} />
              <span className="text-lg font-semibold">{major.name}</span>
              <EffectChips
                deltas={(Object.entries(major.start) as [AttrId, number][]).map(([key, value]) => ({
                  key,
                  value,
                }))}
              />
            </BaseButton>
          );
        })}
      </div>
      <BaseButton
        type="button"
        className="intake-adjust intake-choice"
        disabled={picked !== null}
        aria-pressed={picked === "adjust"}
        onClick={() => pick("adjust")}
      >
        <span className="font-medium">服从调剂</span>
        <span className="text-ink-3 flex items-center gap-2 text-sm">
          <Sticker id="sparkles" size={22} />
          天赋选 3 项
        </span>
      </BaseButton>
    </motion.article>
  );

  return (
    <IntakeFrame title={opened ? "录取通知书" : "你的录取通知书"} className="intake-letter-screen">
      <div className="intake-letter-stage">
        <AnimatePresence>
          {!opened && (
            <motion.div
              key="envelope"
              className="intake-envelope-wrap"
              exit={reduced ? { opacity: 0 } : { y: 100, opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              <BaseButton
                type="button"
                className="intake-envelope"
                aria-label="撕开录取通知书，拖动或按回车"
                onPointerDown={pointerDown}
                onPointerMove={pointerMove}
                onPointerUp={pointerUp}
                onPointerCancel={() => {
                  drag.current = null;
                  setTear("");
                }}
                onClick={() => {
                  if (!suppressClick.current) open();
                  suppressClick.current = false;
                }}
              >
                <svg aria-hidden viewBox="0 0 600 330" className="absolute inset-0 h-full w-full">
                  <rect
                    x="1"
                    y="1"
                    width="598"
                    height="328"
                    rx="10"
                    fill="#d7b98d"
                    stroke="#b3956b"
                    strokeWidth="2"
                  />
                  <path d="M2 4 300 179 598 4" fill="#e2c79f" stroke="#b3956b" strokeWidth="2" />
                  <path
                    d="M2 328 208 182M598 328 392 182"
                    fill="none"
                    stroke="#b3956b"
                    strokeWidth="2"
                  />
                  <path d="M28 28H118M28 38H90" stroke="#91734c" strokeWidth="3" opacity=".5" />
                  <circle
                    cx="300"
                    cy="174"
                    r="44"
                    fill="#a83f32"
                    stroke="#8c2b25"
                    strokeWidth="3"
                  />
                  {tear && (
                    <>
                      <polyline
                        points={tear}
                        stroke="#795e3d"
                        strokeWidth="7"
                        fill="none"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                      />
                      <polyline
                        points={tear}
                        stroke="#f6f5f4"
                        strokeWidth="3"
                        fill="none"
                        strokeLinejoin="round"
                      />
                    </>
                  )}
                </svg>
                <span className="intake-envelope-seal">
                  <Sticker id="graduation-cap" size={50} />
                </span>
                <span className="intake-envelope-school">{SCHOOL}</span>
                <span className="intake-envelope-action">拆开通知书</span>
              </BaseButton>
            </motion.div>
          )}
        </AnimatePresence>
        {opened &&
          (picked ? (
            <Stamp page={page} className="intake-admitted">
              <span>录取</span>
            </Stamp>
          ) : (
            page
          ))}
      </div>
    </IntakeFrame>
  );
}
