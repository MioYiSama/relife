import { EVENTS, EVENT_BY_ID } from "../content";
import { CLUBS } from "../content/clubs";
import { ENDINGS } from "../content/endings";
import { CALLBACK_MARKS } from "../content/events/callback";
import { getRetakeEvent } from "../content/events/crisis";
import { getTrackMilestone, getFirstResultText } from "../content/events/milestone";
import { MAJORS } from "../content/majors";
import { NPCS } from "../content/npcs";
import { BALANCE, clamp, gpa } from "./balance";
import { matches } from "./cond";
import { applyEffects, count } from "./effects";
import { mods, hasMod, mulMod } from "./mods";
import { random, shuffle, weighted } from "./rng";
import { rollTrackResult, trackTier } from "./track";
import type { ChoiceDef, ChoiceView, ClubId, EventDef, NpcId, RunState, TrackId } from "./types";
export function checkProbability(s: RunState, c: ChoiceDef): number | undefined {
  if (c.check) {
    let p =
      BALANCE.checks.base +
      (s.attrs[c.check.attr] - c.check.dc) * BALANCE.checks.slope +
      s.luck * BALANCE.checks.luck;
    for (const m of mods(s))
      if (m.k === "checkBonus" && (!m.attr || m.attr === c.check.attr)) p += m.add;
    return clamp(p, BALANCE.checks.min, BALANCE.checks.max);
  }
  if (c.chance !== undefined) return clamp(c.chance + s.luck * BALANCE.checks.chanceLuck, 0, 1);
  return undefined;
}
export function choiceViews(s: RunState): ChoiceView[] {
  return (
    s.event?.def.choices.map((c, index) => {
      const p = checkProbability(s, c);
      return {
        index,
        label: c.label,
        available: matches(s, c.when) && (!c.cost || s.money >= c.cost),
        ...(p === undefined
          ? {}
          : { prob: Math.round(p / BALANCE.checks.round) * BALANCE.checks.round }),
        ...(c.cost === undefined ? {} : { cost: c.cost }),
      };
    }) ?? []
  );
}
export function milestone(s: RunState, id: string): EventDef {
  let e = structuredClone(EVENT_BY_ID[id]!);
  if (id === "rare_senior_kept") e = seniorKept(s, e);
  if (["ms_midway", "ms_sprint", "ms_result"].includes(id)) {
    if (id === "ms_result" && s.trackTier === null) rollTrackResult(s);
    e = getTrackMilestone(
      id as "ms_midway" | "ms_sprint" | "ms_result",
      s.track ?? "none",
      trackTier(s),
    );
  }
  if (id === "ms_clubs") {
    const offered = shuffle(s, "events", Object.keys(CLUBS) as ClubId[]).slice(
      0,
      BALANCE.events.clubOffers,
    );
    s.flags.club_offers = true;
    s.counters.club_offer_count = offered.length;
    offered.forEach((c) => (s.flags["club_offer_" + c] = true));
    e.choices = offered.map((c) => ({
      label: CLUBS[c].name,
      ok: { text: [CLUBS[c].pitch], effects: [{ joinClub: c }] },
    }));
  }
  if (id === "ms_first_result") e.text = getFirstResultText(s.gpaBySem[0] ?? 0);
  if (id === "ms_transfer") {
    const majors = shuffle(
      s,
      "events",
      (Object.keys(MAJORS) as (keyof typeof MAJORS)[]).filter((x) => x !== s.majorId),
    ).slice(0, 2);
    e.choices = [
      {
        label: "留下继续读",
        sayNo: true,
        ok: {
          text: ["你把申请表折回书里。先把眼前的课读明白，也不算原地踏步。"],
          effects: [{ stress: -3 }],
        },
      },
      ...majors.map((major) => ({
        label: "转入" + MAJORS[major].name,
        when: { stat: "gpa", gte: BALANCE.events.transferGpa } as const,
        ok: {
          text: ["教务系统里的专业变了，课程表也得从头认识。你给新的同学群发了一句问好。"],
          effects: [{ setMajor: major }],
        },
      })),
    ];
  }
  if (id === "ms_track" || id === "ms_recheck") {
    const ids: TrackId[] = ["baoyan", "kaoyan", "job", "gongwu", "abroad", "startup", "none"];
    e.choices = ids.map((t) => ({
      label: (
        {
          baoyan: "准备保研",
          kaoyan: "准备考研",
          job: "准备就业",
          gongwu: "准备考公",
          abroad: "准备留学",
          startup: "尝试创业",
          none: "再看看",
        } as const
      )[t],
      ok: {
        text: ["你在表格里填下这一项。决定不是保证书，但至少今天知道该往哪边走。"],
        effects: [{ setTrack: t }],
      },
    }));
    if (id === "ms_recheck")
      e.choices.unshift({
        label: "继续原方向",
        ok: {
          text: ["你没有换掉那张贴在桌边的计划。把剩下的时间花在已经开始的事上。"],
          effects: [],
        },
      });
  }
  if (id === "ms_contest")
    e.choices = s.roommates.map((npc) => ({
      label: "和" + NPCS[npc].name + "组队",
      check: {
        attr: s.attrs.xueshi >= s.attrs.linggan ? "xueshi" : "linggan",
        dc: BALANCE.milestones.contestDc,
      },
      ok: {
        text: ["最后一次运行终于不报错了。你们把奖金通知截进宿舍群，连夜宵地址都选好了。"],
        effects: [{ flag: "contest_win" }, { npc, add: 8 }],
      },
      fail: {
        text: ["作品停在展示前的最后一步。你们收好文件，至少下一次不必从空白文档开始。"],
        effects: [{ stress: 5 }, { npc, add: 3 }],
      },
    }));
  if (id === "ms_farewell") {
    const best = [...s.roommates].sort((a, b) => s.npcs[b].affinity - s.npcs[a].affinity)[0]!;
    e.choices = e.choices.filter(
      (c) =>
        !c.ok.effects.some((x) => "flag" in x && x.flag === "farewell_dinner") ||
        s.npcs[best].affinity >= BALANCE.milestones.farewellAffinity,
    );
  }
  if (id === "crisis_retake") e = getRetakeEvent(s.sem, MAJORS[s.majorId].difficulty);
  if (e.pool === "crisis" && s.seen.includes(id) && e.again) e.text = [...e.again];
  return e;
}
function eligible(s: RunState, e: EventDef): boolean {
  if (
    !matches(s, e.when) ||
    (e.once !== false && s.seen.includes(e.id)) ||
    !e.choices.some((c) => matches(s, c.when) && (!c.cost || s.money >= c.cost))
  )
    return false;
  if (e.pool === "arc" && e.arc && e.beat) {
    const n = s.npcs[e.arc as NpcId];
    if (
      !n ||
      !n.met ||
      n.beat !== e.beat - 1 ||
      n.affinity < BALANCE.events.arcAffinity[e.beat - 1]! ||
      n.lastArcSem === s.sem
    )
      return false;
  }
  if (e.pool === "club" && e.arc && e.beat) {
    const c = s.clubs.find((c) => c.id === e.arc);
    if (!c || c.beat !== e.beat - 1 || s.flags["club_sem_" + e.arc + "_" + s.sem]) return false;
  }
  if (e.pool === "daily" && e.scene && s.flags["last_daily_" + e.scene]) return false;
  return true;
}
/** Pools a free pick can draw from, in a fixed order so the weighted draw is stable. */
const FREE_POOLS = ["arc", "track", "club", "major", "daily", "rare"] as const;

