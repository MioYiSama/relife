import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";

import { NPCS } from "@/content/npcs";
import { REGRETS } from "@/content/regrets";
import { NPC_ART } from "@/content/scenes";
import { fill, semLabel, wrappedData } from "@/game/summary";
import type { CardTag, StickerId } from "@/game/types";
import { sfx } from "@/lib/sfx";
import { useGame } from "@/store/game";
import { Button, RollingNumber, Stamp, Sticker, useHotkeys } from "@/ui/primitives";

const tags: Record<CardTag, { name: string; sticker: StickerId }> = {
  study: { name: "学习", sticker: "books" },
  rest: { name: "休息", sticker: "bed" },
  sport: { name: "运动", sticker: "flexed-biceps" },
  eat: { name: "吃饭", sticker: "steaming-bowl" },
  phone: { name: "刷手机", sticker: "mobile-phone" },
  game: { name: "游戏", sticker: "video-game" },
  fun: { name: "玩耍", sticker: "confetti-ball" },
  work: { name: "搞钱", sticker: "money-bag" },
  social: { name: "相处", sticker: "handshake" },
  club: { name: "社团", sticker: "guitar" },
  track: { name: "以后", sticker: "compass" },
  date: { name: "约会", sticker: "love-letter" },
};
const grounds = ["#e0edf5", "#f5e5d4", "#e0ede5", "#f5e0ec", "#213183", "#eeece5"];
export function Wrapped() {
  const run = useGame((s) => s.run);
  const dispatch = useGame((s) => s.dispatch);
  const reduced = useReducedMotion();
  const [screen, setScreen] = useState(0);
  const next = () => {
    sfx("page");
    if (screen < 5) setScreen((current) => current + 1);
    else dispatch({ t: "ack" });
  };
  useHotkeys({ Enter: next, " ": next, ArrowRight: next });
  if (!run) return null;
  const data = wrappedData(run);
  const night = screen === 4;
  const sticker = (
    [
      "books",
      "compass",
      data.topNpc ? NPCS[data.topNpc.npc].sticker : "handshake",
      "four-leaf-clover",
      "crescent-moon",
      "love-letter",
    ] as StickerId[]
  )[screen]!;
  return (
    <main
      className={
        "relative flex min-h-svh w-full flex-col overflow-hidden px-6 py-8 transition-colors duration-500 sm:px-16 sm:py-12 " +
        (night ? "text-white" : "text-ink")
      }
      style={{ backgroundColor: grounds[screen] }}
      onClick={next}
    >
      <div className="mx-auto flex w-full max-w-4xl items-center justify-between text-sm">
        <span className="font-semibold">Re:LIFE</span>
        <span className="tabular-nums">{screen + 1} / 6</span>
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={screen}
          className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center py-12"
          initial={reduced ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduced ? 0 : -20 }}
          transition={{ duration: 0.25 }}
        >
          <motion.div
            className="mb-9 self-start"
            initial={reduced ? false : { scale: 1.8, opacity: 0, rotate: -15 }}
            animate={{ scale: 1, opacity: 1, rotate: -8 }}
            transition={{ type: "spring", stiffness: 500, damping: 28, delay: reduced ? 0 : 0.22 }}
          >
            <Sticker id={sticker} size={88} />
          </motion.div>
          {screen === 0 && (
            <>
              <h1 className="text-[52px] leading-[1.08] font-bold tracking-[-2px] sm:text-[88px]">
                四年，
                <br />
                <RollingNumber value={24} /> 周。
              </h1>
              <div className="mt-10 grid grid-cols-3 gap-4">
                {[
                  ["出勤", data.attended],
                  ["翘课", data.skips],
                  ["被点名", data.caught],
                ].map(([label, value]) => (
                  <div key={label}>
                    <RollingNumber
                      value={Number(value)}
                      className="block text-4xl font-bold sm:text-5xl"
                    />
                    <span className="mt-2 block text-sm">{label}</span>
                  </div>
                ))}
              </div>
            </>
          )}
          {screen === 1 && (
            <>
              <h1 className="mb-10 text-[44px] leading-tight font-bold tracking-tight sm:text-6xl">
                时间去哪了
              </h1>
              <div className="space-y-6">
                {data.topTags.map(({ tag, count }, i) => (
                  <motion.div
                    key={tag}
                    className="flex items-center gap-4 border-b border-black/10 pb-5"
                    initial={reduced ? false : { opacity: 0, x: -30 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.18 }}
                  >
                    <Sticker id={tags[tag].sticker} size={48} />
                    <span className="flex-1 text-2xl font-semibold">{tags[tag].name}</span>
                    <RollingNumber value={count} className="text-4xl font-bold" />
                  </motion.div>
                ))}
              </div>
            </>
          )}
          {screen === 2 && (
            <>
              <h1 className="mb-8 text-[40px] leading-tight font-bold tracking-tight sm:text-6xl">
                最常找的人
              </h1>
              {data.topNpc && (
                <>
                  <img
                    src={NPC_ART[data.topNpc.npc]}
                    alt={NPCS[data.topNpc.npc].name}
                    className="shadow-elevated mb-7 h-36 w-36 rounded-full border-4 border-white object-cover sm:h-48 sm:w-48"
                  />
                  <p className="text-4xl font-bold">{NPCS[data.topNpc.npc].name}</p>
                  <p className="mt-5 max-w-lg text-lg leading-8">
                    {fill(
                      NPCS[data.topNpc.npc].endLines[
                        data.topNpc.affinity < 35
                          ? 0
                          : data.topNpc.affinity < 60
                            ? 1
                            : data.topNpc.affinity < 80
                              ? 2
                              : 3
                      ],
                      run,
                    )}
                  </p>
                </>
              )}
            </>
          )}
          {screen === 3 && (
            <>
              <h1 className="mb-8 text-[44px] leading-tight font-bold tracking-tight sm:text-6xl">
                最险的一次
              </h1>
              {data.closest?.kind === "check" ? (
                <>
                  <p className="text-[88px] leading-none font-bold sm:text-[128px]">
                    <RollingNumber value={Math.round(data.closest.prob * 100)} />%
                  </p>
                  <p className="mt-8 text-xl">{data.closest.label}</p>
                </>
              ) : data.closest?.kind === "finals" ? (
                <>
                  <p className="text-[88px] leading-none font-bold sm:text-[128px]">
                    <RollingNumber value={data.closest.score} />
                    <span className="text-2xl"> 分</span>
                  </p>
                  <p className="mt-8 text-xl">{semLabel(data.closest.sem)} · 期末</p>
                </>
              ) : (
                <p className="text-2xl">这次，平稳过关。</p>
              )}
            </>
          )}
          {screen === 4 && (
            <>
              <h1 className="text-[48px] leading-tight font-bold tracking-tight sm:text-7xl">
                有 <RollingNumber value={data.allnighters} /> 个夜晚，
                <br />
                你还醒着。
              </h1>
              {data.nightLine && (
                <p className="mt-10 max-w-xl text-xl leading-9 text-white/80">{data.nightLine}</p>
              )}
            </>
          )}
          {screen === 5 && (
            <>
              <h1 className="mb-10 text-[44px] leading-tight font-bold tracking-tight sm:text-6xl">
                来时的心愿
              </h1>
              <div className="space-y-8">
                {data.regrets.map(({ id, done }, index) => (
                  <motion.div
                    key={id}
                    className="flex min-h-24 items-center gap-4 border-b border-black/10 pb-6"
                    initial={reduced ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: index * 0.45 }}
                  >
                    <Sticker id={REGRETS[id].sticker} size={40} />
                    <span className="flex-1 text-lg leading-8 sm:text-2xl">{REGRETS[id].text}</span>
                    {done && (
                      <Stamp className="border-teal text-teal shrink-0 rounded-sm border-[3px] px-2 py-1 text-xl font-bold">
                        释怀
                      </Stamp>
                    )}
                  </motion.div>
                ))}
              </div>
              {(run.counters.goals_kept ?? 0) > 0 && (
                <p className="mt-8 text-lg leading-8 sm:text-2xl">
                  答应自己的事，有 <RollingNumber value={run.counters.goals_kept ?? 0} /> 件做到了。
                </p>
              )}
            </>
          )}
        </motion.div>
      </AnimatePresence>
      <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-6">
        <div className="flex gap-2" aria-hidden>
          {grounds.map((_, i) => (
            <span
              key={i}
              className={
                "h-1.5 rounded-full transition-all " + (i === screen ? "w-8" : "w-2 opacity-25")
              }
              style={{ backgroundColor: night ? "white" : "#31302e" }}
            />
          ))}
        </div>
        <Button
          onClick={(event) => {
            event.stopPropagation();
            next();
          }}
          className={
            night
              ? "border-white/30 bg-transparent text-white hover:bg-white/10"
              : "border-black/10 bg-transparent"
          }
        >
          {screen === 5 ? "打开毕业档案" : "继续"}
        </Button>
      </div>
    </main>
  );
}
