import type { EventDef } from "@/game/types";

const events: EventDef[] = [
  {
    id: "arc_xiazhi_1",
    kind: "scene",
    pool: "arc",
    arc: "xiazhi",
    beat: 1,
    title: "招新摊位的传单",
    sticker: "megaphone",
    scene: "fair",
    speaker: "xiazhi",
    tags: ["club", "social"],
    text: [
      "你路过招新摊位，夏栀递来一张传单，另一只手还按着快被风吹跑的报名表。胶带缠在袖口，扩音器正循环播放半句没录完的介绍。夏栀认出你，笑着问能不能帮忙撑十分钟，隔壁的抽奖已经开始排队。",
    ],
    choices: [
      {
        label: "接过扩音器",
        check: { attr: "renyuan", dc: 35 },
        ok: {
          text: [
            "你总算把缺掉的半句补全，摊前围来几位新生。抽奖奖品已经发完，夏栀给你留了一瓶温水。",
          ],
          effects: [{ attr: "renyuan", add: 3 }, { npc: "xiazhi", add: 7 }, { stress: 4 }],
        },
        fail: {
          text: [
            "扩音器把你的清嗓声放得格外响。夏栀接回话筒，示意你帮忙递表；你一直忙到抽奖结束。",
          ],
          effects: [{ npc: "xiazhi", add: 4 }, { stress: 6 }],
        },
      },
      {
        label: "收好传单先走",
        sayNo: true,
        ok: {
          text: [
            "你说今天还要赶下一场活动。夏栀点头，把报名截止时间圈出来；这次摊位只能继续少个人手。",
          ],
          effects: [{ stress: -3 }, { npc: "xiazhi", add: -2 }],
        },
      },
    ],
  },
  {
    id: "arc_xiazhi_2",
    kind: "scene",
    pool: "arc",
    arc: "xiazhi",
    beat: 2,
    title: "第一场活动",
    sticker: "clipboard",
    scene: "clubroom",
    speaker: "xiazhi",
    tags: ["club", "social"],
    text: [
      "活动前一小时，你发现借来的投影仪和电脑不认彼此，报名表还少印了二十份。夏栀把流程单递给你，没有直接接管，只说：‘这场你来定，我在。’教室外已经有人探头，你第一次觉得负责人这三个字有点沉。",
    ],
    choices: [
      {
        label: "改成无投影开场",
        check: { attr: "linggan", dc: 45 },
        ok: {
          text: [
            "你让大家先围成一圈，破冰比幻灯片还顺利。收场时才发现一直没吃晚饭，夏栀陪你清点到最后。",
          ],
          effects: [{ attr: "linggan", add: 3 }, { npc: "xiazhi", add: 8 }, { stress: 6 }],
        },
        fail: {
          text: [
            "第一轮冷场持续了半分钟，夏栀接住一个问题才慢慢热起来。活动办完了，你还得补写一份复盘。",
          ],
          effects: [{ attr: "yueli", add: 2 }, { npc: "xiazhi", add: 4 }, { stress: 9 }],
        },
      },
      {
        label: "花钱补齐物料",
        cost: 180,
        ok: {
          text: [
            "你跑去打印店，又租来一根转接线，开场终于准点。夏栀帮你记好垫款，报销能不能批还要等通知。",
          ],
          effects: [{ npc: "xiazhi", add: 6 }, { attr: "yueli", add: 2 }, { stress: 3 }],
        },
      },
    ],
  },
  {
    id: "arc_xiazhi_3",
    kind: "scene",
    pool: "arc",
    arc: "xiazhi",
    beat: 3,
    title: "毕业前的夜聊",
    sticker: "crescent-moon",
    scene: "rooftop",
    speaker: "xiazhi",
    night: true,
    when: { flag: "crush_xiazhi" },
    tags: ["club", "social", "date"],
    text: [
      "夏栀把社团钥匙放到你掌心，说毕业后的住处还没定下来。楼下排练室的灯一盏盏熄灭，你问以后还能不能常见面，夏栀停了一会儿，说得看路有多远。你握着那串钥匙，知道今晚总得说点真正想说的话。",
    ],
    choices: [
      {
        label: "认真说喜欢",
        check: { attr: "renyuan", dc: 55 },
        ok: {
          text: [
            "夏栀听完，问你愿不愿意一起慢慢试。你点头，把以后探望的时间也写进安排，知道这份答应需要照顾。",
          ],
          effects: [
            { flag: "confessed" },
            { flag: "dating" },
            { addCard: "date" },
            { npc: "xiazhi", add: 10 },
            { stress: 5 },
          ],
        },
        fail: {
          text: [
            "夏栀说很珍惜你，但没办法答应这份喜欢。你把钥匙收好，给自己留了一个安静走回宿舍的晚上。",
          ],
          effects: [
            { flag: "confessed" },
            { npc: "xiazhi", add: -3 },
            { stress: 12 },
            { attr: "yueli", add: 3 },
          ],
        },
      },
      {
        label: "只谈交接的事",
        ok: {
          text: [
            "你问起物料放在哪个柜子，把想说的话换成了一条条笔记。事情都问清了，最在意的问题却还留着。",
          ],
          effects: [{ npc: "xiazhi", add: -3 }, { attr: "yueli", add: 2 }, { stress: 3 }],
        },
      },
    ],
  },
  {
    id: "arc_xiazhi_3f",
    kind: "scene",
    pool: "arc",
    arc: "xiazhi",
    beat: 3,
    title: "交接后的夜聊",
    sticker: "key",
    scene: "clubroom",
    speaker: "xiazhi",
    night: true,
    when: { not: { flag: "crush_xiazhi" } },
    tags: ["club", "social"],
    text: [
      "夏栀把最后一箱物料封好，却迟迟没关社团教室的灯。毕业材料催了一轮又一轮，大家都默认这个总能张罗好一切的前辈也已经安排好未来。你坐在空桌旁，听见夏栀说：‘其实我也不知道下一步怎么办。’",
    ],
    choices: [
      {
        label: "留下听完再走",
        cost: 25,
        ok: {
          text: [
            "你买来热粥，没有急着出主意。夏栀慢慢说起没通过的面试，等你们锁门时，你已错过原定的复习时间。",
          ],
          effects: [{ npc: "xiazhi", add: 9 }, { attr: "yueli", add: 3 }, { stress: 4 }],
        },
      },
      {
        label: "约好明天再聊",
        ok: {
          text: [
            "你说今晚得先交作业，把明天的空档发过去。夏栀答应了，只是这会儿还得独自坐一会儿。",
          ],
          effects: [{ npc: "xiazhi", add: -2 }, { stress: -5 }, { attr: "xueshi", add: 2 }],
        },
      },
    ],
  },
  {
    id: "arc_xiazhi_4",
    kind: "scene",
    pool: "arc",
    arc: "xiazhi",
    beat: 4,
    title: "异地来信",
    sticker: "envelope",
    scene: "phone",
    speaker: "xiazhi",
    tags: ["social", "track", "date"],
    text: [
      "夏栀寄来一封信，信封里夹着新住处附近的车票。信里没有写顺利，只写第一次做饭忘了买盐，周末终于找到一条能散步的河。你把信摊在桌上，旁边是自己的去向材料，想回的话比手机屏幕装得下的还多。",
    ],
    choices: [
      {
        label: "准备去同一座城",
        when: { all: [{ flag: "dating" }, { flag: "crush_xiazhi" }] },
        cost: 600,
        ok: {
          text: [
            "你告诉夏栀，想把这座城加入去向，随后重写申请、核算房租。靠近彼此有了具体的日期，旧计划也得舍掉一部分。",
          ],
          effects: [
            { flag: "follow_love" },
            { npc: "xiazhi", add: 10 },
            { track: -8 },
            { stress: 10 },
          ],
        },
      },
      {
        label: "寄回自己的近况",
        cost: 20,
        ok: {
          text: [
            "你写下自己的安排，也把最近不顺利的事放进信里。邮票贴歪了一点，想立刻得到回答的心情还得等几天。",
          ],
          effects: [
            { attr: "yueli", add: 3 },
            { stress: 3 },
            {
              when: { all: [{ flag: "dating" }, { flag: "crush_xiazhi" }] },
              then: [{ npc: "xiazhi", add: 9 }],
              else: [{ npc: "xiazhi", add: 6 }],
            },
          ],
        },
      },
      {
        label: "约好放假去探望",
        cost: 300,
        ok: {
          text: [
            "你圈出假期的一天，问河边有没有适合坐下聊天的地方。车费先从生活费里留出来，假期的安排也少了一点余地。",
          ],
          effects: [{ npc: "xiazhi", add: 8 }, { attr: "renyuan", add: 3 }, { stress: -5 }],
        },
      },
    ],
  },
];

export default events;
