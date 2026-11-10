import { ENDINGS } from "@/content/endings";

import { BALANCE, gpa } from "./balance";
import { regretDone } from "./regrets";
import { comboIds, titleIds } from "./titles";
import { trackTier } from "./track";
import type { Dossier, EndingId, MetaSnapshot, NpcId, RunState, Tier } from "./types";

/** C9 is deliberately ordered: exceptional lives precede every ordinary track result. */
function selectEnding(state: RunState, meta: MetaSnapshot, tier: Tier | null): EndingId {
  const f = state.flags;
  const a = state.attrs;
  const c = state.counters;
  const limits = BALANCE.outcomes.endings;
  if (meta.runs >= limits.loopRuns && f.deja_vu_3) return "loop_awake";
  if (f.lottery_win) return "lottery";
  if (f.dropout && f.startup_hit) return "dropout_founder";
  if (f.dropout) return "dropout_fail";
  if ((c.chufen ?? 0) >= limits.chufen || (c.failed ?? 0) >= limits.failed) return "expelled";
  if (f.defense_failed || (c.retakePending ?? 0) >= limits.retakes) return "delayed";
  if (f.paper_accepted && a.xueshi >= limits.paperAttr) return "paper_star";
  if (f.canteen_invest) return "canteen_partner";
  if (f.band_signed) return "band_debut";
  if (f.tryout_pass) return "esports_pro";
  if (f.viral && a.renyuan >= limits.viralAttr) return "influencer";
  if (f.manuscript_done) return "novelist";
  if (f.openmic && a.linggan >= limits.standupAttr) return "standup";
  if (f.game_jam && a.linggan >= limits.gameAttr) return "indie_dev";
  if (f.adopt_cat) return "cat_guardian";
  if (f.enlist) return "soldier";
  if (f.zhijiao_apply) return "teach_west";
  if (f.follow_love) return "follow_love";
  if (f.inherit) return "inherit";
  if (f.tangguo_shop) return "milk_tea";
  if (f.counselor_offer) return "counselor";
  if (state.track === "baoyan") {
    if (tier === "S" && state.npcs.laoqin.affinity >= limits.mentorAffinity) return "phd_direct";
    if (tier === "S") return "baoyan_top";
    if (tier === "A") return "baoyan_home";
    if (tier === "B") return "baoyan_edge";
    return "kaoyan_again";
  }
  if (state.track === "kaoyan") {
    if (tier === "S") return "kaoyan_top";
    if (tier === "A") return "kaoyan_ok";
    if (tier === "B") return "kaoyan_adjust";
    return "kaoyan_again";
  }
  if (state.majorId === "med" && (state.track === "job" || state.track === "none"))
    return "med_plus_one";
  if (state.track === "job") {
    if (state.majorId === "bio" && f.learned_code && (tier === "S" || tier === "A"))
      return "bio_to_code";
    if (tier === "S") return "offer_bigtech";
    if ((tier === "A" || tier === "B") && a.linggan >= limits.freelanceAttr && f.freelance_gig)
      return "freelance";
    if (tier === "A" && a.renyuan >= a.yueli) return "soe";
    if (tier === "A") return "offer_good";
    if (state.majorId === "civil" && (tier === "B" || tier === "F")) return "civil_run";
    if (tier === "B") return "offer_small";
    return "unemployed";
  }
  if (state.track === "gongwu") {
    if (tier === "S") return "gongwu_xuandiao";
    if (tier === "A") return "gongwu_ok";
    if (tier === "B") return "shiye";
    return "gongwu_again";
  }
  if (state.track === "abroad") {
    if (tier === "S") return "abroad_top";
    if (tier === "A") return "abroad_ok";
    if (tier === "B") return "abroad_water";
    if (state.luck <= limits.scamLuck) return "abroad_scam";
    return "gap_year";
  }
  if (state.track === "startup") {
    if (tier === "S") return "startup_funded";
    if (tier === "A") return "startup_alive";
    if (tier === "B") return "milk_tea";
    return "startup_debt";
  }
  if (state.track === "none" && (c.tag_rest ?? 0) >= limits.rest) return "lying_flat";
  if (state.track === "none" && a.yueli >= limits.lateAttr) return "late_bloomer";
  return "ordinary";
}

export function endingId(state: RunState, meta: MetaSnapshot = state.meta): EndingId {
  return selectEnding(state, meta, state.track && state.track !== "none" ? trackTier(state) : null);
}

export function evaluateEnding(state: RunState, meta: MetaSnapshot = state.meta): Dossier {
  const tier = state.track && state.track !== "none" ? trackTier(state) : null;
  const id = selectEnding(state, meta, tier);
  const combos = comboIds(state);
  const thresholds = BALANCE.outcomes.npcTiers;
  return {
    endingId: id,
    rarity: ENDINGS[id].rarity,
    titles: titleIds(state),
    npcLines: (Object.keys(state.npcs) as NpcId[])
      .filter((npc) => state.npcs[npc].met)
      .map((npc) => {
        const affinity = state.npcs[npc].affinity;
        const tier: Dossier["npcLines"][number]["tier"] =
          affinity < thresholds[0]
            ? 0
            : affinity < thresholds[1]
              ? 1
              : affinity < thresholds[2]
                ? 2
                : 3;
        return { npc, tier };
      }),
    regrets: state.regrets.map((id) => ({ id, done: regretDone(state, id) })),
    stats: {
      gpa: gpa(state),
      skips: state.counters.skips ?? 0,
      caught: state.counters.caught ?? 0,
      allnighters: state.counters.allnighters ?? 0,
      money: state.money,
      combos: combos.length,
      turnsFull: state.history.filter((turn) => turn.full).length,
    },
    combos,
    tier,
    track: state.track,
    seed: state.seed,
    daily: state.daily,
    name: state.name,
    majorId: state.majorId,
  };
}
