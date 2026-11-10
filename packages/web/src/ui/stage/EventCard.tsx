import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

import { CARDS } from "@/content/cards";
import { CLUBS } from "@/content/clubs";
import { NPCS } from "@/content/npcs";
import { NPC_ART, SCENES } from "@/content/scenes";
import { choiceViews, fill } from "@/game/engine";
import type { ActiveEvent, ClubId, RunState } from "@/game/types";
import { sfx } from "@/lib/sfx";
import { useGame } from "@/store/game";
import { Button, CheckRing, EffectChips, Sticker, TypeText, useHotkeys } from "@/ui/primitives";

import "./narrative.css";

function OutcomeBody({ active, run }: { active: ActiveEvent; run: RunState }) {
  const dispatch = useGame((state) => state.dispatch);
  const reduced = useReducedMotion();
  const result = active.result!;
  const [revealed, setRevealed] = useState(result.prob === undefined || Boolean(reduced));
  const [read, setRead] = useState(false);
  useEffect(() => {
    if (result.prob === undefined) return;
    const timer = window.setTimeout(
      () => {
        setRevealed(true);
        sfx(result.ok ? "win" : "lose");
      },
      reduced ? 0 : 650,
    );
    return () => window.clearTimeout(timer);
  }, [result.prob, result.ok, reduced]);

  return (
    <div className="narrative-outcome">
      {result.prob !== undefined && (
        <div className="narrative-check" role="status">
          <CheckRing
            prob={result.prob}
            spinning={!revealed}
            result={revealed ? result.ok : undefined}
            size={60}
          />
          {revealed && <strong>{result.ok ? "成功" : "没能成功"}</strong>}
        </div>
      )}
      {revealed && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: reduced ? 0 : 0.25 }}
        >
          {active.picked !== undefined && (
            <p className="narrative-picked">
              {fill(active.def.choices[active.picked]!.label, run)}
            </p>
          )}
          <TypeText
            className="min-h-11"
            text={result.text.map((line) => fill(line, run)).join("\n\n")}
            onComplete={() => setRead(true)}
          />
          {read && (
            <motion.div
              className="narrative-effects"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <EffectChips deltas={result.deltas} />
            </motion.div>
          )}
          <div className="narrative-actions">
            {result.canReroll && (
              <Button onClick={() => dispatch({ t: "reroll" })}>再试一次</Button>
            )}
            <Button variant="primary" data-primary onClick={() => dispatch({ t: "ack" })}>
              继续
            </Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}

