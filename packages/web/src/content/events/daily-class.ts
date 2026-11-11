import { BALANCE } from "@/game/balance";
import type { EventDef } from "@/game/types";

const events: EventDef[] = [
  {
    id: "daily_classroom_seven",
    kind: "scene",
    pool: "daily",
    title: "早八只来了七个人",
    scene: "classroom",
    tags: ["study"],
    when: { stat: "sem", gte: 0, lte: 3 },
    text: [
      "你推开阶梯教室的门，七张脸同时抬起来，仿佛你是来救场的嘉宾。老师看着满墙的空椅子，把签到表轻轻合上。前排还剩一个座位，后排的暖气也正好热起来，你的早餐仍藏在书包里。",
    ],
    choices: [
      {
        label: "坐前排认真听",
        check: { attr: "xueshi", dc: 32 },
        ok: {
          text: ["你跟上了推导，还得到一次当场答疑。整节课不敢打哈欠，早餐凉成了一块硬饼。"],
          effects: [{ attr: "xueshi", add: 3 }, { stress: 4 }],
        },
        fail: {
          text: ["黑板上的符号比你清醒得早。你抄满两页问号，课后还得再找时间补基础。"],
          effects: [{ attr: "xueshi", add: 1 }, { stress: 6 }],
        },
      },
      {
        label: "坐后排先缓缓",
        when: { attr: "tipo", gte: 10 },
        ok: {
          text: ["你借暖气缓过困劲，早餐总算没浪费。老师临时补讲的例题，只能下课再借笔记。"],
          effects: [{ stress: -4 }, { attr: "xueshi", add: -1 }],
        },
      },
    ],
  },
  {
    id: "daily_classroom_called",
    kind: "scene",
    pool: "daily",
    title: "老师点到你回答",
    scene: "classroom",
    speaker: "laoqin",
    tags: ["study"],
    when: {
      all: [
        { stat: "sem", gte: 0, lte: 4 },
        { npc: "laoqin", met: false },
      ],
    },
    text: [
      "你刚把掉在地上的笔捡起来，讲台上的老秦已经叫出你的名字。保温杯往桌边一放，问题跟着落下来：这一步为什么成立？前排翻书的声音停住了，投影上的公式却还留着一个能从头讲起的缺口。",
    ],
    choices: [
      {
        label: "试着从头推导",
        check: { attr: "xueshi", dc: 40 },
        ok: {
          text: ["你绕了两次才讲明白，手心全是汗。老秦点点头，让你下课把另一个思路也拿来看看。"],
          effects: [
            { meet: "laoqin" },
            { npc: "laoqin", add: 3 },
            { attr: "xueshi", add: 2 },
            { stress: 4 },
          ],
        },
        fail: {
          text: [
            "你卡在第一步，老秦没有替你往下说，而是圈出前提。下课再讲一次的约定，让你有点紧张。",
          ],
          effects: [{ meet: "laoqin" }, { attr: "xueshi", add: 1 }, { stress: 6 }],
        },
      },
      {
        label: "承认没懂再请教",
        ok: {
          text: [
            "你把没懂的位置说清，老秦留你课后补了一遍。午饭得晚些吃，这次总算知道该从哪里问。",
          ],
          effects: [
            { meet: "laoqin" },
            { npc: "laoqin", add: 1 },
            { attr: "yueli", add: 1 },
            { stress: 3 },
            {
              when: { stat: "sem", lte: BALANCE.callbacks.setupLastSem.class_help },
              then: [{ flag: "mark_class_help" }],
            },
          ],
        },
      },
    ],
  },
  {
    id: "daily_classroom_groupwork",
    kind: "scene",
    pool: "daily",
    title: "小组作业只有你在干",
    scene: "classroom",
    tags: ["study", "social"],
    when: { stat: "sem", gte: 2, lte: 6 },
    text: [
      "你打开共享文档，版本记录里又是一整页自己的名字。群里有人发收到，有人说辛苦了，空白的分工栏仍然很整齐。展示就在后天，你已经能背出每一页内容，却还没见过组员的第一段文字。",
    ],
    choices: [
      {
        label: "重排分工留记录",
        check: { attr: "renyuan", dc: 50 },
        ok: {
          text: [
            "你把任务和截止时间逐项确认，终于收到几份草稿。协调费去不少精力，今晚不必独自熬完。",
          ],
          effects: [{ attr: "renyuan", add: 2 }, { stress: 5 }],
        },
        fail: {
          text: ["群里安静到只剩你的时间表。你保留记录找助教说明，展示之外又多了一轮沟通。"],
          effects: [{ attr: "yueli", add: 1 }, { stress: 8 }],
        },
      },
      {
        label: "先做完核心部分",
        when: { attr: "xueshi", gte: 30 },
        ok: {
          text: [
            "你把核心演示做稳，边角内容仍交回各自负责。成果不会全垮，今晚的休息却得让出一块。",
          ],
          effects: [{ attr: "xueshi", add: 3 }, { stress: 9 }],
        },
      },
    ],
  },
  {
    id: "daily_classroom_sleepyphoto",
    kind: "scene",
    pool: "daily",
    title: "前排睡着被拍",
    scene: "classroom",
    tags: ["study", "social"],
    when: { stat: "sem", gte: 0, lte: 3 },
    text: [
      "你前排的同学额头一点一点，终于趴在了笔记本上。隔壁有人悄悄举起手机，聊天框里已经打好配文。老师还在讲下一页，镜头里的脸正对着你，照片一旦发出去，大概比这堂课的课件传得还快。",
    ],
    choices: [
      {
        label: "请先收起手机",
        sayNo: true,
        check: { attr: "renyuan", dc: 38 },
        ok: {
          text: [
            "你压低声音提醒，手机屏幕终于暗了。对方有点不高兴，前排至少能不留照片地睡完这一小会儿。",
          ],
          effects: [{ attr: "renyuan", add: 2 }, { stress: 4 }],
        },
        fail: {
          text: [
            "争辩声引来老师回头，你和举手机的人一起站了起来。照片没发成，课堂记录却多了你一笔。",
          ],
          effects: [{ stress: 7 }, { attr: "yueli", add: 1 }],
        },
      },
      {
        label: "轻敲桌沿叫醒",
        ok: {
          text: ["你借递橡皮的机会敲了敲桌沿，前排终于抬头。人醒了，你也漏听了后半段推导。"],
          effects: [{ stress: 2 }, { attr: "xueshi", add: -1 }],
        },
      },
    ],
  },
  {
    id: "daily_classroom_slides",
    kind: "scene",
    pool: "daily",
    title: "PPT念到下课",
    scene: "classroom",
    tags: ["study"],
    when: { stat: "sem", gte: 1, lte: 5 },
    text: [
      "你发现老师念到的每个逗号，都能在屏幕上找到。进度条才走过三分之一，下课铃已经越来越近。课件提前发在群里，你的笔记几乎成了逐字抄写，书包里的另一门习题册则露出一个诱人的角。",
    ],
    choices: [
      {
        label: "带着问题继续听",
        check: { attr: "xueshi", dc: 45 },
        ok: {
          text: [
            "你圈出三处逻辑跳跃，下课去问清其中两处。听得很费神，这一页终于不只是复制到纸上。",
          ],
          effects: [{ attr: "xueshi", add: 3 }, { stress: 5 }],
        },
        fail: {
          text: ["你盯着屏幕试图找重点，重点却像每一行都是。抄完手腕发酸，仍得回去重新梳理。"],
          effects: [{ attr: "xueshi", add: 1 }, { stress: 6 }],
        },
      },
      {
        label: "改做手边习题",
        chance: 0.7,
        ok: {
          text: [
            "你在课本后做完几道习题，给下一门课省出时间。这节课临时补的提醒，只能课后再确认。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { stress: 2 }],
        },
        fail: {
          text: ["你刚翻开习题册就被叫去复述上一页。两门内容搅在一起，最后只能低头重新跟课。"],
          effects: [{ stress: 7 }, { attr: "xueshi", add: -1 }],
        },
      },
    ],
  },
  {
    id: "daily_classroom_wronggroup",
    kind: "scene",
    pool: "daily",
    title: "调课通知发错群",
    scene: "classroom",
    tags: ["study", "social"],
    when: { stat: "sem", gte: 2, lte: 7 },
    text: [
      "你按原课表赶到教室，里面正在上完全陌生的课。走廊里站着半个班，大家手机上的最后一条通知还停在昨天。有人找到调课截图，发送对象却是上届班群；新教室离这里足足隔着两栋楼。",
    ],
    choices: [
      {
        label: "核实后通知全班",
        check: { attr: "yueli", dc: 48 },
        ok: {
          text: [
            "你联系助教确认门牌，再发了一条清楚的通知。带着同学赶到时满头汗，课也已经讲了开头。",
          ],
          effects: [{ attr: "renyuan", add: 2 }, { attr: "yueli", add: 1 }, { stress: 4 }],
        },
        fail: {
          text: [
            "你照截图带路，到了才发现楼号也写反了。重新问清后总算进门，迟到的解释还得由你来。",
          ],
          effects: [{ stress: 7 }, { attr: "yueli", add: 1 }],
        },
      },
      {
        label: "叫辆校内接驳车",
        cost: 12,
        ok: {
          text: ["你把核实过的位置发进群，搭车先赶过去。少跑一段路，落下的开场内容仍得自己补。"],
          effects: [{ stress: -2 }, { attr: "xueshi", add: -1 }],
        },
      },
    ],
  },
  {
    id: "daily_classroom_popquiz",
    kind: "scene",
    pool: "daily",
    title: "水课的随堂测验",
    scene: "classroom",
    tags: ["study"],
    when: { stat: "sem", gte: 0, lte: 3 },
    text: [
      "你带着一杯奶茶来上据说不用动笔的选修课，老师却从讲台下抱出一叠试卷。计入平时分六个字一出，最后一排同时坐直。你翻开几乎全新的课本，书页的味道比上周讲过的内容还熟悉。",
    ],
    choices: [
      {
        label: "先做会的题",
        check: { attr: "xueshi", dc: 38 },
        ok: {
          text: [
            "你从零碎印象里捞出几道答案，写到收卷才放下笔。分数勉强过得去，轻松上课的念头也没了。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { stress: 4 }],
        },
        fail: {
          text: ["你把能想到的都写满，还是空下两道大题。收卷后终于知道，这门课也得安排复习时间。"],
          effects: [{ stress: 7 }, { attr: "yueli", add: 1 }],
        },
      },
      {
        label: "交卷后补一遍课",
        ok: {
          text: ["你承认这次准备不足，课后把讲义从头过了一遍。平时分追不回来，午休也一并用完了。"],
          effects: [{ attr: "xueshi", add: 2 }, { stress: 6 }],
        },
      },
    ],
  },
  {
    id: "daily_classroom_notes",
    kind: "scene",
    pool: "daily",
    title: "借笔记要怎么开口",
    scene: "classroom",
    tags: ["study", "social"],
    when: { stat: "sem", gte: 3, lte: 7 },
    text: [
      "你复习到一半，发现笔记在最重要的章节突然只剩一个标题。隔壁座位的本子却连板书旁的小箭头都画得清楚。对方正把资料装进书包，离开前还要赶去做实验，你得想好是只借一张照片，还是认真请教。",
    ],
    choices: [
      {
        label: "拿整理提纲交换",
        check: { attr: "renyuan", dc: 52 },
        ok: {
          text: [
            "你先发出自己的整理提纲，换来缺漏章节的照片。重新誊抄花掉一晚，双方倒都补齐了空白。",
          ],
          effects: [{ attr: "xueshi", add: 3 }, { attr: "renyuan", add: 1 }, { stress: 4 }],
        },
        fail: {
          text: [
            "你的提纲恰好也是对方已经整理过的部分。最后只约到十分钟答疑，回去仍有不少内容要补。",
          ],
          effects: [{ attr: "xueshi", add: 1 }, { stress: 6 }],
        },
      },
      {
        label: "买讲义自己补齐",
        cost: 25,
        ok: {
          text: ["你去打印店装订好讲义，照着目录补笔记。没有开口的窘迫，也没有现成解释替你省力。"],
          effects: [{ attr: "xueshi", add: 2 }, { stress: 4 }],
        },
      },
    ],
  },
  {
    id: "daily_classroom_crushseat",
    kind: "scene",
    pool: "daily",
    title: "坐在心动对象后面",
    scene: "classroom",
    tags: ["study", "date"],
    when: {
      all: [
        { stat: "sem", gte: 2, lte: 7 },
        { npc: "crush", met: true },
      ],
    },
    text: [
      "你找到空座位才发现，前排坐着{crush}。书页翻过去的声音离你很近，讲台上的问题倒突然变得很远。{crush}回头借一支笔，手边还摊着同一门课的习题；你点了点头，才想起自己一直捏着笔帽。",
    ],
    choices: [
      {
        label: "约下课一起对题",
        check: { attr: "renyuan", dc: 55 },
        ok: {
          text: ["你们约好下课对答案，终于能自然地聊上几句。为了把题讲明白，你整节课都不敢走神。"],
          effects: [{ npc: "crush", add: 4 }, { attr: "xueshi", add: 1 }, { stress: 4 }],
        },
        fail: {
          text: ["你把约对题说成了借答案，又赶紧解释。{crush}笑着点头，你却紧张到漏掉半页笔记。"],
          effects: [{ npc: "crush", add: 1 }, { stress: 6 }, { attr: "xueshi", add: -1 }],
        },
      },
      {
        label: "借出笔继续听课",
        ok: {
          text: ["你把笔递过去，再把注意力拉回黑板。课听明白了，预想中的那句闲聊还是没能说出口。"],
          effects: [{ attr: "xueshi", add: 2 }, { stress: 2 }, { npc: "crush", add: -1 }],
        },
      },
    ],
  },
  {
    id: "daily_classroom_socket",
    kind: "scene",
    pool: "daily",
    title: "最后一排的插座",
    scene: "classroom",
    tags: ["study"],
    when: { stat: "sem", gte: 4, lte: 7 },
    text: [
      "你打开电脑，电量只剩百分之四。教室唯一能用的插座在最后一排，旁边已经围着三根充电线。前排的投影最清楚，后排的电源最可靠，待会儿还得交在线作业；你盯着电池图标，仿佛能靠目光充进两格。",
    ],
    choices: [
      {
        label: "协商轮流充电",
        check: { attr: "renyuan", dc: 55 },
        ok: {
          text: [
            "你们按剩余电量排好顺序，终于轮到你的插头。电脑保住了，后排看不清的板书还得课后补。",
          ],
          effects: [{ attr: "renyuan", add: 2 }, { stress: 4 }],
        },
        fail: {
          text: ["刚谈好时间，电脑就先黑了屏。你借手机完成提交，重开文档又花去一段宝贵的时间。"],
          effects: [{ stress: 7 }, { attr: "xueshi", add: -1 }],
        },
      },
      {
        label: "租电源坐回前排",
        cost: 20,
        ok: {
          text: [
            "你租来移动电源，回到能看清公式的位置。线缆缠住半张桌子，这堂课终于没被低电量打断。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { stress: 2 }],
        },
      },
    ],
  },
];

export default events;
