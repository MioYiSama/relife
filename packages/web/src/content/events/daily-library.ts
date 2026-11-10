import type { EventDef } from "@/game/types";

const events: EventDef[] = [
  {
    id: "daily_library_seat_note",
    kind: "scene",
    pool: "daily",
    title: "占座纸条大战",
    scene: "library",
    speaker: "xinghe",
    tags: ["study", "social"],
    when: {
      all: [
        { stat: "sem", lte: 3 },
        { npc: "xinghe", met: false },
      ],
    },
    text: [
      "你找到一张空桌，桌上纸条写着「去吃饭，马上回」。落款时间是昨天。对面的顾星河举起另一张纸条：「这张是前天的。」两张纸条之间只剩一个插座，你的电脑电量还有百分之七。顾星河把自己的书往旁边挪了一点。",
    ],
    choices: [
      {
        label: "商量一起坐",
        check: { attr: "renyuan", dc: 25 },
        ok: {
          text: ["你们把桌面平分，插座轮流用。顾星河报了名字，你也多讲了几句，第一页书还没翻完。"],
          effects: [{ meet: "xinghe" }, { npc: "xinghe", add: 5 }, { stress: 3 }],
        },
        fail: {
          text: [
            "你刚开口就碰翻笔袋，笔滚了一桌。顾星河帮你捡齐，座位分好了，复习时间也少了一截。",
          ],
          effects: [{ meet: "xinghe" }, { npc: "xinghe", add: 2 }, { stress: 5 }],
        },
      },
      {
        label: "换桌再找插座",
        sayNo: true,
        ok: {
          text: ["顾星河提醒你三楼有空位，你道谢后上楼。等找到能充电的座位，电脑已经自动关机。"],
          effects: [{ meet: "xinghe" }, { attr: "xueshi", add: -1 }, { stress: -3 }],
        },
      },
    ],
  },
  {
    id: "daily_library_closing_music",
    kind: "scene",
    pool: "daily",
    title: "闭馆音乐",
    scene: "library",
    night: true,
    tags: ["study", "rest"],
    when: { stat: "sem", gte: 1 },
    text: [
      "闭馆音乐准时响起，你的推导还差最后两行。管理员从远处逐排关灯，收书声像一阵小雨。你盯着纸上那个没消掉的负号，觉得再坐五分钟就能解决；手机上，室友问你要不要一起回去，消息已经发来两遍。",
    ],
    choices: [
      {
        label: "补完最后两行",
        check: { attr: "xueshi", dc: 40 },
        ok: {
          text: ["负号终于找到了归宿。你在管理员走到桌边前合上书，回程只剩自己和书包带的吱呀声。"],
          effects: [{ attr: "xueshi", add: 3 }, { stress: 5 }],
        },
        fail: {
          text: ["你又算出一个负号。管理员轻轻敲桌，你只好把没解完的题拍下来，带着它一起走夜路。"],
          effects: [{ attr: "xueshi", add: 1 }, { stress: 7 }],
        },
      },
      {
        label: "收书追上室友",
        ok: {
          text: [
            "你把断点圈起来，跑到门口时室友还在等。题目留到明天，路上的烤红薯先占住了注意力。",
          ],
          effects: [
            { attr: "xueshi", add: -1 },
            { stress: -6 },
            { npc: "roommate_random", add: 3 },
          ],
        },
      },
    ],
  },
  {
    id: "daily_library_quiet_tears",
    kind: "scene",
    pool: "daily",
    title: "有人在哭",
    scene: "library",
    tags: ["social", "rest"],
    when: { stat: "sem", gte: 2 },
    text: [
      "你在书架尽头找教材，听见很轻的抽气声。靠窗的同学把脸埋进袖口，桌上摆着退回的申请材料，屏幕还亮着。你手里刚好有一包纸巾，但不确定递过去会不会打扰。过道很窄，你站得越久，翻书的动作越像临时排练。",
    ],
    choices: [
      {
        label: "递纸巾问一句",
        check: { attr: "renyuan", dc: 35 },
        ok: {
          text: [
            "你轻声问要不要陪着坐会儿，得到一个点头。你们没聊申请，今天的阅读计划也往后挪了。",
          ],
          effects: [{ attr: "renyuan", add: 3 }, { attr: "xueshi", add: -1 }, { stress: 2 }],
        },
        fail: {
          text: ["对方摇摇头，你留下纸巾便退开。走远后你仍担心刚才的音量，书上的字一时读不进去。"],
          effects: [{ attr: "renyuan", add: 1 }, { stress: 4 }],
        },
      },
      {
        label: "留纸巾不追问",
        ok: {
          text: [
            "你把纸巾放在桌角，换到远处的书架。没有收到回应，也没有再围观，只是今天少看了一章。",
          ],
          effects: [{ stress: -3 }, { attr: "xueshi", add: -1 }],
        },
      },
    ],
  },
  {
    id: "daily_library_old_card",
    kind: "scene",
    pool: "daily",
    title: "书里的借书卡",
    scene: "library",
    tags: ["study", "fun"],
    when: { stat: "sem", lte: 5 },
    text: [
      "一本冷门旧书翻到中间，掉出一张手写借书卡。最早的日期比你的出生年月还早，最后一行名字只写了一半。卡背还有一句「第三章别信」。你翻回目录，第三章正是下周报告要用的内容，复习忽然变成了一场很小的寻宝。",
    ],
    choices: [
      {
        label: "查查第三章",
        check: { attr: "xueshi", dc: 38 },
        ok: {
          text: ["你对照新版本，真找出一处过时的解释。报告多了一条注释，原定的午休也就剩十分钟。"],
          effects: [{ attr: "xueshi", add: 3 }, { attr: "linggan", add: 2 }, { stress: 4 }],
        },
        fail: {
          text: [
            "你翻了半天，只找到另一张写着「第二章也别信」的纸。报告没写几行，谜题倒多了一道。",
          ],
          effects: [{ attr: "linggan", add: 2 }, { stress: 5 }],
        },
      },
      {
        label: "交还服务台",
        ok: {
          text: [
            "管理员把借书卡夹进待整理的档案。你回到原来的任务，奇遇告一段落，午休却已经用掉一半。",
          ],
          effects: [{ attr: "yueli", add: 1 }, { attr: "xueshi", add: -1 }, { stress: -2 }],
        },
      },
    ],
  },
  {
    id: "daily_library_heater",
    kind: "scene",
    pool: "daily",
    title: "暖气太足",
    scene: "library",
    tags: ["study", "rest"],
    when: {
      any: [
        { stat: "sem", eq: 1 },
        { stat: "sem", eq: 3 },
        { stat: "sem", eq: 5 },
        { stat: "sem", eq: 7 },
      ],
    },
    text: [
      "窗外的人把围巾绕到鼻尖，馆内的暖气却像在烤面包。你脱掉外套，仍然盯着同一页连打三个哈欠。隔壁同学的荧光笔停在半空，最后在书上划出一条很长的斜线。楼下有冷风，也有一台标着热饮的自动售货机。",
    ],
    choices: [
      {
        label: "买水走动一圈",
        cost: 4,
        ok: {
          text: ["凉水和楼梯把困意赶开一点。你回到座位重新看题，离开前记住的那句话已经需要重读。"],
          effects: [{ attr: "xueshi", add: 2 }, { stress: -3 }],
        },
      },
      {
        label: "趴下眯十分钟",
        ok: {
          text: ["你把闹钟改成震动，醒来时脸上印着袖口纹路。精神回来了一点，原定的阅读页数没有。"],
          effects: [{ stress: -7 }, { attr: "xueshi", add: -1 }],
        },
      },
    ],
  },
  {
    id: "daily_library_exam_stare",
    kind: "scene",
    pool: "daily",
    title: "考研党的眼神",
    scene: "library",
    tags: ["study", "track"],
    when: { stat: "sem", gte: 4 },
    text: [
      "你只是碰掉一支笔，整排同学却同时抬头。桌上成摞的真题像隔断墙，墙后每双眼睛都缺一点睡眠。你捡起笔，发现旁边留着一张空白便签，写着「还剩多少天」。这个问题让你突然想起，自己的复习表已经三天没有更新。",
    ],
    choices: [
      {
        label: "跟着做套真题",
        check: { attr: "xueshi", dc: 58 },
        ok: {
          text: ["你按计时做完一套，错题终于有了具体位置。隔壁还在继续，你却先感觉肩膀绷得发酸。"],
          effects: [{ attr: "xueshi", add: 4 }, { stress: 7 }],
        },
        fail: {
          text: [
            "计时结束，你还卡在第二大题。你记下薄弱处，决定下次拆开练，今天先不和整排人比速度。",
          ],
          effects: [{ attr: "xueshi", add: 1 }, { stress: 6 }],
        },
      },
      {
        label: "换区按计划读",
        ok: {
          text: ["你搬到人少的阅览区，重写一张能做完的清单。进度比隔壁慢，肩膀总算不用一直耸着。"],
          effects: [{ attr: "xueshi", add: 1 }, { attr: "linggan", add: -1 }, { stress: -4 }],
        },
      },
    ],
  },
];

export default events;