function EventScene({ run, active }: { run: RunState; active: ActiveEvent }) {
  const dispatch = useGame((state) => state.dispatch);
  const reduced = useReducedMotion();
  const [loaded, setLoaded] = useState(false);
  const [selected, setSelected] = useState<ClubId[]>([]);
  const { def } = active;
  const scene = SCENES[def.scene ?? (def.kind === "ping" ? "phone" : "dorm")];
  const outcome = run.phase === "outcome" && Boolean(active.result);
  const views = choiceViews(run);
  const clubs = def.special === "clubs";
  const offers = def.choices.flatMap((choice) => {
    const effect = choice.ok.effects.find((item) => "joinClub" in item);
    return effect && "joinClub" in effect ? [effect.joinClub] : [];
  });
  const select = (index: number) => {
    if (outcome || !views[index]?.available) return;
    if (clubs) {
      const id = offers[index];
      if (!id) return;
      setSelected((current) =>
        current.includes(id)
          ? current.filter((club) => club !== id)
          : current.length < 2
            ? [...current, id]
            : current,
      );
    } else dispatch({ t: "choose", index });
  };
  useHotkeys(
    Object.fromEntries(
      views.map((choice) => [String(choice.index + 1), () => select(choice.index)]),
    ),
    !outcome,
  );

  return (
    <article
      className={`narrative-card${def.night ? " narrative-night" : ""}`}
      aria-labelledby="narrative-event-title"
    >
      <div className="narrative-scene" style={{ backgroundColor: scene.color }}>
        <motion.img
          key={scene.src}
          src={scene.src}
          alt=""
          className="narrative-scene-image"
          initial={{ opacity: 0 }}
          animate={{ opacity: loaded ? 1 : 0 }}
          transition={{ duration: reduced ? 0 : 0.4 }}
          onLoad={() => setLoaded(true)}
        />
        {!loaded && <Sticker id={scene.sticker} size={72} className="narrative-scene-mark" />}
        {def.ai && <Sticker id="sparkles" size={32} className="narrative-ai" label="即兴剧情" />}
        {def.speaker && (
          <motion.div
            className="narrative-speaker"
            initial={reduced ? false : { scale: 0.7, rotate: -8 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 28 }}
          >
            <img src={NPC_ART[def.speaker]} alt={NPCS[def.speaker].name} />
          </motion.div>
        )}
      </div>
      <div className={`narrative-content${def.speaker ? " narrative-with-speaker" : ""}`}>
        <h2 id="narrative-event-title">{fill(def.title, run)}</h2>
        {outcome ? (
          <>
            {clubs && selected.length > 0 && (
              <div
                className="relative mb-6 flex h-20 items-center justify-end gap-2 overflow-hidden"
                aria-label={`牌库增加 ${selected.length * 2} 张，剩余 ${run.deck.length} 张`}
              >
                {selected
                  .flatMap((id) => CLUBS[id].cards)
                  .map((id, index) => (
                    <motion.span
                      key={id}
                      className="border-hairline bg-paper absolute right-14 flex h-16 w-12 items-center justify-center rounded-md border"
                      initial={reduced ? { opacity: 0 } : { x: -220 - index * 35, y: -10 }}
                      animate={{ x: 0, y: 0, opacity: [1, 1, 0] }}
                      transition={{
                        duration: reduced ? 0 : 0.65,
                        delay: reduced ? 0 : index * 0.12,
                      }}
                    >
                      <Sticker id={CARDS[id].sticker} size={30} />
                    </motion.span>
                  ))}
                <span className="border-hairline bg-paper shadow-soft relative flex h-16 w-10 items-center justify-center rounded-md border font-semibold tabular-nums">
                  {run.deck.length}
                </span>
              </div>
            )}
            <OutcomeBody
              key={`${active.picked}-${active.result!.ok}-${run.counters.rerollsUsed ?? 0}`}
              active={active}
              run={run}
            />
          </>
        ) : (
          <>
            <TypeText
              className="min-h-11"
              text={def.text.map((line) => fill(line, run)).join("\n\n")}
            />
            <div className="narrative-choices">
              {views.map((choice) => {
                const club = clubs && offers[choice.index] ? CLUBS[offers[choice.index]!] : null;
                const chosen = Boolean(club && selected.includes(club.id));
                return (
                  <Button
                    key={choice.index}
                    className="narrative-choice"
                    aria-pressed={clubs ? chosen : undefined}
                    disabled={!choice.available || Boolean(club && !chosen && selected.length >= 2)}
                    onClick={() => select(choice.index)}
                  >
                    {club && <Sticker id={club.sticker} size={32} />}
                    <span className="narrative-choice-label">{fill(choice.label, run)}</span>
                    {choice.cost !== undefined && choice.cost > 0 && (
                      <span className="narrative-cost">
                        <Sticker id="money-bag" size={20} />−{choice.cost}
                      </span>
                    )}
                    {choice.prob !== undefined && <CheckRing prob={choice.prob} />}
                    {chosen && <Sticker id="check-mark-button" size={24} />}
                  </Button>
                );
              })}
            </div>
            {clubs && (
              <div className="narrative-actions">
                <Button
                  variant="primary"
                  data-primary
                  onClick={() => dispatch({ t: "joinClubs", ids: selected })}
                >
                  {selected.length ? `加入这 ${selected.length} 个社团` : "先不加入"}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </article>
  );
}

export function EventCard() {
  const run = useGame((state) => state.run);
  if (!run?.event) return null;
  return (
    <EventScene
      key={`${run.runId}:${run.sem}:${run.turn}:${run.event.def.id}`}
      run={run}
      active={run.event}
    />
  );
}
