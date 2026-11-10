import type { EventDef } from "@/game/types";

const events: EventDef[] = [
  {
    id: "daily_body_thousand_meters",
    kind: "scene",
    pool: "daily",
    title: "体测一千米",
    scene: "playground",
    tags: ["sport", "rest"],
    when: { stat: "sem", lte: 6 },
    text: [
      "体测老师举起秒表，你站在起跑线，发现自己对跑道的熟悉主要来自抄近路。前面的同学正在讨论配速，你还在调整总往下滑的号码布。今天状态不算好，老师说不舒服可以先登记缓测，旁边的同学已经替你喊了一声加油。",
    ],
    choices: [
      {
        label: "按自己节奏跑",
        check: { attr: "tipo", dc: 45 },
        ok: {
          text: [
            "你没有追最快的那一组，按自己的节奏跑完。成绩够用，腿也确实发酸，下午先不安排额外训练。",
          ],
          effects: [{ attr: "tipo", add: 3 }, { stress: 5 }],
        },
        fail: {
          text: [
            "你跑到中段感觉明显不适，停下来示意老师，去场边休息。成绩等状态恢复再补，不用拿身体凑秒数。",
          ],
          effects: [{ stress: 6 }, { attr: "yueli", add: 1 }],
        },
      },
      {
        label: "登记缓测休息",
        ok: {
          text: [
            "你向老师说明状态，登记补测时间。今天不用硬跑，之后仍得空出一段时间，慢慢把训练补起来。",
          ],
          effects: [{ stress: -5 }, { attr: "xueshi", add: -1 }],
        },
      },
    ],
  },
  {
    id: "daily_body_seasonal_cold",
    kind: "scene",
    pool: "daily",
    title: "换季感冒",
    scene: "dorm",
    tags: ["rest", "study"],
    when: {
      any: [
        { stat: "sem", eq: 0 },
        { stat: "sem", eq: 2 },
        { stat: "sem", eq: 4 },
        { stat: "sem", eq: 6 },
      ],
    },
    text: [
      "早上你刚开口，声音就像从旧收音机里传来。桌边的纸巾堆成一座小山，今天还有必须分组演示的课。室友给你留了温水，问要不要帮忙联系组员。你把外套套上又脱下，手机天气预报正热情推荐一套完全没跟上季节的穿搭。",
    ],
    choices: [
      {
        label: "去校医处看看",
        cost: 35,
        ok: {
          text: [
            "你按校医的建议休息，也把演示安排和组员说清。材料需要晚点补交，嗓子终于不用再撑一整节课。",
          ],
          effects: [{ stress: -6 }, { attr: "xueshi", add: -1 }],
        },
      },
      {
        label: "请假补觉观察",
        ok: {
          text: [
            "你请好假，把水放在床边，约好不适加重就及时就医。睡过这一上午，学习进度需要另找时间补。",
          ],
          effects: [
            { stress: -5 },
            { attr: "xueshi", add: -2 },
            { npc: "roommate_random", add: 2 },
          ],
        },
      },
    ],
  },
  {
    id: "daily_body_palpitations",
    kind: "scene",
    pool: "daily",
    title: "熬夜后的心悸",
    scene: "dorm",
    tags: ["rest", "study"],
    when: { stat: "sem", gte: 1 },
    text: [
      "你合上电脑，窗外已经亮了。起身时胸口忽然跳得又快又乱，坐回椅子也没立刻平静。未交的作业还停在桌面，室友刚好醒来，问你脸色怎么这么差。你把手机拿过来，决定先让人陪着处理不适，不再用一杯咖啡把今天硬接上。",
    ],
    choices: [
      {
        label: "请室友陪同就医",
        cost: 60,
        ok: {
          text: [
            "室友陪你联系医疗服务，你按建议接受评估并休息。作业向老师说明延期，今天先不再和困意较劲。",
          ],
          effects: [
            { stress: -8 },
            { attr: "xueshi", add: -2 },
            { npc: "roommate_random", add: 3 },
          ],
        },
      },
      {
        label: "停工求助校医",
        ok: {
          text: [
            "你停止赶工，联系校医并让室友陪着；若持续或加重就及时急诊。剩下的安排全部让位给休息和处理不适。",
          ],
          effects: [{ stress: -6 }, { attr: "xueshi", add: -2 }, { attr: "yueli", add: 1 }],
        },
      },
    ],
  },
  {
    id: "daily_body_toothache",
    kind: "scene",
    pool: "daily",
    title: "牙疼",
    scene: "canteen",
    tags: ["eat", "rest"],
    when: { stat: "sem", gte: 2 },
    text: [
      "你咬到第一口午饭，牙齿忽然认真地提出抗议。昨天还只是喝冷水不舒服，今天连米饭都需要绕路。室友问你怎么吃得像在做精细实验，你用没疼的那一侧回答没事，声音却不太有说服力。手机里能约到的口腔门诊还有一个下午号。",
    ],
    choices: [
      {
        label: "预约门诊检查",
        cost: 180,
        ok: {
          text: [
            "你约好检查，请掉下午的一段活动。具体处理听医生安排，至少不再用换边咀嚼假装问题消失。",
          ],
          effects: [{ stress: -5 }, { attr: "yueli", add: 1 }],
        },
      },
      {
        label: "请校医协助预约",
        cost: 25,
        ok: {
          text: [
            "校医帮你确认就诊渠道，提醒按时接受口腔检查。你改吃软食，也得另空一段时间去门诊。",
          ],
          effects: [{ stress: -2 }, { attr: "xueshi", add: -1 }],
        },
      },
    ],
  },
  {
    id: "daily_body_campus_clinic",
    kind: "scene",
    pool: "daily",
    title: "校医院的万能药",
    scene: "gate",
    tags: ["rest", "social"],
    when: { stat: "sem", gte: 1 },
    text: [
      "你拿着校医院开的药走出门，排队同学看见熟悉的包装，开玩笑说这药能承包所有毛病。你原本也想笑，低头却发现自己没记清用法，检查单上还有一句需要复诊。门诊快到午休时间，食堂最后一轮热菜也正等着你赶过去。",
    ],
    choices: [
      {
        label: "回去问清用法",
        cost: 5,
        ok: {
          text: ["你向药师问清用法和复诊安排，记进手机。赶到食堂只剩简餐，今天这次折返不算白走。"],
          effects: [{ attr: "yueli", add: 3 }, { stress: -3 }],
        },
      },
      {
        label: "打电话核对说明",
        ok: {
          text: [
            "你先不随便用药，照单上的电话联系确认。午饭吃上了热的，午休则花在等回复和记注意事项。",
          ],
          effects: [{ attr: "yueli", add: 1 }, { stress: 2 }, { attr: "xueshi", add: -1 }],
        },
      },
    ],
  },
];

export default events;
