import { Button as BaseButton } from "@base-ui/react/button";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { TALENTS } from "@/content/talents";
import type { TalentId } from "@/game/types";
import { sfx } from "@/lib/sfx";
import { useGame } from "@/store/game";
import { Button, RarityFrame, Sticker, useHotkeys } from "@/ui/primitives";

import { IntakeFrame } from "./shared";

export function Talents() {
  const run = useGame((state) => state.run);
  const dispatch = useGame((state) => state.dispatch);
  const reduced = useReducedMotion();
  const [revealed, setRevealed] = useState(0);
  const [selected, setSelected] = useState<TalentId[]>([]);
  const [flying, setFlying] = useState(false);
  const committing = useRef(false);
  const count = run?.talentOptions.length ?? 0;
  const required = run?.adjusted ? 3 : 2;

  useEffect(() => {
    if (reduced) {
      setRevealed(count);
      return;
    }
    if (revealed >= count) return;
    const timer = window.setTimeout(
      () => {
        setRevealed((current) => current + 1);
        sfx("page");
      },
      revealed === 0 ? 200 : 420,
    );
    return () => window.clearTimeout(timer);
  }, [revealed, count, reduced]);
  useEffect(() => {
    if (!flying) return;
    const timer = window.setTimeout(
      () => dispatch({ t: "pickTalents", ids: selected }),
      reduced ? 100 : 580,
    );
    return () => window.clearTimeout(timer);
  }, [flying, selected, dispatch, reduced]);

  function toggle(index: number) {
    const id = run?.talentOptions[index];
    if (!id || index >= revealed || committing.current) return;
    setSelected((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : current.length < required
          ? [...current, id]
          : current,
    );
    sfx("tap");
  }
  function confirm() {
    if (selected.length !== required || committing.current || revealed !== count) return;
    committing.current = true;
    sfx("place");
    setFlying(true);
  }
  useHotkeys(
    {
      "1": () => toggle(0),
      "2": () => toggle(1),
      "3": () => toggle(2),
      "4": () => toggle(3),
      "5": () => toggle(4),
      "6": () => toggle(5),
      Enter: confirm,
    },
    run?.phase === "talents",
  );
  if (!run || run.phase !== "talents") return null;

  return (
    <IntakeFrame
      title={`带走${required === 3 ? "三" : "两"}项天赋`}
      className="intake-talents-screen"
    >
      <div className="intake-talents-grid" aria-label="天赋卡" aria-busy={revealed < count}>
        {run.talentOptions.map((id, index) => {
          const talent = TALENTS[id];
          const faceUp = index < revealed;
          const chosen = selected.includes(id);
          return (
            <motion.div
              key={id}
              className="intake-talent-slot"
              animate={
                flying
                  ? chosen
                    ? reduced
                      ? { opacity: 0 }
                      : { x: "-100vw", y: -30, scale: 0.35, opacity: 0 }
                    : { opacity: 0.25 }
                  : { opacity: 1, x: 0, y: 0, scale: 1 }
              }
              transition={
                reduced
                  ? { duration: 0.1 }
                  : {
                      type: "spring",
                      stiffness: 380,
                      damping: 32,
                      delay: flying && chosen ? selected.indexOf(id) * 0.06 : 0,
                    }
              }
            >
              <BaseButton
                type="button"
                className="intake-talent-button"
                disabled={!faceUp || flying || (!chosen && selected.length === required)}
                aria-label={
                  faceUp
                    ? `${index + 1}，${talent.name}，${talent.rarity.toUpperCase()}，${talent.desc}`
                    : `第${index + 1}张天赋待翻开`
                }
                aria-pressed={chosen}
                onClick={() => toggle(index)}
              >
                <motion.div
                  className={`intake-talent-flipper ${chosen ? "is-chosen" : ""}`}
                  initial={false}
                  animate={reduced ? { opacity: faceUp ? 1 : 0.45 } : { rotateY: faceUp ? 180 : 0 }}
                  transition={{ duration: reduced ? 0.12 : 0.42, ease: [0.2, 0.7, 0.2, 1] }}
                  style={reduced ? undefined : { transformStyle: "preserve-3d" }}
                >
                  {!reduced && (
                    <div className="intake-talent-back" aria-hidden>
                      <Sticker id="graduation-cap" size={52} />
                      <span>Re:LIFE</span>
                    </div>
                  )}
                  <div
                    className={`intake-talent-front ${reduced ? "is-reduced" : ""}`}
                    aria-hidden={!faceUp}
                  >
                    <RarityFrame
                      rarity={talent.rarity}
                      className="h-full"
                      contentClassName="intake-talent-face"
                    >
                      <div className="intake-talent-meta">
                        <span>{talent.rarity.toUpperCase()}</span>
                        <span className="intake-selection-mark" aria-hidden>
                          {chosen ? "✓" : index + 1}
                        </span>
                      </div>
                      <Sticker id={talent.sticker} size={46} />
                      <span className="intake-talent-name">{talent.name}</span>
                      <span className="intake-talent-desc">{talent.desc}</span>
                      {talent.rarity === "sr" && faceUp && !reduced && (
                        <motion.span
                          aria-hidden
                          className="intake-sr-sweep"
                          initial={{ x: "-220%" }}
                          animate={{ x: "400%" }}
                          transition={{ duration: 0.65, delay: 0.25, ease: "easeOut" }}
                        />
                      )}
                    </RarityFrame>
                  </div>
                </motion.div>
              </BaseButton>
            </motion.div>
          );
        })}
      </div>
      <div className="intake-footer">
        <span className="sr-only" role="status">
          已选择 {selected.length} 项，共需 {required} 项
        </span>
        <Button
          variant="primary"
          disabled={selected.length !== required || revealed < count || flying}
          onClick={confirm}
        >
          就带这些{" "}
          <span className="tabular-nums">
            {selected.length} / {required}
          </span>
        </Button>
      </div>
    </IntakeFrame>
  );
}
