import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { COMBOS } from "@/content/combos";
import { ENDINGS } from "@/content/endings";
import { MUTATORS, MUTATOR_RULE_TEXT, mutatorFor } from "@/content/mutators";
import { KEY_ART } from "@/content/scenes";
import { TITLES } from "@/content/titles";
import type { EndingId, StickerId } from "@/game/types";
import { dailySeed } from "@/lib/date";
import { api } from "@/lib/rpc";
import type * as GameModule from "@/store/game";
import { useMeta } from "@/store/meta";
import { readRun } from "@/store/persist";
import { DailyBar, type Distribution } from "@/ui/ending/DailyBar";
import { AlertDialog } from "@/ui/primitives/AlertDialog";
import { Button } from "@/ui/primitives/Button";
import { Drawer } from "@/ui/primitives/Drawer";
import { Sticker } from "@/ui/primitives/Sticker";
import { useHotkeys } from "@/ui/primitives/Text";
import { Tooltip } from "@/ui/primitives/Tooltip";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { seed?: string } => ({
    seed: typeof search.seed === "string" && search.seed.trim() ? search.seed.trim() : undefined,
  }),
  component: TitlePage,
});

const rain: { sticker: StickerId; x: number; bottom: number }[] = [
  { sticker: "books", x: 4, bottom: 20 },
  { sticker: "graduation-cap", x: 13, bottom: 6 },
  { sticker: "cherry-blossom", x: 23, bottom: 19 },
  { sticker: "light-bulb", x: 34, bottom: 4 },
  { sticker: "money-bag", x: 45, bottom: 11 },
  { sticker: "compass", x: 57, bottom: 4 },
  { sticker: "handshake", x: 68, bottom: 17 },
  { sticker: "flexed-biceps", x: 81, bottom: 5 },
  { sticker: "snowflake", x: 91, bottom: 21 },
  { sticker: "fallen-leaf", x: 96, bottom: 4 },
  { sticker: "hundred-points", x: 2, bottom: 7 },
  { sticker: "sparkles", x: 18, bottom: 31 },
  { sticker: "leaf-fluttering-in-wind", x: 29, bottom: 0 },
  { sticker: "megaphone", x: 39, bottom: 23 },
  { sticker: "four-leaf-clover", x: 51, bottom: 1 },
  { sticker: "graduation-cap", x: 62, bottom: 26 },
  { sticker: "books", x: 75, bottom: 1 },
  { sticker: "cherry-blossom", x: 86, bottom: 32 },
  { sticker: "light-bulb", x: 94, bottom: 10 },
  { sticker: "compass", x: 8, bottom: 35 },
];

interface StartIntent {
  seed: string;
  daily: boolean;
}

let gameModule: typeof GameModule | undefined;

async function loadGame() {
  // A static import would put engine/event content in the title's blocking graph.
  return (gameModule ??= await import("@/store/game"));
}

