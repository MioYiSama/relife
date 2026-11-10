import type { EventDef } from "@/game/types";

const events: EventDef[] = [
  {
    id: "arc_laoqin_1",
    kind: "scene",
    pool: "arc",
    arc: "laoqin",
    beat: 1,
    title: "课后被叫住",
    sticker: "teacup-without-handle",
    scene: "classroom",
    speaker: "laoqin",
    tags: ["study", "track"],
    text: [
      "你刚把书塞进包，老秦就在讲台边叫住你，保温杯盖还没拧紧。你先在心里排查了一遍最近有没有翘课，老秦却指着作业问：‘这个解法，自己想的？’走廊里的人快走光了，最后一班校车还有十五分钟。",
    ],
    choices: [
      {
        label: "留下推一遍",
        check: { attr: "xueshi", dc: 40 },
        ok: {
          text: [
            "你把关键一步写在黑板上，老秦追问了两个条件。校车已经开走，你多走一段路，也多记下一份阅读材料。",
          ],
          effects: [{ attr: "xueshi", add: 4 }, { npc: "laoqin", add: 7 }, { stress: 5 }],
        },
        fail: {
          text: [
            "你写到一半才发现漏了边界条件。老秦让你别擦，照着错误讲完；回去得重做，校车也没赶上。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { npc: "laoqin", add: 3 }, { stress: 7 }],
        },
      },
      {
        label: "说明赶车先走",
        sayNo: true,
        ok: {
          text: [
            "你说今天得先赶车，老秦把问题写在作业角上，让你下次带来。校车赶上了，没讲完的推导还得自己补。",
          ],
          effects: [{ stress: -3 }, { npc: "laoqin", add: -2 }],
        },
      },
    ],
  },
  {
    id: "arc_laoqin_2",
    kind: "scene",
    pool: "arc",
    arc: "laoqin",
    beat: 2,
    title: "进组打杂",
    sticker: "microscope",
    scene: "lab",
    speaker: "laoqin",
    tags: ["study", "track"],
    text: [
      "你第一次进组，领到的不是课题，是一个装着历年数据的文件夹。里面有三个‘最终版’，日期最早的那个后面还跟着‘真的’。老秦把椅子拖过来，要你先查清缺失数据，周五组会前交一张能看懂的表。",
    ],
    choices: [
      {
        label: "逐项核对原始记录",
        check: { attr: "xueshi", dc: 55 },
        ok: {
          text: [
            "你找出两处重复录入，把出处都标在表边。老秦第一次在组会上提到你的名字，周末的空档也基本用完了。",
          ],
          effects: [{ attr: "xueshi", add: 4 }, { npc: "laoqin", add: 8 }, { stress: 8 }],
        },
        fail: {
          text: [
            "你把缺失值和零混到了一起，整张表得重查。老秦陪你看完第一列，余下的工作还要占去一个周末。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { npc: "laoqin", add: 4 }, { stress: 10 }],
        },
      },
      {
        label: "限定工时慢慢查",
        when: { attr: "xueshi", gte: 35 },
        ok: {
          text: [
            "你和老秦商量先交完整的一部分，不赶着填满表格。休息时间保住了，这次组会也就轮不到你报告。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { npc: "laoqin", add: 3 }, { stress: 4 }],
        },
      },
      {
        label: "谢绝这次进组",
        sayNo: true,
        ok: {
          text: [
            "你把文件夹退回去，说目前顾不过来。老秦没多劝，只让你先把课学稳；这段进组的机会暂时放下了。",
          ],
          effects: [{ npc: "laoqin", add: -5 }, { stress: -6 }],
        },
      },
    ],
  },
  {
    id: "arc_laoqin_3",
    kind: "scene",
    pool: "arc",
    arc: "laoqin",
    beat: 3,
    title: "论文被拒",
    sticker: "page-facing-up",
    scene: "lab",
    speaker: "laoqin",
    when: { stat: "sem", gte: 5 },
    tags: ["study", "track"],
    text: [
      "拒稿邮件停在屏幕上，你把审稿意见读了三遍，还是先看见那句不予录用。几个月整理的数据都在旁边，连文件夹都没合上。老秦放下保温杯，说先别急着证明审稿人错了，问你愿不愿意一起把问题逐条核实。",
    ],
    choices: [
      {
        label: "补完实验再投",
        check: { attr: "xueshi", dc: 80 },
        ok: {
          text: [
            "你补齐实验，重写结论，和老秦逐项回复意见。再投后的录用邮件终于到了，这段日子挤掉了不少休息。",
          ],
          effects: [
            { flag: "paper_accepted" },
            { attr: "xueshi", add: 6 },
            { npc: "laoqin", add: 12 },
            { stress: 15 },
          ],
        },
        fail: {
          text: [
            "补做的实验仍支撑不了原来的结论，你们决定不再强投。老秦陪你缩小问题，眼下还没有一篇录用论文。",
          ],
          effects: [{ attr: "xueshi", add: 4 }, { npc: "laoqin", add: 6 }, { stress: 16 }],
        },
      },
      {
        label: "先停一周再整理",
        ok: {
          text: [
            "你把审稿意见存好，和老秦约定下周再谈。身体能先缓一缓，这轮投稿的窗口也只能放过去了。",
          ],
          effects: [{ stress: -12 }, { npc: "laoqin", add: 4 }, { track: -5 }],
        },
      },
    ],
  },
  {
    id: "arc_laoqin_4",
    kind: "scene",
    pool: "arc",
    arc: "laoqin",
    beat: 4,
    title: "推荐信",
    sticker: "envelope",
    scene: "lab",
    speaker: "laoqin",
    when: { stat: "sem", gte: 6 },
    tags: ["study", "track"],
    text: [
      "老秦把推荐信转给你核对，里面没写什么漂亮的空话，只记着你重查过的数据和一次没有敷衍过去的失败。你在办公室门口站了一会儿，才发现自己已经很少害怕被叫住。老秦拧上杯盖，问材料还缺不缺什么。",
    ],
    choices: [
      {
        label: "当面说声谢谢",
        when: { npc: "laoqin", gte: 80 },
        ok: {
          text: [
            "你把那次想放弃的经历也说出来，认真道了谢。谈话比预计久，你得赶回去补材料，但这次没有把话咽下去。",
          ],
          effects: [{ flag: "thanked" }, { npc: "laoqin", add: 12 }, { track: 5 }, { stress: 4 }],
        },
      },
      {
        label: "核完材料赶申请",
        ok: {
          text: [
            "你核对好名字和日期，抱着电脑赶去提交。申请总算没误，那句准备了很久的谢谢却又留到了下一次。",
          ],
          effects: [{ track: 7 }, { stress: 7 }, { npc: "laoqin", add: -2 }],
        },
      },
      {
        label: "谢绝推荐换条路",
        sayNo: true,
        ok: {
          text: [
            "你说明自己想选另一条路，没有拿走推荐信。老秦听完让你想清楚再做；现成的支持少了，决定也得自己承担。",
          ],
          effects: [
            { attr: "yueli", add: 5 },
            { track: -6 },
            { npc: "laoqin", add: -4 },
            { stress: 5 },
          ],
        },
      },
    ],
  },
];

export default events;
