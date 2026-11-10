import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";

import { BREAKS } from "@/content/breaks";
import type { BreakId, StickerId } from "@/game/types";
import { useGame } from "@/store/game";
import { Button, EffectChips, Sticker, useHotkeys } from "@/ui/primitives";

const travelPicks: {
  sub: "mountain" | "sea" | "city";
  name: string;
  sticker: StickerId;
  color: string;
}[] = [
  { sub: "mountain", name: "山", sticker: "mountain", color: "#1aae39" },
  { sub: "sea", name: "海", sticker: "water-wave", color: "#62aef0" },
  { sub: "city", name: "城", sticker: "cityscape", color: "#dd5b00" },
];
const colors = ["#62aef0", "#dd5b00", "#2a9d99"];

export function Break() {
  const run = useGame((s) => s.run)!;
  const dispatch = useGame((s) => s.dispatch);
  const state = run.breakState!;
  const result = state.result;
  const reduced = useReducedMotion();
  const [travel, setTravel] = useState(false);
  const pick = (id: BreakId) =>
    id === "travel" ? setTravel(true) : dispatch({ t: "pickBreak", id });
  useHotkeys(
    Object.fromEntries(
      (travel ? travelPicks : state.options).map((item, i) => [
        String(i + 1),
        () => {
          if (travel && typeof item === "object")
            dispatch({ t: "pickBreak", id: "travel", sub: item.sub });
          else if (typeof item === "string") pick(item);
        },
      ]),
    ),
    !result,
  );
  return (
    <section className="px-2 py-6 sm:px-3">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-[32px] font-bold tracking-[-0.01em]">
          {state.winter ? "寒假" : "暑假"}
        </h1>
        <Sticker id={state.winter ? "snowflake" : "sun"} size={48} />
      </div>
      <motion.div
        key={result ? "result" : travel ? "travel" : "choices"}
        initial={reduced ? { opacity: 0 } : { rotateY: -90, opacity: 0 }}
        animate={{ rotateY: 0, opacity: 1 }}
        transition={{ duration: reduced ? 0.1 : 0.42 }}
        style={{ transformStyle: "preserve-3d" }}
      >
        {result ? (
          <div className="border-hairline bg-canvas shadow-soft rounded-xl border p-7">
            <div className="border-hairline mb-8 flex items-center justify-between border-b pb-6">
              <h2 className="text-[26px] font-bold">{BREAKS[result.id].name}</h2>
              <Sticker id={BREAKS[result.id].sticker} size={64} />
            </div>
            <p className="mb-7 text-lg leading-relaxed">{result.text}</p>
            <EffectChips deltas={result.deltas} />
            <Button
              variant="primary"
              data-primary
              className="mt-10 w-full"
              onClick={() => dispatch({ t: "ack" })}
            >
              返校
            </Button>
          </div>
        ) : (
          <div className="grid gap-4">
            {travel
              ? travelPicks.map((item, index) => (
                  <Button
                    key={item.sub}
                    data-primary={index === 0 || undefined}
                    className="min-h-36 justify-between overflow-hidden p-0 text-left"
                    onClick={() => dispatch({ t: "pickBreak", id: "travel", sub: item.sub })}
                  >
                    <span
                      className="flex h-36 w-2/5 items-center justify-center"
                      style={{ backgroundColor: `${item.color}20` }}
                    >
                      <Sticker id={item.sticker} size={64} />
                    </span>
                    <span className="flex-1 px-6 text-2xl font-bold">{item.name}</span>
                    <span className="text-ink-4 mr-5 text-xs">{index + 1}</span>
                  </Button>
                ))
              : state.options.map((id, index) => (
                  <Button
                    key={id}
                    data-primary={index === 0 || undefined}
                    className="shadow-soft min-h-36 justify-between overflow-hidden p-0 text-left"
                    onClick={() => pick(id)}
                  >
                    <span
                      className="flex h-36 w-2/5 items-center justify-center"
                      style={{ backgroundColor: `${colors[index % colors.length]}20` }}
                    >
                      <Sticker id={BREAKS[id].sticker} size={64} />
                    </span>
                    <span className="flex-1 px-5 text-xl font-bold">{BREAKS[id].name}</span>
                    <span className="border-hairline text-ink-4 mr-5 flex h-12 w-10 items-center justify-center border-2 border-dashed text-xs">
                      {index + 1}
                    </span>
                  </Button>
                ))}
            {travel && (
              <Button className="justify-self-start" onClick={() => setTravel(false)}>
                返回
              </Button>
            )}
          </div>
        )}
      </motion.div>
    </section>
  );
}
