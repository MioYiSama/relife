import type { EventDef } from "@/game/types";

const events: EventDef[] = [
  {
    id: "arc_tangguo_1",
    kind: "scene",
    pool: "arc",
    arc: "tangguo",
    beat: 1,
    title: "床底下的小卖部",
    scene: "dorm",
    speaker: "tangguo",
    tags: ["work", "social"],
    text: [
      "你回宿舍时差点被门口的纸箱绊住。唐果正给床底的零食贴价签，最上面一张写着深夜不送货，下面又补了本寝除外。小卖部今晚开张，账本却对不上数，唐果把计算器递过来，问你愿不愿意做第一位顾客兼临时会计。",
    ],
    choices: [
      {
        label: "帮忙核对进货账",
        check: { attr: "yueli", dc: 40 },
        ok: {
          text: [
            "你找出漏记的运费，把散装饼干按袋计价。唐果请你尝了一块，你原定的休息时间全花在账本上。",
          ],
          effects: [{ attr: "yueli", add: 3 }, { npc: "tangguo", add: 6 }, { stress: 4 }],
        },
        fail: {
          text: [
            "你们把箱子拆了又装，最后发现计算器少按一个零。账总算平了，桌上的作业还停在第一页。",
          ],
          effects: [{ npc: "tangguo", add: 3 }, { stress: 7 }],
        },
      },
      {
        label: "买下本周口粮",
        cost: 60,
        ok: {
          text: [
            "你提走一袋零食，省下对账的时间。唐果郑重记下第一单，你只能先把本周的奶茶计划划掉。",
          ],
          effects: [{ npc: "tangguo", add: 4 }, { stress: -3 }],
        },
      },
    ],
  },
  {
    id: "arc_tangguo_2",
    kind: "scene",
    pool: "arc",
    arc: "tangguo",
    beat: 2,
    title: "夜市收摊进行时",
    scene: "gate",
    speaker: "tangguo",
    tags: ["work", "social"],
    text: [
      "你刚帮唐果摆好袜子，街口就传来清理占道摊位的通知。唐果抱起箱子小跑，城管跟在后面提醒别落东西，半箱袜子却撒在路边。退到允许摆摊的区域后，唐果才发现登记牌没办，今晚的生意和明早的进货都得重新安排。",
    ],
    choices: [
      {
        label: "陪着询问登记",
        check: { attr: "renyuan", dc: 50 },
        ok: {
          text: [
            "你陪唐果问清登记地点和开放时间，把散落的货收齐。今晚没再卖成，明天还得抽空跑一趟。",
          ],
          effects: [{ attr: "yueli", add: 3 }, { npc: "tangguo", add: 7 }, { stress: 5 }],
        },
        fail: {
          text: [
            "办理点已经关门，你们只记到一串咨询电话。唐果背着箱子回校，你陪着走完这段比来时长的路。",
          ],
          effects: [{ npc: "tangguo", add: 4 }, { stress: 9 }],
        },
      },
      {
        label: "叫车送货回宿舍",
        cost: 90,
        ok: {
          text: [
            "你付车费，把两箱货先送回宿舍。唐果留好登记地址，今晚赚车费的计划却变成了付车费。",
          ],
          effects: [{ npc: "tangguo", add: 5 }, { stress: -3 }],
        },
      },
    ],
  },
  {
    id: "arc_tangguo_3",
    kind: "scene",
    pool: "arc",
    arc: "tangguo",
    beat: 3,
    title: "想给早餐摊装扇门",
    scene: "canteen",
    speaker: "tangguo",
    tags: ["social", "work"],
    text: [
      "你端着晚饭坐下，唐果还在看一张店面出租的照片。聊到押金，唐果才说起家里的早餐摊：母亲每天四点起床，冬天也站在风里。攒钱是想租个有门的小铺，又怕这笔钱一交出去，连下学期的生活费都没着落。唐果把手机扣在桌上，饭已经凉了。",
    ],
    choices: [
      {
        label: "陪着算最坏的账",
        check: { attr: "yueli", dc: 60 },
        ok: {
          text: [
            "你和唐果把押金、淡季、生活费分开算，决定先留一笔不能动的钱。聊完已很晚，你还得回去补任务。",
          ],
          effects: [{ attr: "yueli", add: 4 }, { npc: "tangguo", add: 10 }, { stress: 7 }],
        },
        fail: {
          text: [
            "你们算不准淡季能卖多少，只好把问题记给懂行的人。唐果终于吃了两口饭，你也带着担心回宿舍。",
          ],
          effects: [{ npc: "tangguo", add: 6 }, { stress: 9 }],
        },
      },
      {
        label: "请吃热饭先歇会",
        cost: 45,
        ok: {
          text: [
            "你换来两份热饭，陪唐果把手机放远一点。今晚不再算租金，没解决的问题只能留到明天继续谈。",
          ],
          effects: [{ npc: "tangguo", add: 7 }, { stress: -6 }],
        },
      },
    ],
  },
  {
    id: "arc_tangguo_4",
    kind: "scene",
    pool: "arc",
    arc: "tangguo",
    beat: 4,
    title: "合伙人的空白一栏",
    scene: "gate",
    speaker: "tangguo",
    tags: ["work", "social"],
    text: [
      "你陪唐果来看校门附近的小铺，卷帘门拉起后，阳光刚好照到柜台。家里的早餐摊已有安排，这间店准备从日用品做起。唐果递给你合伙方案：加入要先拿九百元订首批货，手里至少有一万五作周转；不加入也别勉强。签名处还空着。",
    ],
    choices: [
      {
        label: "签下合伙订货单",
        when: { stat: "money", gte: 15000 },
        cost: 900,
        ok: {
          text: ["你付下首批货款，和唐果约好每月对账。空柜台有了去处，你的周末也排进了值店表。"],
          effects: [
            { flag: "tangguo_shop" },
            { npc: "tangguo", add: 10 },
            { attr: "yueli", add: 4 },
            { stress: 8 },
          ],
        },
      },
      {
        label: "谢绝入伙帮看合同",
        sayNo: true,
        check: { attr: "yueli", dc: 65 },
        ok: {
          text: [
            "你没签合伙栏，替唐果圈出退租条款。唐果收起合同说改天请你开门，你仍有点遗憾没能一起试。",
          ],
          effects: [{ attr: "yueli", add: 3 }, { npc: "tangguo", add: 3 }, { stress: 4 }],
        },
        fail: {
          text: [
            "你看不懂几处条款，建议先找懂行的人确认。合伙栏继续空着，唐果把原定今天的订货也往后推。",
          ],
          effects: [{ npc: "tangguo", add: -3 }, { stress: 6 }],
        },
      },
    ],
  },
];

export default events;
