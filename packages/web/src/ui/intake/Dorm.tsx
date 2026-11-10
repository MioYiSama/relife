import { Button as BaseButton } from "@base-ui/react/button";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { NAMES } from "@/content/names";
import { NPCS } from "@/content/npcs";
import { NPC_ART, SCENES } from "@/content/scenes";
import { choiceViews } from "@/game/engine";
import { sfx } from "@/lib/sfx";
import { useGame } from "@/store/game";
import { Button, EffectChips, Sticker, useHotkeys } from "@/ui/primitives";

import { IntakeFrame, stickerSpring } from "./shared";

export function Dorm() {
  const run = useGame((state) => state.run);
  const dispatch = useGame((state) => state.dispatch);
  const reduced = useReducedMotion();
  const [introduced, setIntroduced] = useState(0);
  const [name, setName] = useState(() => run?.name ?? "");
  const [bed, setBed] = useState<number | null>(null);
  const submitting = useRef(false);
  const roommateCount = run?.roommates.length ?? 0;
  const choices = run?.event?.def.id === "ms_checkin" ? choiceViews(run) : [];

  useEffect(() => {
    if (reduced) {
      setIntroduced(roommateCount);
      return;
    }
    if (introduced >= roommateCount) return;
    const timer = window.setTimeout(
      () => {
        setIntroduced((current) => current + 1);
        sfx("place");
      },
      introduced === 0 ? 300 : 700,
    );
    return () => window.clearTimeout(timer);
  }, [introduced, roommateCount, reduced]);
  function changeName(next: string) {
    const limited = Array.from(next).slice(0, 6).join("");
    setName(limited);
    if (limited.trim()) dispatch({ t: "setName", name: limited });
  }
  function rollName() {
    const index = NAMES.indexOf(name.trim());
    changeName(NAMES[(index + 1) % NAMES.length]!);
  }
  function selectBed(index: number) {
    if (!choices.some((choice) => choice.index === index && choice.available) || submitting.current)
      return;
    setBed(index);
    sfx("tap");
  }
  function confirm() {
    if (
      !run ||
      run.phase !== "dorm" ||
      bed === null ||
      !name.trim() ||
      introduced < roommateCount ||
      submitting.current ||
      !choices.some((choice) => choice.index === bed && choice.available)
    )
      return;
    submitting.current = true;
    dispatch({ t: "setName", name: name.trim() });
    dispatch({ t: "choose", index: bed });
    const current = useGame.getState().run;
    if (current?.phase === "outcome" && current.event?.def.id === "ms_checkin") {
      sfx("page");
      dispatch({ t: "ack" });
    } else submitting.current = false;
  }
  useHotkeys(
    { "1": () => selectBed(0), "2": () => selectBed(1), "3": () => selectBed(2), Enter: confirm },
    run?.phase === "dorm",
  );
  if (!run || run.phase !== "dorm") return null;

  return (
    <IntakeFrame title="四张床，新的学期" className="intake-dorm-screen">
      <div className="intake-dorm-arrival">
        <div className="intake-dorm-art" style={{ backgroundColor: SCENES.dorm.color }}>
          <img src={SCENES.dorm.src} alt="上床下桌的四人宿舍，窗前晾着衣服" fetchPriority="high" />
        </div>
        <div className="intake-roommates" aria-label="你的室友" aria-live="polite">
          {run.roommates.map((id, index) => {
            const npc = NPCS[id];
            const visible = index < introduced;
            return (
              <motion.div
                key={id}
                className="intake-roommate"
                initial={false}
                animate={
                  visible
                    ? { opacity: 1, scale: 1, y: 0 }
                    : { opacity: 0, scale: reduced ? 1 : 0.65, y: reduced ? 0 : 15 }
                }
                transition={reduced ? { duration: 0.1 } : stickerSpring}
                aria-hidden={!visible}
              >
                <div className="intake-roommate-avatar">
                  <img src={NPC_ART[id]} alt="" />
                  <Sticker id={npc.sticker} size={25} className="absolute -right-1 -bottom-1" />
                </div>
                <div className="min-w-0">
                  <h2 className="mb-1 font-semibold">{npc.name}</h2>
                  <p className="text-ink-2 text-sm leading-relaxed">{npc.intro}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
      <form
        className="intake-dorm-form"
        onSubmit={(event) => {
          event.preventDefault();
          confirm();
        }}
      >
        <div className="intake-name-field">
          <label htmlFor="intake-name" className="font-semibold">
            你叫什么？
          </label>
          <div className="intake-name-controls">
            <input
              id="intake-name"
              name="name"
              autoComplete="off"
              value={name}
              onChange={(event) => changeName(event.target.value)}
              aria-label="名字，最多六个字"
              required
            />
            <Button type="button" aria-label="换一个名字" onClick={rollName}>
              <Sticker id="game-die" size={24} />
            </Button>
          </div>
        </div>
        <fieldset className="min-w-0">
          <legend className="mb-3 font-semibold">把行李放哪儿？</legend>
          <div className="intake-bed-grid">
            {choices.map((choice) => (
              <BaseButton
                key={choice.index}
                type="button"
                className="intake-bed intake-choice"
                disabled={!choice.available}
                aria-pressed={bed === choice.index}
                onClick={() => selectBed(choice.index)}
              >
                <span>{choice.label}</span>
                <EffectChips
                  deltas={run.event!.def.choices[choice.index]!.ok.effects.flatMap((effect) =>
                    "attr" in effect ? [{ key: effect.attr, value: effect.add }] : [],
                  )}
                />
              </BaseButton>
            ))}
          </div>
        </fieldset>
        <div className="intake-footer">
          <Button
            type="submit"
            variant="primary"
            disabled={bed === null || !name.trim() || introduced < roommateCount}
          >
            放好行李，入学
          </Button>
        </div>
      </form>
    </IntakeFrame>
  );
}
