import type { EventDef } from "@/game/types";

const events: EventDef[] = [
  {
    id: "arc_shenmo_1",
    kind: "scene",
    pool: "arc",
    arc: "shenmo",
    beat: 1,
    title: "第十一句话",
    scene: "dorm",
    speaker: "shenmo",
    tags: ["social", "study"],
    text: [
      "你和沈默住了三个月，说过的话大概还没便利店店员多。今晚你找不到借书卡，桌边却多了一张纸条，写着卡夹在第三章，旁边还标了两处勘误。沈默从书后抬头，像是在等你拿回卡，又像是在等一句关于那本书的话。",
    ],
    choices: [
      {
        label: "坐下聊聊那本书",
        check: { attr: "xueshi", dc: 40 },
        ok: {
          text: [
            "你翻到勘误那页，沈默终于合上书解释了好一会儿。等你想起洗衣机，预约时段已经过了。",
          ],
          effects: [{ attr: "xueshi", add: 3 }, { npc: "shenmo", add: 6 }, { stress: 3 }],
        },
        fail: {
          text: [
            "你问的问题恰好在上一页。沈默指给你看，没再多说；你只好从头补读，洗衣服也耽搁下来。",
          ],
          effects: [{ attr: "xueshi", add: 1 }, { npc: "shenmo", add: 2 }, { stress: 5 }],
        },
      },
      {
        label: "道谢后继续赶作业",
        sayNo: true,
        ok: {
          text: [
            "你谢过纸条，说明今晚实在来不及聊。沈默点头翻回书页，你保住了进度，也错过这次开口的机会。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { npc: "shenmo", add: -2 }, { stress: 2 }],
        },
      },
    ],
  },
  {
    id: "arc_shenmo_2",
    kind: "scene",
    pool: "arc",
    arc: "shenmo",
    beat: 2,
    title: "没署名的温柔",
    scene: "library",
    speaker: "shenmo",
    tags: ["phone", "social"],
    text: [
      "你在图书馆刷到一条树洞回复，提醒晚归的人给自己留盏灯。对面的沈默正打出同一句话，随后把屏幕转暗。你忽然认出好几篇熟悉的文字，平时一声不响的人，在匿名区耐心接住了那么多问题。沈默看见你的视线，手停在发送键上。",
    ],
    choices: [
      {
        label: "轻声问愿不愿聊",
        check: { attr: "renyuan", dc: 45 },
        ok: {
          text: [
            "你先说不会把账号告诉任何人。沈默问你那句话会不会太生硬，你们压低声音改到闭馆才停。",
          ],
          effects: [{ attr: "linggan", add: 2 }, { npc: "shenmo", add: 7 }, { stress: 4 }],
        },
        fail: {
          text: [
            "你的问题问得太急，沈默关掉页面。你道歉并说明会保密，今晚却很难再自然地翻开那本书。",
          ],
          effects: [{ npc: "shenmo", add: -2 }, { stress: 6 }],
        },
      },
      {
        label: "放下手机递本子",
        cost: 25,
        ok: {
          text: [
            "你把新买的空白本推过去，只说写字用得上。沈默收下后轻声道谢，那个账号的事暂时留在心里。",
          ],
          effects: [
            { npc: "shenmo", add: 4 },
            { attr: "linggan", add: 1 },
          ],
        },
      },
    ],
  },
  {
    id: "arc_shenmo_3",
    kind: "scene",
    pool: "arc",
    arc: "shenmo",
    beat: 3,
    title: "把署名写回去",
    scene: "classroom",
    speaker: "shenmo",
    tags: ["study", "social"],
    text: [
      "你检查小组汇报的最后一页，发现沈默的名字被删了。主要数据明明是沈默整理的，组长却说不做展示就不算贡献。沈默攥着打印稿，只说别耽误交作业。你问能不能拿出版本记录核对，等到一个点头，才把电脑转向小组其余成员。",
    ],
    choices: [
      {
        label: "当场摆出版本记录",
        check: { attr: "renyuan", dc: 60 },
        ok: {
          text: [
            "你按日期对照修改记录，要求把署名补全。名字写回去了，组里也安静下来，之后的彩排不再轻松。",
          ],
          effects: [{ npc: "shenmo", add: 12 }, { attr: "renyuan", add: 3 }, { stress: 8 }],
        },
        fail: {
          text: [
            "组长打断你的说明，坚持先交作业。你保留文件并陪沈默约老师核对，争执耗掉了整段午休。",
          ],
          effects: [{ npc: "shenmo", add: 7 }, { stress: 12 }],
        },
      },
      {
        label: "陪着找老师核对",
        ok: {
          text: [
            "你不在群里继续争论，陪沈默整理材料交给老师。事情需要等回复，你也得补上错过的复习时间。",
          ],
          effects: [{ npc: "shenmo", add: 8 }, { attr: "xueshi", add: 3 }, { stress: 7 }],
        },
      },
    ],
  },
  {
    id: "arc_shenmo_4",
    kind: "scene",
    pool: "arc",
    arc: "shenmo",
    beat: 4,
    title: "信封上只有你的名字",
    scene: "dorm",
    speaker: "shenmo",
    tags: ["social"],
    text: [
      "你回到宿舍，桌上多了一个手写姓名的信封。沈默坐在不远处，低头把笔帽扣了又打开。信里写到那次小组作业，也写到平时没说出口的感谢，最后一行是：有些话我说得慢，谢谢你愿意等。你读完抬头，发现沈默还在等你的反应。",
    ],
    choices: [
      {
        label: "买信纸认真回信",
        cost: 20,
        ok: {
          text: [
            "你买来信纸，写下自己的笨拙和感谢，几次重写到深夜。沈默收好回信，你的作业只能明早再补。",
          ],
          effects: [{ npc: "shenmo", add: 12 }, { attr: "linggan", add: 3 }, { stress: 5 }],
        },
      },
      {
        label: "约顿饭当面回应",
        cost: 45,
        ok: {
          text: [
            "你请沈默吃饭，照着信一件件说起自己的感受。开口比落笔更难，你们吃得很慢，错过了晚间自习。",
          ],
          effects: [{ npc: "shenmo", add: 10 }, { attr: "renyuan", add: 3 }, { stress: 6 }],
        },
      },
    ],
  },
];

export default events;
