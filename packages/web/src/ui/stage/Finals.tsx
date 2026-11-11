import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

import { NPCS } from "@/content/npcs";
import { SCENES } from "@/content/scenes";
import { STRATEGIES } from "@/content/strategies";
import { BALANCE } from "@/game/balance";
import { GOAL_BY_ID } from "@/game/goals";
import type { StrategyId } from "@/game/types";
import { sfx } from "@/lib/sfx";
import { useGame } from "@/store/game";
import { Button, RollingNumber, Stamp, Sticker, useHotkeys } from "@/ui/primitives";

export function Finals() {
  const run = useGame((s) => s.run)!;
  const dispatch = useGame((s) => s.dispatch);
  const reduced = useReducedMotion();
  const finals = run.finals!;
  const result = finals.result;
  const [stamped, setStamped] = useState(Boolean(reduced));
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (!result) {
      setStamped(false);
      return;
    }
    const timer = window.setTimeout(
      () => {
        setStamped(true);
        sfx(result.score >= 60 ? "win" : "lose");
      },
      reduced ? 0 : 1200,
    );
    return () => clearTimeout(timer);
  }, [result, reduced]);
  const pick = (id: StrategyId) => dispatch({ t: "finalsStrategy", id });
  useHotkeys(
    Object.fromEntries(finals.options.map((id, index) => [String(index + 1), () => pick(id)])),
    !result,
  );
  const F = BALANCE.finals;
  const benefits: Record<StrategyId, string> = {
    cram: `分数 +${F.cram} · 压力 +${F.cramStress}`,
    ask: `分数 +${F.ask}${finals.askNpc ? ` · ${NPCS[finals.askNpc].name} +${F.askAffinity}` : ""}`,
    zen: `压力 ${F.zenStress}`,
    cheat: `分数 +${F.cheat} · 有被抓风险`,
  };
  return (
    <section className="border-hairline bg-canvas overflow-hidden rounded-xl border">
      <div className="aspect-[3/2] overflow-hidden" style={{ backgroundColor: SCENES.exam.color }}>
        <motion.img
          src={SCENES.exam.src}
          alt=""
          className="h-full w-full object-cover"
          onLoad={() => setLoaded(true)}
          initial={{ opacity: 0 }}
          animate={{ opacity: loaded ? 1 : 0 }}
        />
      </div>
      <div className="px-5 py-7 sm:px-7">
        <h1 className="mb-6 text-[26px] font-bold tracking-[-0.01em]">
          {run.sem === 7 ? "毕设答辩" : "期末周"}
        </h1>
        {!result ? (
          <>
            {finals.foresight && (
              <p className="text-ink-3 mb-5 flex items-center gap-2">
                <Sticker id="crystal-ball" size={28} />
                {Math.floor(finals.foresight[0])}—{Math.ceil(finals.foresight[1])} 分
              </p>
            )}
            <div className="grid gap-3">
              {finals.options.map((id, index) => (
                <Button
                  key={id}
                  data-primary={index === 0 || undefined}
                  className="justify-start gap-4 px-4 py-4 text-left"
                  onClick={() => pick(id)}
                >
                  <Sticker id={STRATEGIES[id].sticker} size={42} />
                  <span className="flex-1">
                    <span className="block font-semibold">
                      {run.sem === 7 ? "走上答辩台" : STRATEGIES[id].name}
                    </span>
                    {run.sem !== 7 && (
                      <span className="text-ink-3 mt-1 block text-xs">{benefits[id]}</span>
                    )}
                  </span>
                  <span className="text-ink-4 text-xs">{index + 1}</span>
                </Button>
              ))}
            </div>
          </>
        ) : (
          <div className="text-center">
            <RollingNumber
              value={result.score}
              duration={1.2}
              className="text-[88px] leading-tight font-bold tracking-[-5px]"
            />
            <div className="my-5 flex min-h-20 items-center justify-center">
              {stamped && (
                <Stamp
                  className={`inline-flex items-center gap-2 rounded-md border-[3px] px-5 py-2 text-2xl font-bold ${result.score < 60 ? "border-orange text-orange" : "border-green text-green"}`}
                >
                  {result.score < 60 ? "补考" : `GPA ${result.gp.toFixed(1)}`}
                </Stamp>
              )}
            </div>
            {result.caught && <p className="text-orange mb-4">小抄被收走了。</p>}
            {result.goal && (
              <div className="border-hairline bg-paper mb-6 rounded-md border p-4 text-left">
                <div className="flex items-center gap-3">
                  <Sticker id={GOAL_BY_ID[result.goal.id].sticker} size={36} />
                  <p className="min-w-0 flex-1 leading-7">{GOAL_BY_ID[result.goal.id].text}</p>
                </div>
                <div className="mt-3 flex min-h-12 justify-end">
                  {stamped && (
                    <Stamp
                      className={`rounded-sm border-[3px] px-3 py-1 text-xl font-bold ${result.goal.kept ? "border-teal text-teal" : "border-ink-3 text-ink-3"}`}
                    >
                      {result.goal.kept ? "守住了" : "没守住"}
                    </Stamp>
                  )}
                </div>
              </div>
            )}
            <Button
              variant="primary"
              data-primary
              disabled={!stamped}
              className="w-full"
              onClick={() => dispatch({ t: "ack" })}
            >
              {run.sem === 7 ? "回看这四年" : "放假了"}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
