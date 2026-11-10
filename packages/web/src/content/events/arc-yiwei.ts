import type { EventDef } from "@/game/types";

const events: EventDef[] = [
  {
    id: "arc_yiwei_1",
    kind: "scene",
    pool: "arc",
    arc: "yiwei",
    beat: 1,
    title: "阳台上的最后一遍",
    scene: "dorm",
    speaker: "yiwei",
    tags: ["social", "fun"],
    text: [
      "你正要睡着，阳台又响起同一段前奏。江一苇说只练最后一遍，楼下却先传来敲栏杆的声音。宿舍群里已经有人发投诉截图，江一苇抱着琴站在门口，慢悠悠地问你：现在道歉，会不会像专门把人叫醒道歉？",
    ],
    choices: [
      {
        label: "陪着登门道歉",
        check: { attr: "renyuan", dc: 45 },
        ok: {
          text: ["你陪江一苇敲门，把练琴时间改到晚饭后。对方总算关了群聊，你也彻底没了睡意。"],
          effects: [{ npc: "yiwei", add: 6 }, { attr: "renyuan", add: 2 }, { stress: 4 }],
        },
        fail: {
          text: ["门里的人只想睡觉，不想听解释。你们留了道歉纸条，回屋时连拖鞋都不敢拖着走。"],
          effects: [{ npc: "yiwei", add: 3 }, { stress: 7 }],
        },
      },
      {
        label: "请先收琴睡觉",
        sayNo: true,
        ok: {
          text: ["你说明早有课，今晚先别弹。江一苇轻轻扣上琴盒，没再邀你听那段还没写完的旋律。"],
          effects: [{ stress: -5 }, { npc: "yiwei", add: -3 }],
        },
      },
    ],
  },
  {
    id: "arc_yiwei_2",
    kind: "scene",
    pool: "arc",
    arc: "yiwei",
    beat: 2,
    title: "给和弦填一句话",
    scene: "clubroom",
    speaker: "yiwei",
    tags: ["fun", "study", "social"],
    text: [
      "你被江一苇叫到活动室，桌上摊着一页只有日期的歌词纸。江一苇先教你按两个和弦，再把节拍放得很慢，让你跟着弹完一遍。指尖刚开始发疼，纸和笔就推过来：会弹这一段了，能不能再帮忙写两句？",
    ],
    choices: [
      {
        label: "边弹边写主歌",
        check: { attr: "linggan", dc: 45 },
        ok: {
          text: [
            "你换着刚学会的和弦，写下食堂关门前的晚风。江一苇把这句圈起来，你的指尖也磨红了。",
          ],
          effects: [{ attr: "linggan", add: 3 }, { npc: "yiwei", add: 6 }, { stress: 4 }],
        },
        fail: {
          text: [
            "你能把和弦接顺，词却总比旋律多一个字。江一苇留下草稿，约你改天再磨，今晚已经练得手酸。",
          ],
          effects: [{ attr: "linggan", add: 1 }, { npc: "yiwei", add: 3 }, { stress: 7 }],
        },
      },
      {
        label: "买录音线慢慢练",
        cost: 80,
        ok: {
          text: [
            "你买线录下两个和弦，照着节拍补了两句歌词。旋律终于能独自弹完，这个月的零食钱也少了一截。",
          ],
          effects: [{ attr: "linggan", add: 2 }, { npc: "yiwei", add: 4 }, { stress: 3 }],
        },
      },
    ],
  },
  {
    id: "arc_yiwei_3",
    kind: "scene",
    pool: "arc",
    arc: "yiwei",
    beat: 3,
    title: "排练表上的空格",
    scene: "clubroom",
    speaker: "yiwei",
    tags: ["social", "club"],
    text: [
      "你推开活动室的门，只看见江一苇在收线。鼓手要去实习，主唱准备考试，群里已经两周凑不齐人。江一苇把排练表折起来，说散了也正常，可那首和你一起写的歌还没完整演过。你坐在空着的鼓凳上，等这句话说完。",
    ],
    choices: [
      {
        label: "约齐最后一次排练",
        check: { attr: "renyuan", dc: 60 },
        ok: {
          text: [
            "你逐个确认时间，总算约出一个晚上。没人保证以后还能组队，你先把自己的复习安排挪开。",
          ],
          effects: [{ npc: "yiwei", add: 10 }, { attr: "renyuan", add: 3 }, { stress: 9 }],
        },
        fail: {
          text: [
            "能来的时间始终错开。你陪江一苇录下现有段落，收起四个人的谱架，回去后还得补自己的任务。",
          ],
          effects: [{ npc: "yiwei", add: 5 }, { stress: 10 }],
        },
      },
      {
        label: "劝别再勉强凑人",
        sayNo: true,
        ok: {
          text: [
            "你说可以把歌留下，不必把所有人留下。江一苇点头，自己带走琴盒；你知道这晚没能给出期待的回答。",
          ],
          effects: [{ attr: "yueli", add: 3 }, { npc: "yiwei", add: -3 }, { stress: -4 }],
        },
      },
    ],
  },
  {
    id: "arc_yiwei_4",
    kind: "scene",
    pool: "arc",
    arc: "yiwei",
    beat: 4,
    title: "毕业晚会最后一首",
    scene: "graduation",
    speaker: "yiwei",
    when: { stat: "sem", gte: 7 },
    tags: ["fun", "social"],
    text: [
      "你站在毕业晚会侧台，听见主持人报出最后一首歌名。江一苇递来旧谱，页边还留着你写错后涂掉的半句话。灯光师在催就位，江一苇却先问你：要不要一起上去？这次弹完，活动室的钥匙就该交回去了。",
    ],
    choices: [
      {
        label: "抱琴一起上台",
        check: { attr: "linggan", dc: 65 },
        ok: {
          text: [
            "你数好四拍，接住熟悉的和弦。唱到那句晚风时，江一苇朝你点头，你紧绷的手直到谢幕才松开。",
          ],
          effects: [
            { flag: "on_stage" },
            { npc: "yiwei", add: 12 },
            { attr: "linggan", add: 4 },
            { stress: 8 },
          ],
        },
        fail: {
          text: [
            "你在台上漏掉一个和弦，江一苇放慢半拍等你。歌还是唱完了，你带着发烫的耳朵一起鞠躬。",
          ],
          effects: [{ flag: "on_stage" }, { npc: "yiwei", add: 7 }, { stress: 12 }],
        },
      },
      {
        label: "租设备录下全曲",
        cost: 120,
        ok: {
          text: [
            "你守在观众席录下整首歌，没去聚餐抢座。散场后，江一苇接过耳机，先听了一遍你写的那句。",
          ],
          effects: [{ npc: "yiwei", add: 8 }, { attr: "linggan", add: 3 }, { stress: 3 }],
        },
      },
    ],
  },
];

export default events;
