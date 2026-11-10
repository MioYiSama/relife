import { Tabs } from "@base-ui/react/tabs";
import { createFileRoute, Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "motion/react";
import { useRef, useState, type ReactNode } from "react";

import { COMBOS } from "@/content/combos";
import { DESK_TEMPLATES, DESK_WORDS } from "@/content/desk";
import { ENDINGS } from "@/content/endings";
import { TITLES } from "@/content/titles";
import type { DeskMessage, Rarity, StickerId } from "@/game/types";
import { sfx } from "@/lib/sfx";
import { useMeta } from "@/store/meta";
import { readStored, writeStored } from "@/store/persist";
import { Button, RarityFrame, Sticker } from "@/ui/primitives";

export const Route = createFileRoute("/archive")({ component: Archive });

const VIEWED_KEY = "relife.archive.viewed.v1";
const endingItems = Object.values(ENDINGS);
const titleItems = Object.values(TITLES);
const comboItems = Object.values(COMBOS);
const gridClass = "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5";
const panelClass =
  "pt-6 focus-visible:rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary sm:pt-8";

function readViewed(): Set<string> {
  const saved = readStored(VIEWED_KEY);
  if (!saved || typeof saved !== "object" || !("ids" in saved) || !Array.isArray(saved.ids))
    return new Set();
  return new Set(saved.ids.filter((id): id is string => typeof id === "string"));
}

function deskText(message: DeskMessage): string {
  let slot = 0;
  return (DESK_TEMPLATES[message.templateId] ?? "").replace(
    /\{([NVT])\}/g,
    (_, kind: keyof typeof DESK_WORDS) => DESK_WORDS[kind][message.words[slot++]] ?? "",
  );
}

interface RevealProps {
  id: string;
  unlocked: boolean;
  rarity: Rarity;
  viewed: Set<string>;
  markViewed: (id: string) => void;
  children: ReactNode;
}

/** Record a reveal only once the item actually reaches the viewport, not on tab mount. */
function Reveal({ id, unlocked, rarity, viewed, markViewed, children }: RevealProps) {
  const reduced = useReducedMotion();
  const [fresh] = useState(() => unlocked && !viewed.has(id));
  return (
    <motion.li
      className="relative min-w-0 list-none [perspective:900px]"
      initial={false}
      onViewportEnter={() => {
        if (unlocked) markViewed(id);
      }}
      viewport={{ once: true, amount: 0.25 }}
    >
      <motion.div
        className="relative h-full [transform-style:preserve-3d]"
        initial={fresh ? (reduced ? { opacity: 0 } : { rotateY: 180 }) : false}
        whileInView={{ rotateY: 0, opacity: 1 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={reduced ? { duration: 0.15 } : { duration: 0.42, ease: [0.2, 0.7, 0.2, 1] }}
      >
        <div className="h-full [backface-visibility:hidden]">{children}</div>
        {fresh && !reduced && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 [transform:rotateY(180deg)] [backface-visibility:hidden]"
          >
            <RarityFrame
              rarity={rarity}
              className="h-full"
              contentClassName="flex h-full items-center justify-center bg-paper"
            >
              <Sticker id="red-question-mark" size={48} />
            </RarityFrame>
          </div>
        )}
      </motion.div>
    </motion.li>
  );
}

interface CollectionItemProps {
  name: string;
  sticker: StickerId;
  rarity?: Rarity;
  unlocked: boolean;
}

function CollectionItem({ name, sticker, rarity = "n", unlocked }: CollectionItemProps) {
  return (
    <RarityFrame
      rarity={rarity}
      className="h-full"
      contentClassName={`flex min-h-40 flex-col items-center justify-center gap-4 px-3 py-6 text-center sm:min-h-44 ${unlocked ? "" : "bg-paper"}`}
    >
      <Sticker id={unlocked ? sticker : "red-question-mark"} size={48} />
      {unlocked ? (
        <h3 className="text-ink-2 max-w-full text-base leading-6 font-semibold break-words">
          {name}
        </h3>
      ) : (
        <span className="sr-only">未解锁，{rarity.toUpperCase()}</span>
      )}
    </RarityFrame>
  );
}

function Archive() {
  const endings = useMeta((store) => store.endings);
  const titles = useMeta((store) => store.titles);
  const combos = useMeta((store) => store.combos);
  const deskSeen = useMeta((store) => store.deskSeen);
  const deskLiked = useMeta((store) => store.deskLiked);
  const [viewed] = useState(readViewed);
  const viewedRef = useRef(viewed);
  const markViewed = (id: string) => {
    if (viewedRef.current.has(id)) return;
    viewedRef.current.add(id);
    writeStored(VIEWED_KEY, { ids: [...viewedRef.current] });
  };
  const endingCount = endingItems.filter((item) => (endings[item.id] ?? 0) > 0).length;
  const titleCount = titleItems.filter((item) => titles.includes(item.id)).length;
  const comboCount = comboItems.filter((item) => combos.includes(item.id)).length;
  const collections = [
    { value: "endings", name: "去向", count: `${endingCount} / ${endingItems.length}` },
    {
      value: "titles",
      name: "称号与连招",
      count: `${titleCount + comboCount} / ${titleItems.length + comboItems.length}`,
    },
    { value: "desk", name: "课桌", count: String(deskSeen.length) },
  ];

  return (
    <main className="mx-auto min-h-svh w-full max-w-6xl px-5 pt-5 pb-12 sm:px-8 sm:pt-8 sm:pb-16">
      <header className="mb-8 flex items-center justify-between gap-4 sm:mb-12">
        <h1 className="text-[32px] leading-tight font-bold tracking-[-0.01em] sm:text-[40px]">
          档案室
        </h1>
        <Button nativeButton={false} render={<Link to="/" />} className="shrink-0">
          返回首页
        </Button>
      </header>
      <Tabs.Root defaultValue="endings" onValueChange={() => sfx("page")}>
        <Tabs.List
          activateOnFocus
          aria-label="档案分类"
          className="border-hairline grid grid-cols-[1fr_1.5fr_1fr] gap-1 border-b sm:flex sm:gap-6"
        >
          {collections.map((tab) => (
            <Tabs.Tab
              key={tab.value}
              value={tab.value}
              className="text-ink-3 hover:bg-canvas active:bg-hairline focus-visible:outline-primary data-active:border-primary data-active:text-ink relative flex min-h-16 min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-t-md border-b-2 border-transparent px-1 py-3 text-sm font-medium transition-[background-color,color] focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none sm:min-w-32 sm:flex-row sm:gap-3 sm:px-3 sm:text-base"
            >
              <span>{tab.name}</span>
              <span className="text-ink-3 text-xs font-normal tabular-nums sm:text-sm">
                {tab.count}
              </span>
            </Tabs.Tab>
          ))}
        </Tabs.List>
        <Tabs.Panel value="endings" className={panelClass}>
          <ul aria-label="去向收藏" className={gridClass}>
            {endingItems.map((item) => {
              const unlocked = (endings[item.id] ?? 0) > 0;
              return (
                <Reveal
                  key={item.id}
                  id={`ending:${item.id}`}
                  unlocked={unlocked}
                  rarity={item.rarity}
                  viewed={viewed}
                  markViewed={markViewed}
                >
                  <CollectionItem
                    name={item.name}
                    sticker={item.sticker}
                    rarity={item.rarity}
                    unlocked={unlocked}
                  />
                </Reveal>
              );
            })}
          </ul>
        </Tabs.Panel>
        <Tabs.Panel value="titles" className={panelClass}>
          <section aria-labelledby="archive-titles">
            <h2
              id="archive-titles"
              className="mb-4 flex items-baseline gap-3 text-[22px] leading-tight font-semibold tracking-[-0.01em]"
            >
              称号{" "}
              <span className="text-ink-3 text-sm font-normal tabular-nums">
                {titleCount} / {titleItems.length}
              </span>
            </h2>
            <ul className={gridClass}>
              {titleItems.map((item) => {
                const unlocked = titles.includes(item.id);
                return (
                  <Reveal
                    key={item.id}
                    id={`title:${item.id}`}
                    unlocked={unlocked}
                    rarity="n"
                    viewed={viewed}
                    markViewed={markViewed}
                  >
                    <CollectionItem name={item.name} sticker={item.sticker} unlocked={unlocked} />
                  </Reveal>
                );
              })}
            </ul>
          </section>
          <section aria-labelledby="archive-combos" className="mt-10 sm:mt-12">
            <h2
              id="archive-combos"
              className="mb-4 flex items-baseline gap-3 text-[22px] leading-tight font-semibold tracking-[-0.01em]"
            >
              连招{" "}
              <span className="text-ink-3 text-sm font-normal tabular-nums">
                {comboCount} / {comboItems.length}
              </span>
            </h2>
            <ul className={gridClass}>
              {comboItems.map((item) => {
                const unlocked = combos.includes(item.id);
                return (
                  <Reveal
                    key={item.id}
                    id={`combo:${item.id}`}
                    unlocked={unlocked}
                    rarity="n"
                    viewed={viewed}
                    markViewed={markViewed}
                  >
                    <CollectionItem name={item.name} sticker={item.sticker} unlocked={unlocked} />
                  </Reveal>
                );
              })}
            </ul>
          </section>
        </Tabs.Panel>
        <Tabs.Panel value="desk" className={panelClass}>
          {deskSeen.length === 0 ? (
            <div className="border-hairline bg-canvas flex min-h-64 flex-col items-center justify-center gap-5 rounded-lg border border-dashed p-6 text-center">
              <Sticker id="pencil" size={56} />
              <p className="text-ink-3 text-base">还没收到课桌留言</p>
            </div>
          ) : (
            <ul aria-label="收到的课桌留言" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {deskSeen.map((message) => {
                const liked = deskLiked.includes(message.id);
                return (
                  <Reveal
                    key={message.id}
                    id={`desk:${message.id}`}
                    unlocked
                    rarity="n"
                    viewed={viewed}
                    markViewed={markViewed}
                  >
                    <RarityFrame
                      rarity="n"
                      className="h-full"
                      contentClassName="flex min-h-48 flex-col justify-between gap-6 p-5 sm:p-6"
                    >
                      <blockquote className="text-ink-2 text-lg leading-relaxed font-medium break-words">
                        {deskText(message)}
                      </blockquote>
                      <div className="flex justify-end">
                        <span
                          aria-label={`${message.likes + (liked ? 1 : 0)} 个赞${liked ? "，你已赞过" : ""}`}
                          className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm tabular-nums ${liked ? "bg-green/10 text-ink-2" : "bg-paper text-ink-3"}`}
                        >
                          <span aria-hidden className={liked ? "font-bold" : ""}>
                            +1
                          </span>
                          <span aria-hidden>{message.likes + (liked ? 1 : 0)}</span>
                        </span>
                      </div>
                    </RarityFrame>
                  </Reveal>
                );
              })}
            </ul>
          )}
        </Tabs.Panel>
      </Tabs.Root>
    </main>
  );
}
