import type { EventDef } from "@/game/types";

const events: EventDef[] = [
  {
    id: "arc_duoduo_1",
    kind: "scene",
    pool: "arc",
    arc: "duoduo",
    beat: 1,
    title: "就差一个队友",
    scene: "dorm",
    speaker: "duoduo",
    tags: ["game", "fun"],
    text: [
      "熄灯后，你看见许多多从床帘里探出半个脑袋，耳机还挂在脖子上。“{name}，就差一个队友，打一局？”屏幕旁摆着半杯凉透的咖啡。",
      "你提醒明早有课，许多多把闹钟亮给你看，一排七点的提醒全标着工作日。鼠标已经替你挪好，室友的椅子也推到了桌前。",
    ],
    choices: [
      {
        label: "戴上耳机组队",
        check: { attr: "linggan", dc: 35 },
        ok: {
          text: [
            "你接住许多多报的点位，配合赢下一局。关机时天快亮了，庆祝只能压低声音，早课的困意可压不住。",
          ],
          effects: [{ counter: "game", add: 2 }, { stress: 8 }, { npc: "duoduo", add: 6 }],
        },
        fail: {
          text: [
            "你总比报点慢半拍，许多多一遍遍讲怎么绕路。分数没涨，天却亮了，早餐时两个人都盯着豆浆发呆。",
          ],
          effects: [{ counter: "game", add: 1 }, { stress: 10 }, { npc: "duoduo", add: 3 }],
        },
      },
      {
        label: "拒绝组队睡觉",
        sayNo: true,
        ok: {
          text: [
            "你把椅子推回去，请许多多关小声音。第二天你准时起床，组队群里已经多了一个不认识的固定队友。",
          ],
          effects: [{ stress: -6 }, { npc: "duoduo", add: -3 }],
        },
      },
    ],
  },
  {
    id: "arc_duoduo_2",
    kind: "scene",
    pool: "arc",
    arc: "duoduo",
    beat: 2,
    title: "补考前的求救",
    scene: "classroom",
    speaker: "duoduo",
    tags: ["study", "game"],
    text: [
      "你在空教室复习，许多多抱着课本坐到旁边，手机成绩页停着一个红色的不及格。“能不能给我补补？这一章我连题目都读不懂。”",
      "书里的签到纸还崭新，倒是鼠标垫被卷来当了腕托。距离补考只剩几天，你自己的复习清单也没有划完。许多多把游戏通知全关了。",
    ],
    choices: [
      {
        label: "拆开例题补课",
        check: { attr: "xueshi", dc: 45 },
        ok: {
          text: [
            "你把公式拆成几步，让许多多逐题重做。讲到嗓子发干，终于看见独立写出的解答，你自己的计划却往后挪了。",
          ],
          effects: [{ attr: "xueshi", add: 3 }, { stress: 7 }, { npc: "duoduo", add: 7 }],
        },
        fail: {
          text: [
            "你讲到一半也卡住，只能一起翻教材求证。许多多没有再开游戏，两个人耗掉整晚，仍有一章没弄懂。",
          ],
          effects: [{ attr: "xueshi", add: 1 }, { stress: 10 }, { npc: "duoduo", add: 3 }],
        },
      },
      {
        label: "婉拒补课赶进度",
        sayNo: true,
        ok: {
          text: [
            "你把公开习题课的地址发过去，继续自己的复习。许多多抱书换了座位，之后的问题没有再发到你这里。",
          ],
          effects: [{ attr: "xueshi", add: 3 }, { stress: 3 }, { npc: "duoduo", add: -4 }],
        },
      },
    ],
  },
  {
    id: "arc_duoduo_3",
    kind: "scene",
    pool: "arc",
    arc: "duoduo",
    beat: 3,
    title: "想去试一次",
    scene: "playground",
    speaker: "duoduo",
    tags: ["game", "social", "club"],
    text: [
      "许多多约你到操场看台，手机上是一封试训邀请。刚挂断的家里来电打了半小时，父母不肯答应，担心学业，也担心所谓的职业机会只是骗局。",
      "“我知道打得好不等于能靠这个生活。”许多多把邀请递给你，手指压着日期。“可我想认真试一次，不是再躲着打游戏。”",
    ],
    choices: [
      {
        label: "陪着核实做计划",
        check: { attr: "yueli", dc: 50 },
        ok: {
          text: [
            "你陪许多多核实邀请，把试训期限、学业安排和退出条件写下来。结果仍没保证，你也得挤时间继续查资料。",
          ],
          effects: [{ attr: "yueli", add: 3 }, { stress: 6 }, { npc: "duoduo", add: 10 }],
        },
        fail: {
          text: [
            "你们查了很久，仍有几条条款拿不准，决定先找老师求助。许多多收好邀请，等待答复让今晚格外难熬。",
          ],
          effects: [{ stress: 8 }, { npc: "duoduo", add: 5 }],
        },
      },
      {
        label: "劝着先放下试训",
        ok: {
          text: [
            "你说先把学业读完更稳妥。许多多没有反驳，只把邀请收进口袋；你不必承担建议冒险的责任，也没再被问起打算。",
          ],
          effects: [{ stress: -3 }, { npc: "duoduo", add: -6 }],
        },
      },
    ],
  },
  {
    id: "arc_duoduo_4",
    kind: "scene",
    pool: "arc",
    arc: "duoduo",
    beat: 4,
    title: "试训这一天",
    scene: "station",
    speaker: "duoduo",
    tags: ["game", "club", "social"],
    text: [
      "你在车站找到许多多。背包里装着键鼠、证件和整理好的学业安排，试训邀请的地址已经核实，家里也知道这趟行程，只是还不看好。",
      "许多多把旁边的位置空出来：“陪我走一趟吗？到门口就行。”你看看自己的日程，这趟车来回要占掉一天，结果如何还没人知道。",
    ],
    choices: [
      {
        label: "买票陪着去试训",
        cost: 180,
        ok: {
          text: [
            "你陪许多多核对路线，坐到试训场馆门外。门合上后，你摊开带来的书等消息，今天的时间和车费都交出去了。",
          ],
          effects: [
            { attr: "yueli", add: 3 },
            { stress: 5 },
            { npc: "duoduo", add: 10 },
            { flag: "duoduo_tryout" },
          ],
        },
      },
      {
        label: "婉拒陪同回学校",
        sayNo: true,
        ok: {
          text: [
            "你提醒许多多到站报个平安，转身回学校赶自己的事。晚上只收到简短的“到了”，试训细节没有再聊下去。",
          ],
          effects: [{ stress: -4 }, { npc: "duoduo", add: -5 }],
        },
      },
    ],
  },
];

export default events;
