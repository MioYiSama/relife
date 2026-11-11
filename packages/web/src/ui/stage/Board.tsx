import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties } from "react";

import { CARDS } from "@/content/cards";
import { COMBOS } from "@/content/combos";
import { NPCS } from "@/content/npcs";
import { BALANCE, SLOTS } from "@/game/balance";
import { canCommit, cardPreview, comboPreview, placeTargets } from "@/game/engine";
import type { CardDef, CardTag, ResolveStep, RunState, SlotId, StickerId } from "@/game/types";
import { sfx } from "@/lib/sfx";
import { useGame } from "@/store/game";
import { Button, EffectChips, STAT_VISUALS, Sticker, Tooltip, useHotkeys } from "@/ui/primitives";

import "./board.css";

const SLOT_NAMES: Record<SlotId, string> = {
  zao8: "早八",
  am: "上午",
  pm: "下午",
  eve: "晚上",
  night: "深夜",
  weekend: "周末",
};
const PROMISE_TAGS: Record<CardTag, { name: string; sticker: StickerId }> = {
  study: { name: "学习", sticker: "books" },
  rest: { name: "休息", sticker: "bed" },
  sport: { name: "运动", sticker: "running-shoe" },
  eat: { name: "吃饭", sticker: "cooked-rice" },
  phone: { name: "手机", sticker: "mobile-phone" },
  game: { name: "游戏", sticker: "video-game" },
  fun: { name: "放松", sticker: "shopping-bags" },
  work: { name: "打工", sticker: "page-facing-up" },
  social: { name: "社交", sticker: "shopping-bags" },
  club: { name: "社团", sticker: "guitar" },
  track: { name: "方向", sticker: "memo" },
  date: { name: "约会", sticker: "love-letter" },
};
const CARD_SPRING = { type: "spring", stiffness: 380, damping: 32 } as const;
const blockName = { junxun: "军训", biyeshe: "毕设", tangping: "躺平" } as const;
const blockSticker = { junxun: "military-helmet", biyeshe: "memo", tangping: "bed" } as const;

function cardColor(card: CardDef): string {
  const attr = card.effects.find((effect) => "attr" in effect && effect.add > 0);
  if (attr && "attr" in attr) return STAT_VISUALS[attr.attr].color;
  return card.effects.some((effect) => "money" in effect && effect.money > 0)
    ? STAT_VISUALS.money.color
    : STAT_VISUALS.stress.color;
}

function cardIdentity(run: RunState, hand: number, card: CardDef): string {
  return `activity-${run.runId}-${run.sem}-${run.turn}-${hand}-${card.id}`;
}

function ActivityFace({ card, run, slot }: { card: CardDef; run: RunState; slot?: SlotId }) {
  return (
    <>
      <Sticker id={card.sticker} size={48} />
      <strong className="week-card-name">{card.name}</strong>
      <EffectChips deltas={cardPreview(run, card.id, slot)} className="week-effects" />
      {card.effects.some((effect) => "chance" in effect) && (
        <span className="week-chance">
          <Sticker id="game-die" size={18} />
          {card.effects
            .filter((effect) => "chance" in effect)
            .map((effect) => ("chance" in effect ? `${Math.round(effect.chance * 100)}%` : ""))
            .join(" / ")}
        </span>
      )}
    </>
  );
}

interface TimetableProps {
  run: RunState;
  selected?: number | null;
  hovered?: number | null;
  onPlace?: (hand: number, slot: SlotId) => void;
  active?: ResolveStep;
  interactive?: boolean;
}

