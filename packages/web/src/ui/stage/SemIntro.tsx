import { motion, useReducedMotion } from "motion/react";

import { GOAL_BY_ID, goalOffer } from "@/game/goals";
import { semLabel } from "@/game/summary";
import { sfx } from "@/lib/sfx";
import { useGame } from "@/store/game";
import { Button, Particles, Sticker } from "@/ui/primitives";

export function SemIntro() {
  const run = useGame((s) => s.run)!;
  const dispatch = useGame((s) => s.dispatch);
  const reduced = useReducedMotion();
  const autumn = run.sem % 2 === 0;
  const offers = goalOffer(run);
  return (
    <section
      className="border-hairline bg-canvas relative flex min-h-[620px] flex-col items-center justify-center overflow-hidden rounded-xl border px-5 py-16 text-center"
      style={{ perspective: 1200 }}
    >
      <Particles season={autumn ? "ginkgo" : "sakura"} />
      <motion.div
        key={run.sem}
        className="relative w-full"
        initial={reduced ? { opacity: 0 } : { rotateX: -85, opacity: 0, transformOrigin: "50% 0%" }}
        animate={{ rotateX: 0, opacity: 1 }}
        transition={{ duration: reduced ? 0.1 : 0.6, ease: [0.16, 1, 0.3, 1] }}
      >
        <Sticker
          id={autumn ? "fallen-leaf" : "cherry-blossom"}
          size={80}
          className="mx-auto mb-10"
        />
        <div className="text-ink/[.08] mb-5 text-[88px] leading-none font-bold tracking-[-5px]">
          0{run.sem + 1}
        </div>
        <h1 className="text-[32px] leading-tight font-bold tracking-[-0.01em] sm:text-[40px]">
          {semLabel(run.sem)}
        </h1>
        {offers.length > 0 && (
          <div className="mx-auto mt-8 grid max-w-xl gap-3 sm:grid-cols-2">
            {offers.map((id) => (
              <Button
                key={id}
                className="min-h-32 flex-col gap-4 px-4 py-5"
                onClick={() => {
                  sfx("page");
                  dispatch({ t: "takeGoal", id });
                }}
              >
                <Sticker id={GOAL_BY_ID[id].sticker} size={36} />
                <span className="w-full leading-7">{GOAL_BY_ID[id].text}</span>
              </Button>
            ))}
          </div>
        )}
        <Button
          variant="primary"
          data-primary
          className="mt-16 min-w-44"
          onClick={() => {
            sfx("page");
            dispatch({ t: "ack" });
          }}
        >
          翻开这一页
        </Button>
      </motion.div>
    </section>
  );
}