function TitlePage() {
  const navigate = useNavigate();
  const { seed } = Route.useSearch();
  const [saved, setSaved] = useState(() =>
    gameModule ? gameModule.useGame.getState().run : readRun(),
  );
  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;
    const subscribe = (module: NonNullable<typeof gameModule>) => {
      if (!active) return;
      unsubscribe = module.useGame.subscribe((store) => setSaved(store.run));
      setSaved(module.useGame.getState().run);
    };
    const preload = () => void loadGame().then(subscribe);
    let cancel: (() => void) | undefined;
    if (gameModule) {
      subscribe(gameModule);
    } else if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(preload);
      cancel = () => window.cancelIdleCallback(id);
    } else {
      const id = setTimeout(preload, 0);
      cancel = () => clearTimeout(id);
    }
    return () => {
      active = false;
      cancel?.();
      unsubscribe?.();
    };
  }, []);
  const reduced = useReducedMotion();
  const bounds = useRef<HTMLDivElement>(null);
  const [artLoaded, setArtLoaded] = useState(false);
  const meta = useMeta();
  const todaySeed = dailySeed();
  const dailyRule = MUTATORS[mutatorFor(todaySeed)];
  const dailyEnding = meta.dailyDone[todaySeed.slice(6)];
  const [dailyOpen, setDailyOpen] = useState(false);
  const [completedDaily, setCompletedDaily] = useState<{
    seed: string;
    endingId: EndingId;
  } | null>(null);
  const drawerRule = completedDaily ? MUTATORS[mutatorFor(completedDaily.seed)] : dailyRule;
  const [dailyCounts, setDailyCounts] = useState<Distribution | null>(null);
  const [dailyError, setDailyError] = useState(false);
  const hasResumableRun = saved !== null && saved.phase !== "ending";
  const [pendingStart, setPendingStart] = useState<StartIntent | null>(null);
  const resume = () => void navigate({ to: "/play" as never });
  const executeStart = async (intent: StartIntent) => {
    const module = await loadGame();
    module.useGame.getState().start(intent.seed, intent.daily);
    resume();
  };
  const requestStart = (intent: StartIntent) => {
    if (hasResumableRun) {
      setPendingStart(intent);
    } else {
      void executeStart(intent);
    }
  };
  const openDaily = () => {
    const endingId = meta.dailyDone[todaySeed.slice(6)];
    if (!endingId) {
      requestStart({ seed: todaySeed, daily: true });
      return;
    }
    setCompletedDaily({ seed: todaySeed, endingId });
    setDailyOpen(true);
    setDailyCounts(null);
    setDailyError(false);
    void api.client.stats
      .get({ scope: "daily" })
      .then(setDailyCounts)
      .catch(() => setDailyError(true));
  };
  const requestNormalStart = () =>
    requestStart({ seed: seed ?? crypto.randomUUID().slice(0, 8), daily: false });
  useHotkeys(
    { Enter: () => (hasResumableRun ? resume() : requestNormalStart()) },
    pendingStart === null && !dailyOpen,
  );
  return (
    <div
      ref={bounds}
      className="bg-paper relative isolate flex min-h-[max(760px,100svh)] flex-col overflow-hidden"
    >
      <div
        className="bg-paper relative h-[48svh] max-h-[540px] min-h-72 w-full overflow-hidden"
        style={{ aspectRatio: "16 / 9" }}
      >
        {KEY_ART && (
          <motion.img
            src={KEY_ART}
            alt="鹿鸣大学"
            fetchPriority="high"
            onLoad={() => setArtLoaded(true)}
            className="h-full w-full object-cover object-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: artLoaded ? 1 : 0 }}
            transition={{ duration: reduced ? 0 : 0.5 }}
          />
        )}
        <div className="from-paper pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t to-transparent" />
      </div>
      <main className="pointer-events-none relative z-10 mx-auto flex w-full max-w-lg flex-1 flex-col items-center px-6 pt-4 pb-40 text-center sm:pt-6 sm:pb-36">
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full"
        >
          <h1 className="mb-8 text-[64px] leading-none font-bold tracking-[-2.125px] sm:mb-9">
            Re:LIFE
          </h1>
          <div className="pointer-events-auto mx-auto flex w-full max-w-72 flex-col gap-3">
            <Button
              variant="primary"
              className="min-h-13 w-full text-lg"
              onClick={requestNormalStart}
            >
              {seed ? "同款开局" : "入学"}
            </Button>
            <div className={`grid gap-2 ${saved ? "grid-cols-2" : "grid-cols-1"}`}>
              <Tooltip content={MUTATOR_RULE_TEXT[dailyRule.id]}>
                <Button
                  className="col-span-full gap-2 px-3 text-sm"
                  aria-label={`${dailyEnding ? "查看今日去向分布" : "今日新生"}：${dailyRule.name}`}
                  onClick={openDaily}
                >
                  <Sticker id={dailyRule.sticker} size={24} />
                  今日新生 · {dailyRule.name}
                </Button>
              </Tooltip>
              {saved && (
                <Button className="px-2 text-sm" onClick={resume}>
                  继续
                </Button>
              )}
              <Button
                className="flex-col gap-0 px-2 text-sm"
                nativeButton={false}
                render={<a href="/archive" />}
              >
                档案室
                <span className="text-ink-3 text-[10px] leading-4 tabular-nums">
                  {Object.keys(meta.endings).length +
                    meta.titles.length +
                    meta.combos.length} /{" "}
                  {Object.keys(ENDINGS).length +
                    Object.keys(TITLES).length +
                    Object.keys(COMBOS).length}
                </span>
              </Button>
            </div>
          </div>
        </motion.div>
      </main>
      <AlertDialog
        open={pendingStart !== null}
        onOpenChange={(open) => {
          if (!open) setPendingStart(null);
        }}
        title="放弃现在这一局？"
        confirmLabel="重新入学"
        cancelLabel="再想想"
        onConfirm={() => {
          if (!pendingStart) return;
          const intent = pendingStart;
          setPendingStart(null);
          void executeStart(intent);
        }}
      />
      <Drawer open={dailyOpen} onOpenChange={setDailyOpen} title="今日新生">
        <Tooltip content={MUTATOR_RULE_TEXT[drawerRule.id]}>
          <button
            type="button"
            aria-label={`${drawerRule.name}，${MUTATOR_RULE_TEXT[drawerRule.id]}`}
            className="border-hairline bg-paper focus-visible:outline-primary mb-4 inline-flex min-h-11 items-center gap-2 rounded-md border px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <Sticker id={drawerRule.sticker} size={24} />
            {drawerRule.name}
          </button>
        </Tooltip>
        {completedDaily && (
          <div className="bg-paper mb-6 flex items-center gap-4 rounded-lg p-5">
            <Sticker id={ENDINGS[completedDaily.endingId].sticker} size={56} />
            <span className="text-xl font-semibold">{ENDINGS[completedDaily.endingId].name}</span>
          </div>
        )}
        {dailyError ? (
          <p role="status" className="text-ink-3 py-8">
            去向分布暂时没取到。
          </p>
        ) : dailyCounts ? (
          <DailyBar counts={dailyCounts} />
        ) : (
          <p role="status" className="text-ink-3 py-8">
            正在取回去向…
          </p>
        )}
        <Button
          variant="primary"
          className="mt-6 w-full"
          onClick={() => {
            if (!completedDaily) return;
            setDailyOpen(false);
            requestStart({ seed: completedDaily.seed, daily: true });
          }}
        >
          再走一遍
        </Button>
      </Drawer>
      <div aria-hidden className="pointer-events-none absolute inset-x-8 inset-y-0 z-0">
        {rain.map((item, index) => (
          <motion.div
            key={index}
            drag={!reduced}
            dragConstraints={bounds}
            dragElastic={0.18}
            dragMomentum
            dragTransition={{
              power: 0.45,
              timeConstant: 280,
              bounceStiffness: 500,
              bounceDamping: 28,
            }}
            initial={reduced ? false : { y: -1100, rotate: (index % 2 ? 1 : -1) * 70 }}
            animate={{ y: 0, rotate: ((index * 37) % 47) - 23 }}
            transition={{
              type: "spring",
              stiffness: 75,
              damping: 11,
              delay: reduced ? 0 : index * 0.055,
            }}
            whileDrag={{ scale: 1.15, cursor: "grabbing", zIndex: 20 }}
            className="pointer-events-auto absolute touch-none select-none motion-safe:cursor-grab"
            style={{
              left: `calc(${item.x}% - ${item.x * 0.4}px)`,
              bottom: `${item.bottom + 16}px`,
              width: "clamp(36px, 4.5vw, 64px)",
              height: "clamp(36px, 4.5vw, 64px)",
            }}
          >
            <Sticker id={item.sticker} size="100%" />
          </motion.div>
        ))}
      </div>
    </div>
  );
}