/** Both stages use the same six cells, so placement and playback never change geometry. */
export function Timetable({
  run,
  selected = null,
  hovered = null,
  onPlace,
  active,
  interactive = false,
}: TimetableProps) {
  const dispatch = useGame((state) => state.dispatch);
  const reduced = useReducedMotion();
  const targets = selected === null ? [] : placeTargets(run, selected);
  const preview = hovered ?? selected;
  const previewTargets = preview === null ? [] : placeTargets(run, preview);
  const previewId = preview === null ? null : run.hand[preview];
  const previewCard = previewId ? CARDS[previewId] : null;
  return (
    <div className="week-timetable">
      {SLOTS.map((slot) => {
        const cell = run.board[slot];
        const card = cell.card ? CARDS[cell.card] : null;
        const fit = !!(previewCard?.fit?.includes(slot) && previewTargets.includes(slot));
        const comboId =
          interactive && selected !== null && targets.includes(slot)
            ? comboPreview(run, selected, slot)[0]
            : undefined;
        const combo = comboId ? COMBOS[comboId] : null;
        const target =
          interactive && selected !== null && targets.includes(slot) ? (
            <button
              type="button"
              className="week-empty-target"
              aria-label={`放到${SLOT_NAMES[slot]}${combo ? `，${combo.name}` : ""}`}
              onClick={() => onPlace?.(selected, slot)}
            />
          ) : null;
        const lit = active?.slot === slot;
        const style = {
          "--week-fit": previewCard
            ? cardColor(previewCard)
            : card
              ? cardColor(card)
              : STAT_VISUALS.xueshi.color,
        } as CSSProperties;
        return (
          <motion.div
            key={slot}
            className={`week-slot ${!cell.block && !card && (!cell.class || cell.class.skipped) ? "is-empty" : ""} ${cell.class?.skipped ? "is-torn" : ""} ${fit ? "is-fit" : ""} ${previewTargets.includes(slot) ? "is-target" : ""} ${lit ? "is-active" : ""}`}
            style={style}
            data-slot={slot}
            data-resolve-slot={slot}
            animate={reduced || !lit || !active?.caught ? { x: 0 } : { x: [0, -5, 5, -4, 3, 0] }}
            transition={{ duration: 0.3 }}
          >
            <span className="week-slot-name">{SLOT_NAMES[slot]}</span>
            {cell.class?.skipped && <span className="week-torn-trace" aria-hidden />}
            {cell.block ? (
              <div className="week-fixed">
                <Sticker id={blockSticker[cell.block]} size={44} />
                <strong>{blockName[cell.block]}</strong>
              </div>
            ) : card ? (
              <motion.button
                type="button"
                className={`week-activity week-placed ${card.fit?.includes(slot) ? "is-flavored" : ""}`}
                layoutId={
                  interactive ? cardIdentity(run, run.placedFrom[slot] ?? 0, card) : undefined
                }
                transition={reduced ? { duration: 0 } : CARD_SPRING}
                aria-label={`${SLOT_NAMES[slot]}，${card.name}${interactive ? "，收回手牌" : ""}`}
                disabled={!interactive}
                onClick={() => {
                  sfx("place");
                  dispatch({ t: "unplace", slot });
                }}
              >
                <ActivityFace card={card} run={run} slot={slot} />
              </motion.button>
            ) : cell.class && !cell.class.skipped ? (
              <motion.button
                type="button"
                layoutId={`class-${slot}`}
                className="week-class"
                disabled={!interactive}
                aria-label={`${SLOT_NAMES[slot]}，${cell.class.retake ? "重修" : "上课"}，翘掉这节课`}
                onClick={() => {
                  sfx("peel");
                  dispatch({ t: "skipClass", slot });
                }}
                transition={reduced ? { duration: 0 } : CARD_SPRING}
              >
                <Sticker id="books" size={40} />
                <strong>{cell.class.retake ? "重修" : "上课"}</strong>
                {cell.class.rollcall !== undefined && (
                  <Sticker id={cell.class.rollcall ? "megaphone" : "zzz"} size={20} />
                )}
              </motion.button>
            ) : combo && target ? (
              <Tooltip content={combo.text ? `${combo.name}：${combo.text}` : combo.name}>
                {target}
              </Tooltip>
            ) : (
              target
            )}
            {combo && (
              <span className="pointer-events-none absolute top-2 right-2 z-10">
                <Sticker id={combo.sticker} size={24} label={combo.name} />
              </span>
            )}
            {lit && active?.caught && (
              <motion.span
                className="week-megaphone"
                initial={reduced ? { opacity: 0 } : { scale: 0.2, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 500, damping: 28 }}
              >
                <Sticker id="megaphone" size={44} label="点到你了" />
              </motion.span>
            )}
            {lit && active?.asleep && (
              <span className="week-megaphone">
                <Sticker id="zzz" size={32} label="睡着也算出勤" />
              </span>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}

export function Board() {
  const run = useGame((state) => state.run);
  if (!run) return null;
  return <PlanningBoard key={`${run.runId}-${run.sem}-${run.turn}`} run={run} />;
}

function PlanningBoard({ run }: { run: RunState }) {
  const dispatch = useGame((state) => state.dispatch);
  const reduced = useReducedMotion();
  const [selected, setSelected] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [firstPlaced, setFirstPlaced] = useState(() => Object.keys(run.placedFrom).length > 0);
  const dragEndedAt = useRef(0);
  const dragging = useRef(false);
  const redrawCapacity = useRef(run.redrawsLeft);
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    const dismiss = (event: MouseEvent) => {
      if (dragging.current) return;
      // Unplacing can remove the clicked button before this document listener runs.
      const path = event.composedPath();
      if (
        section.current &&
        path.includes(section.current) &&
        path.some((node) => node instanceof Element && node.matches(".week-hand, [data-slot]"))
      )
        return;
      setSelected(null);
      setHovered(null);
    };
    document.addEventListener("click", dismiss);
    return () => document.removeEventListener("click", dismiss);
  }, []);
  function place(hand: number, slot?: SlotId) {
    const legal = placeTargets(run, hand);
    const target = slot ?? legal[0];
    if (!target || !legal.includes(target)) return;
    sfx("place");
    setFirstPlaced(true);
    setSelected(null);
    setHovered(null);
    dispatch({ t: "place", hand, slot: target });
  }
  function activate(hand: number) {
    if (!run.hand[hand]) return;
    if (selected === hand) place(hand);
    else setSelected(hand);
  }
  useHotkeys(
    {
      "1": () => activate(0),
      "2": () => activate(1),
      "3": () => activate(2),
      "4": () => activate(3),
      "5": () => activate(4),
      "6": () => activate(5),
      Escape: () => {
        setSelected(null);
        setHovered(null);
      },
    },
    run.phase === "plan",
  );
  const promise = run.phase === "plan" ? run.promise : null;
  const skipped = SLOTS.filter((slot) => run.board[slot].class?.skipped);
  const tutorial = run.sem === 0 && run.turn === 0 && !firstPlaced;
  return (
    <LayoutGroup id={`week-${run.runId}-${run.sem}-${run.turn}`}>
      <section ref={section} className="week-board" aria-label="本周课表">
        {promise && (
          <span
            className="week-promise"
            role="note"
            aria-label={`和${NPCS[promise.npc].name}约好${PROMISE_TAGS[promise.tag].name}`}
          >
            <Sticker id={PROMISE_TAGS[promise.tag].sticker} size={20} />
            {NPCS[promise.npc].name}
          </span>
        )}
        <Timetable run={run} selected={selected} hovered={hovered} onPlace={place} interactive />
        {skipped.length > 0 && (
          <div className="week-skipped">
            <span className="week-pile-caption">翘了</span>
            <div className="week-pile">
              {skipped.map((slot) => (
                <Tooltip key={slot} content={`恢复${SLOT_NAMES[slot]}的课`}>
                  <motion.button
                    type="button"
                    layoutId={`class-${slot}`}
                    className="week-peeled"
                    transition={reduced ? { duration: 0 } : CARD_SPRING}
                    aria-label={`恢复${SLOT_NAMES[slot]}的课`}
                    onClick={() => {
                      sfx("place");
                      if (run.board[slot].card) dispatch({ t: "unplace", slot });
                      dispatch({ t: "unskip", slot });
                    }}
                  >
                    <Sticker id="books" size={24} />
                    <span>{SLOT_NAMES[slot]}</span>
                  </motion.button>
                </Tooltip>
              ))}
            </div>
          </div>
        )}
        <div className={`week-hand-row ${run.hand.length === 3 ? "is-military" : ""}`}>
          <div className="week-hand" aria-label="手牌">
            {run.hand.map((id, index) => (
              <div className="week-hand-position" key={index}>
                {id && (
                  <motion.button
                    type="button"
                    className={`week-activity week-hand-card ${promise && CARDS[id].tags.includes(promise.tag) ? "is-promise" : ""} ${selected === index ? "is-selected" : ""}`}
                    layoutId={cardIdentity(run, index, CARDS[id])}
                    transition={reduced ? { duration: 0 } : CARD_SPRING}
                    drag
                    dragSnapToOrigin
                    dragMomentum={false}
                    whileDrag={{ zIndex: 50, scale: reduced ? 1 : 1.05 }}
                    onPointerEnter={() => setHovered(index)}
                    onPointerLeave={() => setHovered(null)}
                    onDragStart={() => {
                      dragging.current = true;
                      setSelected(index);
                    }}
                    onDragEnd={(event) => {
                      dragging.current = false;
                      dragEndedAt.current = Date.now();
                      const point = "changedTouches" in event ? event.changedTouches[0] : event;
                      const element = point
                        ? document
                            .elementsFromPoint(point.clientX, point.clientY)
                            .find(
                              (node) =>
                                node.hasAttribute("data-slot") || node.closest("[data-slot]"),
                            )
                        : undefined;
                      const slot = element?.closest<HTMLElement>("[data-slot]")?.dataset.slot as
                        | SlotId
                        | undefined;
                      if (slot) place(index, slot);
                      else setSelected(null);
                    }}
                    onClick={() => {
                      if (!dragging.current && Date.now() - dragEndedAt.current > 200)
                        activate(index);
                    }}
                    aria-label={`${index + 1}，${CARDS[id].name}，放入课表`}
                    aria-pressed={selected === index}
                  >
                    <ActivityFace card={CARDS[id]} run={run} />
                    {tutorial && index === 0 && (
                      <motion.span
                        className="week-tutorial-arrow"
                        aria-hidden
                        animate={reduced ? {} : { y: [0, -10, 0] }}
                        transition={{ repeat: Infinity, duration: 0.85 }}
                      >
                        <Sticker id="up-arrow" size={40} />
                      </motion.span>
                    )}
                  </motion.button>
                )}
              </div>
            ))}
          </div>
          <div className="week-deck" aria-label={`牌库剩余 ${run.deck.length} 张`}>
            <span aria-hidden>{run.deck.length}</span>
          </div>
        </div>
        <div className="week-actions">
          <Button
            disabled={run.redrawsLeft <= 0}
            onClick={() => {
              setSelected(null);
              setHovered(null);
              dispatch({ t: "redraw" });
            }}
          >
            换一手
            <span className="week-redraw-dots" aria-label={`剩余 ${run.redrawsLeft} 次`}>
              {Array.from(
                { length: Math.max(redrawCapacity.current, run.redrawsLeft) },
                (_, index) => (
                  <i key={index} className={index < run.redrawsLeft ? "is-available" : ""} />
                ),
              )}
            </span>
          </Button>
          <Button
            variant="primary"
            data-primary
            disabled={!canCommit(run)}
            onClick={() => dispatch({ t: "commitWeek" })}
          >
            过完这一周
          </Button>
        </div>
        <span className="sr-only">
          深夜放牌额外压力加 {BALANCE.board.nightStress}；空着压力减{" "}
          {Math.abs(BALANCE.board.nightRelief)}。
        </span>
      </section>
    </LayoutGroup>
  );
}
