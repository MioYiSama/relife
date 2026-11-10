import type { EventDef } from "@/game/types";

const events: EventDef[] = [
  {
    id: "arc_juzuo_1",
    kind: "scene",
    pool: "arc",
    arc: "juzuo",
    beat: 1,
    title: "食堂门口蹭腿",
    sticker: "cat",
    scene: "canteen",
    speaker: "juzuo",
    tags: ["eat", "rest"],
    text: [
      "你端着饭刚出食堂，橘座就贴着裤脚绕了一圈，尾巴扫过你的鞋面。你往左，它也往左；你往右，它干脆横着坐下。旁边的空碗干干净净，你翻开课表，发现离下一节课还有十分钟，这位门卫却没有放行的意思。",
    ],
    choices: [
      {
        label: "买份猫粮再走",
        cost: 25,
        ok: {
          text: ["你找值班同学拿了猫粮，蹲下等橘座吃完。裤脚沾了一层毛，下一节课只能快走过去。"],
          effects: [{ npc: "juzuo", add: 7 }, { stress: -5 }],
        },
      },
      {
        label: "绕开它先赶课",
        sayNo: true,
        ok: {
          text: [
            "你把饭盒举高，侧身绕过小小的路障。橘座在原地舔爪子，你赶上课，也错过了这次蹲下来摸摸它的机会。",
          ],
          effects: [{ npc: "juzuo", add: -2 }, { stress: -3 }],
        },
      },
    ],
  },
  {
    id: "arc_juzuo_2",
    kind: "scene",
    pool: "arc",
    arc: "juzuo",
    beat: 2,
    title: "凑钱看病",
    sticker: "adhesive-bandage",
    scene: "canteen",
    speaker: "juzuo",
    tags: ["eat", "social"],
    text: [
      "你连续两天没见橘座来蹭腿，今天才在纸箱里找到它。猫粮没有动，橘座听见脚步只抬了抬头。值班同学联系好宠物医院，群里还差六百元检查费，大家正在问谁能先垫一点，谁能陪着把猫送过去。",
    ],
    choices: [
      {
        label: "垫齐检查费",
        cost: 600,
        ok: {
          text: [
            "你先补齐费用，让送医的同学不用继续等。橘座检查后留院观察，你这个月的生活费得重新精打细算。",
          ],
          effects: [{ npc: "juzuo", add: 8 }, { stress: 4 }, { attr: "yueli", add: 2 }],
        },
      },
      {
        label: "凑一份并陪诊",
        cost: 200,
        ok: {
          text: [
            "你凑上一份，抱着航空箱陪到医院。余款由群里补上，回校已经很晚，今晚原定的事情都得往后挪。",
          ],
          effects: [{ npc: "juzuo", add: 7 }, { stress: 8 }, { attr: "renyuan", add: 2 }],
        },
      },
    ],
  },
  {
    id: "arc_juzuo_3",
    kind: "scene",
    pool: "arc",
    arc: "juzuo",
    beat: 3,
    title: "冬天，它不见了",
    sticker: "paw-prints",
    scene: "gate",
    speaker: "juzuo",
    night: true,
    tags: ["rest", "social"],
    text: [
      "降温后的第三天，食堂门口的碗还是满的。你翻遍照看群的消息，最后一张照片停在前天傍晚。橘座没有来，熟悉的纸箱里也只剩一条旧毛巾。天快黑了，你拿着照片站在校门口，不知道该先往哪条路找。",
    ],
    choices: [
      {
        label: "沿背风处逐段找",
        check: { attr: "tipo", dc: 50 },
        ok: {
          text: [
            "你在旧车棚后听见微弱的猫叫，把躲在木板下的橘座抱出来。确认没有受伤后，你才发现手指冻得发疼。",
          ],
          effects: [
            { npc: "juzuo", add: 12 },
            { stress: 12 },
            { attr: "tipo", add: -2 },
            { attr: "yueli", add: 3 },
          ],
        },
        fail: {
          text: [
            "你找到手脚发僵仍没看见它，只好联系值班同学接着找。夜里群里终于传来车棚里的照片，你才慢慢放下手机。",
          ],
          effects: [{ npc: "juzuo", add: 5 }, { stress: 16 }, { attr: "tipo", add: -3 }],
        },
      },
      {
        label: "印照片发动寻找",
        cost: 150,
        ok: {
          text: [
            "你把照片送到各处值班室，守着消息逐一核对。清洁员在旧车棚找到橘座时，你已一晚上没碰原定的作业。",
          ],
          effects: [{ npc: "juzuo", add: 9 }, { attr: "renyuan", add: 3 }, { stress: 9 }],
        },
      },
    ],
  },
  {
    id: "arc_juzuo_4",
    kind: "scene",
    pool: "arc",
    arc: "juzuo",
    beat: 4,
    title: "把它安顿好",
    sticker: "house",
    scene: "graduation",
    speaker: "juzuo",
    when: { stat: "sem", gte: 6 },
    tags: ["rest", "social"],
    text: [
      "毕业搬家的箱子摞在门边，橘座又趴在你摊开的旧外套上。照看群开始找下一届值班人，几位学弟学妹问起喂食时间，你把它的病历和口粮清单整理在一起。以后不能每天走出食堂就见到它，这件事终于变得具体。",
    ],
    choices: [
      {
        label: "领养带回家",
        cost: 900,
        ok: {
          text: [
            "你确认住处允许养猫，备好用品和路上的航空箱。橘座钻进去嗅了很久，你往后的预算里也多出固定的一项。",
          ],
          effects: [
            { flag: "adopt_cat" },
            { npc: "juzuo", add: 12 },
            { stress: 8 },
            { attr: "yueli", add: 3 },
          ],
        },
      },
      {
        label: "备好口粮交接",
        cost: 120,
        ok: {
          text: [
            "你陪学弟学妹走了一遍喂食路线，把病历交到新值班人手里。橘座低头吃粮，你站了一会儿，才拎起箱子离开。",
          ],
          effects: [{ npc: "juzuo", add: 8 }, { stress: 5 }, { attr: "renyuan", add: 3 }],
        },
      },
    ],
  },
];

export default events;
