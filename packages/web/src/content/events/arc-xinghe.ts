import type { EventDef } from "@/game/types";

const events: EventDef[] = [
  {
    id: "arc_xinghe_1",
    kind: "scene",
    pool: "arc",
    arc: "xinghe",
    beat: 1,
    title: "占座纸条",
    sticker: "memo",
    scene: "library",
    speaker: "xinghe",
    tags: ["study", "social"],
    text: [
      "你回到图书馆，座位上多了一张纸条：‘去找书了，能帮忙看五分钟吗？’对面的顾星河抱着一摞书回来，最上面那本挡住了半张脸。纸条背面还有一道没算完的题，和你卡住的地方一模一样。",
    ],
    choices: [
      {
        label: "摊开草稿一起算",
        check: { attr: "xueshi", dc: 35 },
        ok: {
          text: [
            "你们把两份草稿拼起来，总算找到漏掉的条件。原定的复习进度没赶上，倒多了一个能讨论的人。",
          ],
          effects: [{ attr: "xueshi", add: 3 }, { npc: "xinghe", add: 6 }, { stress: 3 }],
        },
        fail: {
          text: ["你讲到第三行就停住了。顾星河没催，只把橡皮推过来；这一晚的题单还得回去补。"],
          effects: [{ attr: "xueshi", add: 1 }, { npc: "xinghe", add: 3 }, { stress: 5 }],
        },
      },
      {
        label: "留张纸条先走",
        sayNo: true,
        ok: {
          text: [
            "你写下‘今晚有事，下次再聊’，把椅子推进桌下。自己的安排保住了，那道题也原样留着。",
          ],
          effects: [{ stress: -4 }, { npc: "xinghe", add: -2 }],
        },
      },
    ],
  },
  {
    id: "arc_xinghe_2",
    kind: "scene",
    pool: "arc",
    arc: "xinghe",
    beat: 2,
    title: "借伞",
    sticker: "umbrella-with-rain-drops",
    scene: "library",
    speaker: "xinghe",
    tags: ["study", "social", "date"],
    text: [
      "闭馆音乐刚响，雨就砸在门外的台阶上。你翻遍书包，只摸到一包压扁的纸巾。顾星河撑开伞，往旁边让了半步：‘一起？’伞沿不大，回宿舍的岔路却很长，你还惦记着今晚没做完的作业。",
    ],
    choices: [
      {
        label: "绕路送到宿舍",
        check: { attr: "renyuan", dc: 40 },
        ok: {
          text: ["你们聊起那本借了两次还没读完的书。到楼下才发现雨已经停了，作业得晚一点再写。"],
          effects: [{ npc: "xinghe", add: 8 }, { attr: "renyuan", add: 2 }, { stress: 4 }],
        },
        fail: {
          text: ["你一路想找话题，又怕打断雨声。到岔路只说了声谢谢，半边肩膀湿了，作业也耽搁了。"],
          effects: [{ npc: "xinghe", add: 4 }, { stress: 5 }],
        },
      },
      {
        label: "买把伞并肩走",
        cost: 40,
        ok: {
          text: [
            "便利店只剩印着大黄鸭的伞。你撑开时差点碰到树枝，顾星河帮你扶正，两把伞慢慢走过岔路。",
          ],
          effects: [{ npc: "xinghe", add: 5 }, { stress: -4 }],
        },
      },
    ],
  },
  {
    id: "arc_xinghe_3",
    kind: "scene",
    pool: "arc",
    arc: "xinghe",
    beat: 3,
    title: "一起跨年",
    sticker: "sparkler",
    scene: "playground",
    speaker: "xinghe",
    night: true,
    when: { flag: "crush_xinghe" },
    tags: ["social", "date"],
    text: [
      "操场上的倒计时还没开始，顾星河把围巾往上拉了拉，问你明年还会不会坐在图书馆那张桌子旁。你说会，声音却轻得几乎听不见。看台上的人渐渐多起来，你想说的话，已经在心里放了很久。",
    ],
    choices: [
      {
        label: "说出喜欢",
        check: { attr: "renyuan", dc: 55 },
        ok: {
          text: [
            "你说完后没有催问。顾星河伸手握住你，说想把下一年的很多个晚上也留给你；往后的时间得认真安排了。",
          ],
          effects: [
            { flag: "confessed" },
            { flag: "dating" },
            { addCard: "date" },
            { npc: "xinghe", add: 10 },
            { stress: 5 },
          ],
        },
        fail: {
          text: ["顾星河认真听完，轻声说现在还不能答应。你点点头，留出一点距离，今晚仍有些难熬。"],
          effects: [
            { flag: "confessed" },
            { npc: "xinghe", add: -3 },
            { stress: 12 },
            { attr: "yueli", add: 3 },
          ],
        },
      },
      {
        label: "收起话先回去",
        sayNo: true,
        ok: {
          text: [
            "你说今晚太冷，想先回去。顾星河送你到跑道边，那句话没出口；你省下了回答，也留下了疑问。",
          ],
          effects: [{ stress: -6 }, { npc: "xinghe", add: -4 }],
        },
      },
    ],
  },
  {
    id: "arc_xinghe_3f",
    kind: "scene",
    pool: "arc",
    arc: "xinghe",
    beat: 3,
    title: "新年的书单",
    sticker: "books",
    scene: "playground",
    speaker: "xinghe",
    night: true,
    when: { not: { flag: "crush_xinghe" } },
    tags: ["study", "social"],
    text: [
      "你和顾星河坐在操场边等跨年，聊起这学期没读完的书。顾星河拿出一份新的书单，划掉大半，又问你是不是也觉得每个人都在赶路。倒计时声从看台传来，你们都没有马上接着说话。",
    ],
    choices: [
      {
        label: "留到散场再聊",
        cost: 30,
        ok: {
          text: [
            "你买来两杯热饮，听顾星河慢慢讲完最近的焦虑。回去时已错过末班校车，只能沿着湖边走。",
          ],
          effects: [{ npc: "xinghe", add: 9 }, { attr: "yueli", add: 3 }, { stress: 4 }],
        },
      },
      {
        label: "约好改天读书",
        ok: {
          text: [
            "你把书单拍下来，约定下次各带一本。今晚能早点休息，但顾星河还没讲完的烦心事只好留到以后。",
          ],
          effects: [{ stress: -6 }, { npc: "xinghe", add: -2 }, { attr: "xueshi", add: 2 }],
        },
      },
    ],
  },
  {
    id: "arc_xinghe_4",
    kind: "scene",
    pool: "arc",
    arc: "xinghe",
    beat: 4,
    title: "去向分岔",
    sticker: "railway-track",
    scene: "station",
    speaker: "xinghe",
    when: { stat: "sem", gte: 6 },
    tags: ["track", "social", "date"],
    text: [
      "顾星河把两座城市圈在地图上，其中一座离鹿鸣大学很远。你们坐在车站外的长椅上，手边是还没填完的去向表。过去总能在图书馆见面，现在连下一次见面的日期，都需要翻开日历认真商量。",
    ],
    choices: [
      {
        label: "改投同一座城",
        when: { all: [{ flag: "dating" }, { flag: "crush_xinghe" }] },
        cost: 600,
        ok: {
          text: [
            "你重新整理申请，订下去那座城的车票。顾星河陪你核对住处和预算，原本准备好的那条路得放下了。",
          ],
          effects: [
            { flag: "follow_love" },
            { track: -8 },
            { npc: "xinghe", add: 10 },
            { stress: 10 },
          ],
        },
      },
      {
        label: "约好异地相见",
        ok: {
          text: [
            "你们保留各自的去向，在日历上写下下次见面的日期。路程和车票都得提前安排，不能再去图书馆就找到对方。",
          ],
          effects: [
            { stress: 8 },
            { attr: "yueli", add: 3 },
            {
              when: { all: [{ flag: "dating" }, { flag: "crush_xinghe" }] },
              then: [{ npc: "xinghe", add: 9 }],
              else: [{ npc: "xinghe", add: 6 }],
            },
          ],
        },
      },
      {
        label: "写下通信地址",
        when: { not: { all: [{ flag: "dating" }, { flag: "crush_xinghe" }] } },
        ok: {
          text: [
            "你把地址写在那份旧书单背面。以后交换读书感想要靠邮件了，不能再抬头就问；你仍替这段友谊留了位置。",
          ],
          effects: [{ npc: "xinghe", add: 6 }, { attr: "yueli", add: 3 }, { stress: 3 }],
        },
      },
    ],
  },
];

export default events;
