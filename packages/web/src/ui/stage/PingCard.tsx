import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

import { NPCS } from "@/content/npcs";
import { NPC_ART } from "@/content/scenes";
import { choiceViews, fill } from "@/game/engine";
import type { RunState } from "@/game/types";
import { useGame } from "@/store/game";
import { Button, CheckRing, Sticker, useHotkeys } from "@/ui/primitives";

import "./narrative.css";

export function TypingDots() {
  const reduced = useReducedMotion();
  return (
    <span className="narrative-typing" role="status" aria-label="正在输入">
      {[0, 1, 2].map((dot) => (
        <motion.span
          key={dot}
          animate={reduced ? {} : { y: [0, -4, 0], opacity: [0.45, 1, 0.45] }}
          transition={{ duration: 0.8, delay: dot * 0.12, repeat: Infinity }}
        />
      ))}
    </span>
  );
}

function PhoneMessage({ run }: { run: RunState }) {
  const dispatch = useGame((state) => state.dispatch);
  const reduced = useReducedMotion();
  const active = run.event!;
  const { def } = active;
  const [shown, setShown] = useState(reduced ? def.text.length : 0);
  const ready = shown >= def.text.length;
  const choices = choiceViews(run);
  useEffect(() => {
    if (reduced) {
      setShown(def.text.length);
      return;
    }
    if (ready) return;
    const timer = window.setTimeout(() => setShown((count) => count + 1), shown === 0 ? 550 : 650);
    return () => window.clearTimeout(timer);
  }, [shown, ready, reduced, def.text.length]);
  useHotkeys(
    Object.fromEntries(
      choices.map((choice) => [
        String(choice.index + 1),
        () => {
          if (ready && choice.available) dispatch({ t: "choose", index: choice.index });
        },
      ]),
    ),
    ready,
  );

  return (
    <article className="narrative-phone" aria-labelledby="narrative-ping-title">
      <header className="narrative-phone-header">
        {def.speaker ? (
          <img className="narrative-avatar" src={NPC_ART[def.speaker]} alt="" />
        ) : (
          <Sticker id={def.sticker ?? "mobile-phone"} size={44} />
        )}
        <h2 id="narrative-ping-title">
          {def.speaker ? NPCS[def.speaker].name : fill(def.title, run)}
        </h2>
        {def.ai && <Sticker id="sparkles" size={28} label="即兴剧情" />}
      </header>
      <div
        className="narrative-messages"
        role="log"
        aria-label={fill(def.title, run)}
        aria-live="polite"
      >
        {def.text.slice(0, shown).map((line, index) => (
          <motion.p
            key={index}
            className="narrative-bubble"
            initial={reduced ? false : { opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
          >
            {fill(line, run)}
          </motion.p>
        ))}
        {!ready && (
          <div className="narrative-bubble narrative-bubble-typing">
            <TypingDots />
          </div>
        )}
      </div>
      <div className="narrative-replies">
        {choices.map((choice) => (
          <Button
            key={choice.index}
            className="narrative-reply"
            disabled={!ready || !choice.available}
            onClick={() => dispatch({ t: "choose", index: choice.index })}
          >
            <span>{fill(choice.label, run)}</span>
            {choice.cost !== undefined && choice.cost > 0 && (
              <span className="narrative-cost">
                <Sticker id="money-bag" size={20} />−{choice.cost}
              </span>
            )}
            {choice.prob !== undefined && <CheckRing prob={choice.prob} size={36} />}
          </Button>
        ))}
      </div>
    </article>
  );
}

export function PingCard() {
  const run = useGame((state) => state.run);
  if (!run?.event || run.phase !== "ping") return null;
  return <PhoneMessage key={`${run.runId}:${run.sem}:${run.turn}:${run.event.def.id}`} run={run} />;
}
