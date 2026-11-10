import type { EventDef } from "@/game/types";

const events: EventDef[] = [
  {
    id: "arc_xiaoman_1",
    kind: "scene",
    pool: "arc",
    arc: "xiaoman",
    beat: 1,
    title: "人均三百的晚饭",
    scene: "gate",
    speaker: "xiaoman",
    tags: ["eat", "social"],
    text: [
      "白小满在寝室群里发来餐厅定位，说今晚请全寝吃饭。你点开菜单，人均三百，连一盘拍黄瓜都需要重新认识。校门口，白小满已经替大家叫好车。",
      "“别算了，饭钱我出。”白小满挨个确认口味，又问你要不要一起走。你原本打算用这顿饭的时间，把月底的账仔细算完。",
    ],
    choices: [
      {
        label: "分摊车费赴约",
        cost: 60,
        ok: {
          text: [
            "你抢着付了来回车费，白小满没再推让，记住了你爱吃的菜。晚饭很尽兴，月底的预算却更紧了。",
          ],
          effects: [
            { attr: "renyuan", add: 3 },
            { npc: "xiaoman", add: 6 },
          ],
        },
      },
      {
        label: "谢绝饭局留校",
        sayNo: true,
        ok: {
          text: [
            "你说今晚想留在学校，白小满取消了一个座位。账算清了，寝室后来聊起那顿饭，你只能听着笑。",
          ],
          effects: [{ stress: -4 }, { npc: "xiaoman", add: -3 }],
        },
      },
    ],
  },
  {
    id: "arc_xiaoman_2",
    kind: "scene",
    pool: "arc",
    arc: "xiaoman",
    beat: 2,
    title: "饭桌上的自我介绍",
    scene: "gate",
    speaker: "xiaoman",
    tags: ["social", "eat", "work"],
    text: [
      "白小满带你去参加一场校友饭局，路上先教你记名字。到门口，你又看了一遍手机里的自我介绍，还是觉得“在读”后面空得有点多。",
      "有人见面先夸白小满家里条件好，白小满笑着把话题转到你做过的作业：“{name}，讲讲你的那个想法？”你接过话，也接住一桌人的目光。",
    ],
    choices: [
      {
        label: "接过话介绍作品",
        check: { attr: "renyuan", dc: 45 },
        ok: {
          text: [
            "你讲清楚做过什么，也把白小满负责的部分说出来。桌边终于有人认真追问，整顿饭你却不敢放松筷子。",
          ],
          effects: [
            { attr: "renyuan", add: 3 },
            { attr: "yueli", add: 2 },
            { stress: 6 },
            { npc: "xiaoman", add: 7 },
          ],
        },
        fail: {
          text: [
            "你一紧张把开头讲了两遍，白小满替你补上遗漏。终于讲完时菜已经凉了，回校路上你还在懊恼措辞。",
          ],
          effects: [{ attr: "yueli", add: 1 }, { stress: 9 }, { npc: "xiaoman", add: 3 }],
        },
      },
      {
        label: "借故退席先走",
        sayNo: true,
        ok: {
          text: [
            "你说还有作业，提前离席。白小满替你向桌边解释，后来类似的饭局邀请只留在群里，没有再单独问你。",
          ],
          effects: [{ stress: -5 }, { npc: "xiaoman", add: -4 }],
        },
      },
    ],
  },
  {
    id: "arc_xiaoman_3",
    kind: "scene",
    pool: "arc",
    arc: "xiaoman",
    beat: 3,
    title: "晚班结束以后",
    scene: "gate",
    speaker: "xiaoman",
    tags: ["work", "eat", "social"],
    text: [
      "你在校门口的饮品店看见白小满，围裙还没解，正在核对交班账目。等店门关上，白小满才告诉你，家里的生意出了问题，生活费已经停了。",
      "“排了晚班，白天还能上课。”白小满揉着手腕，没有提借钱，只问你能不能陪着吃点东西。你看见手机上还有一条没回的邀约。",
    ],
    choices: [
      {
        label: "买晚饭坐下聊",
        cost: 40,
        ok: {
          text: [
            "你买来两份热饭，听白小满讲排班和家里的近况，没有急着给建议。回寝已经很晚，原来的邀约也错过了。",
          ],
          effects: [{ attr: "yueli", add: 2 }, { stress: 5 }, { npc: "xiaoman", add: 10 }],
        },
      },
      {
        label: "婉拒晚饭赶赴约",
        sayNo: true,
        ok: {
          text: [
            "你说已经约好人，让白小满记得吃饭。聚会照常热闹，回寝时那件围裙已经洗好，近况没有再说给你听。",
          ],
          effects: [{ stress: -4 }, { npc: "xiaoman", add: -6 }],
        },
      },
    ],
  },
  {
    id: "arc_xiaoman_4",
    kind: "scene",
    pool: "arc",
    arc: "xiaoman",
    beat: 4,
    title: "合伙，或者道别",
    scene: "gate",
    speaker: "xiaoman",
    tags: ["work", "social", "track"],
    text: [
      "白小满把一份校园纪念品的小单预算递给你，供应商、工期和分工都写在纸上。第一批样品还缺六百元，订单可能退，垫的钱也可能收不回来。",
      "“想找你合伙。不方便也直说，我再改计划。”校门外停着搬行李的车，你也有自己的去向。白小满没有催，只等你看完最后一页。",
    ],
    choices: [
      {
        label: "接下合伙邀请",
        cost: 600,
        ok: {
          text: [
            "你和白小满把分工、亏损上限写清，付下样品费。第一单尚未交货，你的空闲时间和六百元已经押进去了。",
          ],
          effects: [{ attr: "yueli", add: 4 }, { stress: 9 }, { npc: "xiaoman", add: 10 }],
        },
      },
      {
        label: "道别各走一程",
        sayNo: true,
        ok: {
          text: [
            "你说出自己要走的方向，帮白小满把行李放上车。预算单收回包里，往后少了共同的事，联系也需要另外找理由。",
          ],
          effects: [{ attr: "yueli", add: 2 }, { stress: -3 }, { npc: "xiaoman", add: -4 }],
        },
      },
    ],
  },
];

export default events;
