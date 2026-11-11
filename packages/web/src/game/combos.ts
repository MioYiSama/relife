import { CARDS } from "../content/cards";
import { BALANCE, SLOTS } from "./balance";
import type { CardTag, ComboId, RunState } from "./types";

export function combos(s: RunState): ComboId[] {
  const C = BALANCE.combos;
  const ids = SLOTS.flatMap((k) => (s.board[k].card ? [s.board[k].card!] : []));
  const cards = ids.map((id) => CARDS[id]);
  const n = (tag: CardTag) => cards.filter((c) => c.tags.includes(tag)).length;
  const night = !!s.board.night.card;
  const classes = SLOTS.filter((k) => s.board[k].class);
  const attended = classes.every((k) => !s.board[k].class!.skipped);
  const full = SLOTS.every(
    (k) => s.board[k].block || s.board[k].card || (s.board[k].class && !s.board[k].class!.skipped),
  );
  // Preserve every chronological cell: gaps, blocks and skipped classes break a streak.
  const cells = SLOTS.map((slot) => s.board[slot]);
  const tagged = (index: number, tag: CardTag) => {
    const cell = cells[index];
    return !!cell?.card && CARDS[cell.card].tags.includes(tag);
  };
  const study = cells.map(
    (cell, index) =>
      !cell.block && (tagged(index, "study") || !!(cell.class && !cell.class.skipped)),
  );
  const nightCell = s.board.night;
  const conditions: Record<ComboId, boolean> = {
    junxun: s.sem === 0 && s.turn === 0 && ids.length === C.militaryCards,
    juan: n("study") >= C.study,
    zilv: n("sport") > 0 && n("study") > 0 && n("eat") > 0,
    sanjiantao: n("game") > 0 && n("eat") > 0 && n("rest") > 0,
    bailan: n("rest") >= C.rest && n("phone") > 0,
    dagongren: n("work") >= C.work,
    yexing: night && !!s.board.zao8.class?.skipped,
    quanqin: classes.length >= C.classes && attended && full,
    wenyi:
      cards.filter((c) => c.effects.some((e) => "attr" in e && e.attr === "linggan" && e.add > 0))
        .length >= C.inspiration,
    hudie: n("social") >= C.social,
    yuehui: n("date") > 0 && (n("eat") > 0 || n("fun") > 0),
    jianshen: n("sport") >= C.sport,
    chitu: n("work") > 0 && n("eat") > 0 && s.money < C.poorMoney,
    baofojiao: s.turn === C.lastTurn && n("study") >= C.cramStudy && night,
    ganfan2: n("eat") >= C.eat,
    dianjing:
      n("game") >= C.game &&
      !!s.board.night.card &&
      CARDS[s.board.night.card].tags.includes("game"),
    tiantai: (ids.includes("npc_yiwei") || ids.includes("astro_a")) && ids.includes("nighttalk"),
    xuebacp: n("date") > 0 && n("study") > 0,
    lianzhou: n("track") >= C.track,
    laomo: n("club") >= C.club,
    maonu: ids.includes("npc_juzuo") && n("eat") > 0,
    yangsheng: n("rest") > 0 && n("eat") > 0 && n("sport") > 0 && !night,
    tezhongbing: full && n("rest") === 0 && ids.length >= C.fullCards,
    huiben: classes.length > 0 && attended && n("study") >= C.cramStudy,
    fanhou: cells.some((_, index) => tagged(index, "eat") && study[index + 1] === true),
    xianku: cells.some(
      (_, index) =>
        index >= C.ordered.xianku.studySlots &&
        (tagged(index, "fun") || tagged(index, "game")) &&
        study.slice(index - C.ordered.xianku.studySlots, index).every(Boolean),
    ),
    zaoshui:
      (tagged(SLOTS.indexOf("pm"), "sport") || tagged(SLOTS.indexOf("eve"), "sport")) &&
      !nightCell.card &&
      !nightCell.block &&
      (!nightCell.class || nightCell.class.skipped),
  };
  return (Object.keys(conditions) as ComboId[]).filter((id) => conditions[id]);
}