function tagWeight(s: RunState, e: EventDef): number {
  return (
    (e.weight ?? 1) * (e.tags?.some((t) => s.flags["played_" + t]) ? BALANCE.events.tagMul : 1)
  );
}
function poolWeight(s: RunState, pool: (typeof FREE_POOLS)[number]): number {
  return BALANCE.events.pool[pool] * (pool === "rare" ? mulMod(s, "rareMul") : 1);
}
/** Consume one due entry; fixed milestones keep precedence in the normal picker. */
export function takeDueForcedEvent(s: RunState): EventDef | undefined {
  s.forcedQueue.sort((a, b) => a.due.sem * 3 + a.due.turn - (b.due.sem * 3 + b.due.turn));
  const due = s.forcedQueue.findIndex((x) => x.due.sem * 3 + x.due.turn <= s.sem * 3 + s.turn);
  if (due < 0) return undefined;
  const [q] = s.forcedQueue.splice(due, 1);
  return milestone(s, q!.id);
}
function seniorKept(s: RunState, event: EventDef): EventDef {
  const last = s.meta.lastRun;
  if (!last) throw new Error("Senior follow-up requires the captured previous run");
  event.choices[1]!.ok.effects.unshift({ removeCard: last.topCardId });
  return event;
}
/** A cached attachment is valid only while its recorded thread remains unsettled. */
export function availableCallback(s: RunState, id: string) {
  const entry = CALLBACK_MARKS.find((entry) => entry.id === id);
  if (!entry || s.seen.includes(entry.callbackId)) return undefined;
  return s.marks.some((mark) => mark.id === id && s.sem - mark.sem >= BALANCE.callbacks.aiDelay)
    ? entry
    : undefined;
}
export function pickEvent(s: RunState): void {
  let e: EventDef | undefined;
  const schedule: Record<string, string> = {
    "0:0": "ms_junxun",
    "0:1": "ms_clubs",
    "2:0": "ms_cet",
    "3:0": "ms_contest",
    "5:0": "ms_midway",
    "6:2": "ms_sprint",
    "7:0": "ms_result",
    "7:1": "ms_thesis",
    "7:2": "ms_farewell",
  };
  const fixed = schedule[s.sem + ":" + s.turn];
  if (fixed) e = milestone(s, fixed);
  if (!e && s.sem === 0 && s.turn === 2 && s.meta.lastRun) {
    const last = s.meta.lastRun;
    e = {
      id: "rare_senior",
      kind: "scene",
      pool: "rare",
      title: "上一届的名字",
      scene: "library",
      sticker: "books",
      text: [
        `你翻开桌上的旧书，夹页里掉出一张借书单。值班的同学看了看名字，说上一届有个${MAJORS[last.majorId].name}的${last.name}，听说后来${ENDINGS[last.endingId].phrase}。纸角卷着，背面留着一份抄得很整齐的安排，刚好能塞进你的课表。`,
      ],
      choices: [
        {
          label: "收好这份安排",
          ok: {
            text: ["你把旧纸抚平，夹在自己的本子里。某个陌生人的一周，成了你这周的新选项。"],
            effects: [
              { addCard: last.topCardId },
              { flag: "senior_kept" },
              { queue: "rare_senior_kept", delay: BALANCE.events.senior.delay },
            ],
          },
        },
        {
          label: "放回去，走自己的",
          sayNo: true,
          ok: {
            text: [
              "你把借书单放回夹页，合上书。晚上的安排还空着，你打算去看看自己一直没去过的地方。",
            ],
            effects: [
              { luck: BALANCE.events.senior.declineLuck },
              { attr: "yueli", add: BALANCE.events.senior.declineYueli },
              { flag: "senior_declined" },
              { queue: "rare_senior_declined", delay: BALANCE.events.senior.delay },
            ],
          },
        },
      ],
    };
  }
  if (!e) e = takeDueForcedEvent(s);
  if (!e) {
    const candidates = EVENTS.filter(
      (x) => !["milestone", "crisis", "ping"].includes(x.pool) && eligible(s, x),
    );
    const arcs = candidates.filter((x) => x.pool === "arc");
    const arcThisSem = Object.values(s.npcs).some((n) => n.lastArcSem === s.sem);
    if (arcs.length && !arcThisSem) {
      // 一学期一次走心: the first free pick with an eligible arc beat plays one.
      e = weighted(
        s,
        "events",
        arcs,
        (x) => tagWeight(s, x) * Math.max(1, s.npcs[x.arc as NpcId].affinity),
      );
    } else {
      const pool = candidates.length
        ? candidates
        : EVENTS.filter(
            (x) =>
              x.pool === "daily" &&
              matches(s, x.when) &&
              (x.once !== true || !s.seen.includes(x.id)),
          );
      const pools = FREE_POOLS.filter((p) => pool.some((x) => x.pool === p));
      const chosen = weighted(s, "events", pools, (p) => poolWeight(s, p));
      e = weighted(
        s,
        "events",
        pool.filter((x) => x.pool === chosen),
        (x) => tagWeight(s, x),
      );
      // Both draws above always happen, so AI content never shifts the events stream.
      const ai = s.ai[s.sem];
      const callback = ai?.callbackMarkId ? availableCallback(s, ai.callbackMarkId) : undefined;
      if (
        chosen === "daily" &&
        s.sem >= 1 &&
        s.sem <= 6 &&
        s.aiEnabled &&
        ai?.scene &&
        !ai.usedScene &&
        (ai.callbackMarkId === undefined || callback !== undefined)
      ) {
        e = ai.scene;
        ai.usedScene = true;
        if (callback) s.seen.push(callback.callbackId);
      }
    }
  }
  s.event = { def: e! };
  s.phase = "event";
}
export function pickPing(s: RunState): boolean {
  const ai = s.ai[s.sem];
  let e: EventDef | undefined;
  if (random(s, "events") < BALANCE.events.pingChance) {
    const pool = EVENTS.filter((e) => e.pool === "ping" && eligible(s, e));
    if (pool.length) e = weighted(s, "events", pool, (x) => tagWeight(s, x));
  }
  if (s.sem >= 1 && s.aiEnabled && ai?.ping && !ai.usedPing) {
    e = ai.ping;
    ai.usedPing = true;
  }
  if (!e) return false;
  s.event = { def: e };
  s.phase = "ping";
  return true;
}
export function resolveChoice(s: RunState, index: number): boolean {
  const active = s.event;
  if (!active) return false;
  const c = active.def.choices[index];
  if (!c || !choiceViews(s)[index]?.available) return false;
  const p = checkProbability(s, c);
  const ok = p === undefined || random(s, "checks") < p;
  const outcome = ok ? c.ok : c.fail!;
  if (!outcome) return false;
  let previouslySet = 0;
  for (let i = 0; i < CALLBACK_MARKS.length; i++)
    if (s.flags[CALLBACK_MARKS[i]!.id]) previouslySet |= 1 << i;
  const deltas = applyEffects(s, [...(c.cost ? [{ money: -c.cost }] : []), ...outcome.effects]);
  for (let i = 0; i < CALLBACK_MARKS.length; i++) {
    const entry = CALLBACK_MARKS[i]!;
    if (
      !(previouslySet & (1 << i)) &&
      s.flags[entry.id] &&
      !s.marks.some((mark) => mark.id === entry.id)
    )
      s.marks.push({ id: entry.id, sem: s.sem, line: entry.line });
  }
  if (c.sayNo) s.flags.said_no = true;
  if (c.check && p !== undefined) {
    count(s, ok ? "checksWon" : "checksLost");
    if (ok && p < BALANCE.checks.low) count(s, "lowWins");
    if (!ok && p > BALANCE.checks.high) count(s, "highLosses");
    if (ok && (!s.closestCheck || p < s.closestCheck.prob))
      s.closestCheck = { prob: p, label: c.label };
  }
  s.seen.push(active.def.id);
  if (active.def.pool === "daily") {
    for (const k of Object.keys(s.flags)) if (k.startsWith("last_daily_")) delete s.flags[k];
    if (active.def.scene) s.flags["last_daily_" + active.def.scene] = true;
  }
  if (active.def.pool === "arc" && active.def.arc && active.def.beat) {
    const id = active.def.arc as NpcId;
    s.npcs[id].beat = active.def.beat;
    s.npcs[id].lastArcSem = s.sem;
    if ((id === "xinghe" || id === "xiazhi") && active.def.beat === 2 && !s.crush) {
      s.crush = id;
      s.flags["crush_" + id] = true;
    }
  }
  if (active.def.pool === "club" && active.def.arc && active.def.beat) {
    const club = s.clubs.find((c) => c.id === active.def.arc);
    if (club) club.beat = active.def.beat;
    s.flags["club_sem_" + active.def.arc + "_" + s.sem] = true;
  }
  if (active.def.id === "ms_contest" && ok)
    deltas.push(...applyEffects(s, [{ money: BALANCE.events.contestMoney }]));
  if (active.def.id === "ms_checkin" && !s.flags.checkin_done) {
    s.flags.checkin_done = true;
    s.deck.push("nighttalk");
  }
  if (
    active.def.id === "rare_deja_vu_1" ||
    active.def.id === "rare_deja_vu_2" ||
    active.def.id === "rare_deja_vu_3"
  )
    s.flags[active.def.id.replace("rare_", "")] = true;
  active.picked = index;
  active.result = {
    ok,
    prob: p,
    text: outcome.text,
    deltas,
    canReroll: !ok && !!c.check && hasMod(s, "reroll") && !s.counters.rerollsUsed,
  };
  s.flags.event_was_ping = active.def.kind === "ping";
  s.flags.event_was_dorm = s.phase === "dorm";
  s.phase = "outcome";
  s.log.push({
    sem: s.sem,
    turn: s.turn,
    text: active.def.title,
    sticker: active.def.sticker ?? "books",
  });
  return true;
}
