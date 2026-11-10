import type { EventDef } from "@/game/types";

const events: EventDef[] = [
  {
    id: "arc_ziheng_1",
    kind: "scene",
    pool: "arc",
    arc: "ziheng",
    beat: 1,
    title: "五点半的闹钟",
    scene: "dorm",
    speaker: "ziheng",
    tags: ["study", "rest"],
    text: [
      "五点半，周自横的闹钟在枕头底下震动。你刚翻身，床边已经伸来一张占座表，连插座的位置都标好了。",
      "“我也没多学，就早点去。”周自横压低声音，书包却装得拉不上拉链。你看看还没亮的窗外，离自己的起床时间还有整整两小时。",
    ],
    choices: [
      {
        label: "爬起来一起去",
        check: { attr: "tipo", dc: 30 },
        ok: {
          text: [
            "你顶着困意占到靠窗的座位。周自横把早餐推过来，复习表上多出你的名字，睡眠却实打实少了一截。",
          ],
          effects: [{ attr: "xueshi", add: 3 }, { stress: 6 }, { npc: "ziheng", add: 6 }],
        },
        fail: {
          text: [
            "你跟到楼下就开始打哈欠，半页书看了三遍。周自横答应明早轻点关门，今天的困意只能自己扛。",
          ],
          effects: [{ stress: 9 }, { npc: "ziheng", add: 2 }],
        },
      },
      {
        label: "拒绝占座补觉",
        sayNo: true,
        ok: {
          text: ["你说清楚自己需要睡够，请周自横调低闹钟。书包独自出了门，早餐的邀约也没再响起。"],
          effects: [{ stress: -5 }, { npc: "ziheng", add: -3 }],
        },
      },
    ],
  },
  {
    id: "arc_ziheng_2",
    kind: "scene",
    pool: "arc",
    arc: "ziheng",
    beat: 2,
    title: "甩过来的笔记",
    scene: "library",
    speaker: "ziheng",
    tags: ["study"],
    text: [
      "你正对着复习提纲发愁，周自横把一本笔记甩到桌上。四色标签从书页里探出来，目录比教材还细，封面却只写着“随便记记”。",
      "“{name}，别外传，错的地方帮我圈一下。”最后十页留着空白，等你补上漏掉的内容。闭馆广播已经响过第一遍。",
    ],
    choices: [
      {
        label: "留下互查笔记",
        check: { attr: "xueshi", dc: 45 },
        ok: {
          text: [
            "你圈出一道沿用旧公式的例题，周自横立即挪来椅子。两个人校到闭馆，晚饭只剩便利店的饭团。",
          ],
          effects: [{ attr: "xueshi", add: 4 }, { stress: 5 }, { npc: "ziheng", add: 7 }],
        },
        fail: {
          text: [
            "你把一道正确答案圈了出来，只好陪着重新推导。周自横没收回笔记，回寝的路上却还在给你讲步骤。",
          ],
          effects: [{ attr: "xueshi", add: 1 }, { stress: 8 }, { npc: "ziheng", add: 3 }],
        },
      },
      {
        label: "退回笔记自学",
        sayNo: true,
        ok: {
          text: [
            "你怕跟不上这份进度，把笔记推回去。周自横收起备用的笔，你守住自己的节奏，也得独自补完遗漏。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { stress: 5 }, { npc: "ziheng", add: -4 }],
        },
      },
    ],
  },
  {
    id: "arc_ziheng_3",
    kind: "scene",
    pool: "arc",
    arc: "ziheng",
    beat: 3,
    title: "差了零点零一",
    scene: "classroom",
    speaker: "ziheng",
    tags: ["study", "track"],
    text: [
      "教室外的楼梯间没有开灯。你推门进去，看见周自横坐在台阶上，手机停在名额公示页，分数差距只有零点零一。眼镜摘在膝头，袖口已经湿了。",
      "“我以为再早起一点就够了。”周自横没有看你。你原本赶着去自习，现在握着门把手，不知道该不该走近。",
    ],
    choices: [
      {
        label: "买水坐下陪着",
        cost: 12,
        ok: {
          text: [
            "你把水放在台阶上，陪周自横坐到情绪缓下来，再约好明天一起问问老师。今晚的复习没有完成。",
          ],
          effects: [{ attr: "yueli", add: 2 }, { stress: 4 }, { npc: "ziheng", add: 10 }],
        },
      },
      {
        label: "留句话先离开",
        sayNo: true,
        ok: {
          text: [
            "你说自己还要复习，轻轻带上门。桌上的任务按时做完，周自横回寝后却没有再提起那张公示。",
          ],
          effects: [
            { attr: "xueshi", add: 2 },
            { npc: "ziheng", add: -6 },
          ],
        },
      },
    ],
  },
  {
    id: "arc_ziheng_4",
    kind: "scene",
    pool: "arc",
    arc: "ziheng",
    beat: 4,
    title: "并肩走出考场",
    scene: "exam",
    speaker: "ziheng",
    tags: ["study", "track"],
    text: [
      "交卷铃响，你在考场门口碰见周自横。笔帽攥在手里，往常脱口而出的对答案没有出现。走廊上的人纷纷讨论最后一道题，周自横只是跟你并肩往外走。",
      "“这次先不算分，行吗？”门外有阳光，你的手机里已经弹出复习群的答案。周自横等着你把屏幕收起来。",
    ],
    choices: [
      {
        label: "关掉答案请喝水",
        cost: 20,
        ok: {
          text: [
            "你关掉群聊，买了两瓶水。周自横终于松开笔帽，跟你绕远路回寝；可能错了几题，今天暂时不查。",
          ],
          effects: [{ stress: -9 }, { npc: "ziheng", add: 10 }],
        },
      },
      {
        label: "赶去核对答案",
        ok: {
          text: [
            "你还是追上讨论题目的人，周自横在校门前停下。错题很快查清，原本并肩的路却只走了这一小段。",
          ],
          effects: [{ attr: "xueshi", add: 3 }, { stress: 6 }, { npc: "ziheng", add: -6 }],
        },
      },
    ],
  },
];

export default events;
