import { BALANCE } from "@/game/balance";
import type { EventDef } from "@/game/types";

const C = BALANCE.crises;
const events: EventDef[] = [
  {
    id: "crisis_breakdown",
    kind: "scene",
    pool: "crisis",
    title: "今天先停一下",
    sticker: "adhesive-bandage",
    scene: "dorm",
    text: [
      "你坐在桌前，打开文档又关掉，连回一条消息都觉得费劲。室友把外卖放到你手边，问要不要陪你出去坐坐。最近堆在一起的事情已经超出你能处理的份量，今天不用证明自己还能撑多久，先找个安全的地方休息。",
    ],
    again: [
      "你又坐在桌前发了很久的呆，屏幕上的几行字看过一遍还是接不上，连起身倒水都要缓一缓。这样的难受再次出现，不必急着把事情做完，先停下来休息，也可以请室友陪你去找辅导员。",
    ],
    choices: [
      {
        label: "找辅导员聊聊",
        ok: {
          text: ["你说得有点断续，辅导员先陪你整理眼前的事情，再约好下一次见面的时间。"],
          effects: [{ stress: -12 }, { attr: "yueli", add: 1 }],
        },
      },
      {
        label: "回家休息两天",
        cost: 200,
        ok: {
          text: ["你收了一个小包，路上没有打开任务群。事情还没消失，但有人等着你吃饭。"],
          effects: [{ stress: -10 }, { counter: "callHome", add: 1 }],
        },
      },
      {
        label: "试着硬撑一会",
        check: { attr: "tipo", dc: C.endureDc },
        ok: {
          text: ["你只做完最紧急的一件事就停下，给室友发了消息，接下来仍需要好好休息。"],
          effects: [{ attr: "tipo", add: -2 }, { stress: -2 }],
        },
        fail: {
          text: ["你发现连最小的一步都很难，终于合上电脑，请室友陪你去找辅导员。"],
          effects: [{ stress: -6 }, { npc: "roommate_random", add: 3 }],
        },
      },
    ],
  },
  {
    id: "crisis_broke_1",
    kind: "scene",
    pool: "crisis",
    title: "余额比饭卡还薄",
    sticker: "coin",
    scene: "canteen",
    text: [
      "你打开付款页面，余额前面的负号没有因为刷新而消失。食堂窗口正在换下一盘菜，你端着空餐盘往旁边让了让。这个月的账单比记忆长，先得把今天的饭和接下来的固定开销安排好，再考虑别的花费。",
    ],
    again: [
      "你又在付款时盯住了余额，餐盘已经端在手里，只好先退到队伍旁边，把这周要用的钱重新算一遍。手头紧的事情再次找上来，今天的饭和固定开销仍得先安排好，需要帮忙也可以直接开口。",
    ],
    choices: [
      {
        label: "申请临时勤工岗",
        when: { attr: "tipo", gte: 15 },
        ok: {
          text: ["你领到整理库房的临时工作，饭钱有了着落，原本空着的半天也排进了值班表。"],
          effects: [{ money: 500 }, { stress: 6 }, { counter: "work", add: 1 }],
        },
      },
      {
        label: "联系家里说明情况",
        ok: {
          text: ["你把收支说清楚，没有只发一句没钱。电话那头先帮你补上今天的饭钱。"],
          effects: [{ money: 300 }, { stress: 4 }, { counter: "callHome", add: 1 }],
        },
      },
      {
        label: "暂停额外开销",
        sayNo: true,
        ok: {
          text: ["你取消几笔可有可无的消费，去申请校内餐补。眼前暂缓了，账还得慢慢补。"],
          effects: [{ money: 200 }, { attr: "yueli", add: 1 }, { stress: 3 }],
        },
      },
    ],
  },
  {
    id: "crisis_broke_2",
    kind: "scene",
    pool: "crisis",
    title: "借钱的话卡在输入框",
    sticker: "handshake",
    scene: "dorm",
    text: [
      "你在聊天框里打出借钱两个字，又往前加了一句在吗。对方的头像一直亮着，账单的日期也没给你留太多余地。借一笔钱能解眼前的急，却不能假装还款日不存在，你得先说明用途，也把能做到的归还时间说清楚。",
    ],
    again: [
      "你又打开聊天框，借钱的话停在输入框里，账单上的日期却不会跟着往后挪。上次的难处还让你记得开口有多犹豫，眼前仍要重新核对需要的金额和能归还的时间，再决定向室友求助还是另找办法。",
    ],
    choices: [
      {
        label: "说明用途和还款日",
        check: { attr: "renyuan", dc: C.borrowDc },
        ok: {
          text: ["你把金额和日期写清楚，室友转来应急的钱。你把还款提醒放在日历最上面。"],
          effects: [
            { money: 600 },
            { npc: "roommate_random", add: -2 },
            { flag: "borrowed_money" },
          ],
        },
        fail: {
          text: ["你问到的室友也手头紧，没能借到钱。你说明理解，再去查学校的应急补助。"],
          effects: [{ stress: 5 }, { attr: "yueli", add: 1 }],
        },
      },
      {
        label: "先不向室友开口",
        sayNo: true,
        ok: {
          text: ["你删掉输入框里的话，报名周末搬书的兼职。钱来得慢一点，休息也少了一段。"],
          effects: [{ money: 350 }, { stress: 7 }, { counter: "work", add: 1 }],
        },
      },
    ],
  },
  {
    id: "crisis_sick",
    kind: "scene",
    pool: "crisis",
    title: "体温计响了",
    sticker: "thermometer",
    scene: "dorm",
    text: [
      "你把被子拉到肩头，手机上的待办还在不停提醒。室友递来的体温计响了，读数比你嘴里的没事更诚实。窗边的水杯已经凉透，你得把看病和休息排到前面，今天少完成几项任务，也比拖着身体继续耗下去好。",
    ],
    again: [
      "你又把体温计放到桌边，待办提醒亮起来时，身体的不舒服也没有因为看过一眼就轻下来。这样的状况再次打断安排，先把今天能推迟的事放下，给看病和休息留出时间，需要照应也可以请室友帮忙。",
    ],
    choices: [
      {
        label: "去校医院看看",
        cost: 100,
        ok: {
          text: ["你按医嘱拿药休息，给任课老师发了请假说明。今天的进度先让给身体。"],
          effects: [{ attr: "tipo", add: 4 }, { stress: -4 }, { blockSlots: 1 }],
        },
      },
      {
        label: "请室友陪着休息",
        when: { attr: "tipo", lte: 20 },
        ok: {
          text: ["你请室友帮忙送来水和饭，先安心躺下。症状没缓解就去就诊，不再赌一晚上。"],
          effects: [
            { attr: "tipo", add: 2 },
            { npc: "roommate_random", add: 3 },
            { blockSlots: 1 },
          ],
        },
      },
      {
        label: "推掉今天的安排",
        sayNo: true,
        ok: {
          text: ["你把几条邀请逐一回绝，留出完整的休息时间，错过的事情等恢复后再商量。"],
          effects: [{ stress: -8 }, { blockSlots: 1 }],
        },
      },
    ],
  },
  {
    id: "crisis_retake",
    kind: "scene",
    pool: "crisis",
    title: "又一次走进这间考场",
    sticker: "memo",
    scene: "exam",
    text: [
      "你拿着补考通知找到教室，门口贴的座位表只有薄薄一张。上次没写出的那道题还记得，这次总算把对应的章节翻完了。监考老师开始发卷，你把旧成绩留在书包里，眼前这一份仍需要自己逐题写过去。",
    ],
    again: [
      "你又拿着补考通知走到教室门口，座位表贴在原来的位置，书包里的笔碰着水杯响了一声。这种等待发卷的感觉并不陌生，眼前的题目仍要重新面对，你把通知折好，先确认这一场考试的安排。",
    ],
    choices: [
      {
        label: "按复习顺序作答",
        check: { attr: "xueshi", dc: BALANCE.finals.expected },
        ok: {
          text: ["你把最后一道题的步骤补齐，终于通过补考。旧分数还在记录里，重修暂时不用排了。"],
          effects: [{ stress: -5 }, { flag: "retake_passed" }],
        },
        fail: {
          text: ["你没能通过这次补考，下学期需要安排重修。先记下薄弱章节，再去确认课表。"],
          effects: [{ stress: 8 }, { counter: "retakePending", add: 1 }],
        },
      },
      {
        label: "接受重修再补基础",
        sayNo: true,
        ok: {
          text: ["你不再赌这一次能蒙过，先确认重修安排。多花一段时间，把缺的基础补回来。"],
          effects: [{ counter: "retakePending", add: 1 }, { stress: -2 }],
        },
      },
    ],
  },
  {
    id: "crisis_counselor",
    kind: "scene",
    pool: "crisis",
    title: "辅导员请你坐下",
    sticker: "chair",
    scene: "classroom",
    text: [
      "你在办公室门口敲了两下，辅导员把考勤记录转过来。上面几次缺席都有日期，已经没法用记错教室一笔带过。桌边给你留了一把椅子，你需要说明最近的情况，也要对接下来怎么上课给出能落实的安排。",
    ],
    again: [
      "你又在办公室门口敲了两下，辅导员翻开考勤记录，把椅子往桌边挪了挪。缺席的问题再次摆到面前，上次谈过什么并不能替代眼前的说明，你需要看清这次的日期，也想好接下来能做到的安排。",
    ],
    choices: [
      {
        label: "说明情况并改课表",
        check: { attr: "renyuan", dc: C.explainDc },
        ok: {
          text: ["你承认缺席，也说清楚卡住的地方，约好按周回报出勤，不再只保证下次一定。"],
          effects: [{ stress: 4 }, { flag: "attendance_plan" }],
        },
        fail: {
          text: ["你越解释越乱，辅导员先记下这次约谈，再让你补交书面说明和实际课表。"],
          effects: [{ stress: 8 }, { queue: "crisis_chufen" }],
        },
      },
      {
        label: "接下书面整改要求",
        ok: {
          text: ["你把要补的说明记下来，这次谈话没有让记录消失，之后得按约定处理出勤。"],
          effects: [{ stress: 6 }, { flag: "attendance_plan" }],
        },
      },
    ],
  },
  {
    id: "crisis_chufen",
    kind: "scene",
    pool: "crisis",
    title: "通知上写着你的名字",
    sticker: "warning",
    scene: "classroom",
    text: [
      "你收到处分通知，第一反应是把附件关掉，过一会儿又重新点开。事实、流程和申诉日期都列在纸上，签收不代表不许说明情况。你需要读完每一项，承担已经发生的事，也确认还有哪些问题可以按程序讲清楚。",
    ],
    again: [
      "你又收到一份写着自己名字的处分通知，点开附件时，先看了一眼落款和需要回复的日期。熟悉的流程没有让这张纸变轻，你仍要逐项核对这次列出的事实，确认整改要求，以及按程序补充说明的机会。",
    ],
    choices: [
      {
        label: "签收并落实整改",
        when: { stat: "sem", gte: 0 },
        ok: {
          text: ["你把通知收进文件夹，按要求开始整改。记录已经留下，接下来的行动仍然重要。"],
          effects: [{ counter: "chufen", add: 1 }, { stress: 8 }],
        },
      },
      {
        label: "按程序补充说明",
        cost: 50,
        ok: {
          text: ["你打印相关材料并递交说明，处分记录暂不改变，至少把需要核实的事实交代清楚。"],
          effects: [{ counter: "chufen", add: 1 }, { stress: 5 }, { attr: "yueli", add: 1 }],
        },
      },
    ],
  },
  {
    id: "crisis_breakup",
    kind: "scene",
    pool: "crisis",
    title: "这次需要说清楚",
    sticker: "broken-heart",
    scene: "rooftop",
    night: true,
    text: [
      "你和{crush}约在熟悉的地方见面，聊天却总在很短的句子后停住。最近那些没回复的消息和错开的安排，终于不能再靠一句忙完就好略过。风把衣角吹起来，你把手机收进口袋，准备听完，也把自己的话说清楚。",
    ],
    again: [
      "你又和{crush}坐下来谈彼此的关系，手机放在一旁，话题还是绕回最近错开的安排和没接上的消息。这样的谈话已经不陌生，但眼前的感受不能直接套用上次的回答，你准备听清楚，也把自己的想法说完。",
    ],
    choices: [
      {
        label: "认真听完再道别",
        when: { flag: "dating" },
        ok: {
          text: ["你没有把遗憾变成责问，和{crush}说完再见。难过还在，今晚请室友陪你吃饭。"],
          effects: [
            { flag: "dating", value: false },
            { flag: "broken_up" },
            { stress: 8 },
            { npc: "crush", add: 2 },
          ],
        },
      },
      {
        label: "约好暂停联系",
        sayNo: true,
        ok: {
          text: ["你说需要一点独处的时间，约好暂不联系。回去先洗个热水澡，明天再安排别的事。"],
          effects: [
            { flag: "dating", value: false },
            { flag: "broken_up" },
            { stress: 5 },
            { npc: "crush", add: -3 },
          ],
        },
      },
    ],
  },
  {
    id: "crisis_dorm",
    kind: "scene",
    pool: "crisis",
    title: "宿舍里突然很安静",
    sticker: "door",
    scene: "dorm",
    text: [
      "你推门进来，宿舍里的聊天停了一拍。桌边那张电费单和几次熄灯后的声音，已经攒成了谁都不想先说的话。四个人还得共用这间屋子，你搬来椅子，不准备靠一顿外卖把问题盖过去，也不想让沉默一直拖到毕业。",
    ],
    again: [
      "你又在宿舍里听见那阵尴尬的安静，电费单压在桌角，想说的话似乎都等着有人先开口。共用一间屋子的摩擦再次堆起来，不能拿上次的谈话当作这次已经说清，你搬来椅子，准备把眼前的问题摆出来。",
    ],
    choices: [
      {
        label: "约齐一起定规则",
        check: { attr: "renyuan", dc: C.reconcileDc },
        ok: {
          text: ["你们把作息和费用写成几条具体约定，没人全满意，至少不必再靠猜对方的意思。"],
          effects: [{ npc: "roommates", add: 6 }, { stress: 4 }],
        },
        fail: {
          text: ["你刚开口就把旧账也翻出来，讨论没谈拢。先停一下，约好明天再请楼长一起说。"],
          effects: [{ stress: 7 }, { npc: "roommates", add: -2 }],
        },
      },
      {
        label: "先说明自己的界限",
        sayNo: true,
        ok: {
          text: ["你明确说出不能接受的事，也接下自己该做的部分。气氛还僵着，规则总算有了开头。"],
          effects: [{ stress: -3 }, { npc: "roommates", add: -1 }, { attr: "yueli", add: 1 }],
        },
      },
    ],
  },
  {
    id: "crisis_home",
    kind: "scene",
    pool: "crisis",
    title: "家里的电话响了",
    sticker: "telephone-receiver",
    scene: "phone",
    text: [
      "你接到家里的电话，先听见锅盖碰到灶台的声音。聊完天气，话题慢慢转到毕业之后，有关心，也有已经替你想好的安排。你坐到楼梯拐角，把没说完的话留出一点空隙，这次需要讲清楚自己的打算，而不是只回答都行。",
    ],
    again: [
      "你又接到家里的电话，聊过吃饭和天气，话题还是转到毕业后的安排，你走到楼梯拐角坐下。这件事已经谈过，今天却仍有需要说明的顾虑，你留出时间听完家里的想法，也准备把眼前的打算讲清楚。",
    ],
    choices: [
      {
        label: "答应回家接手生意",
        when: { family: "rich" },
        ok: {
          text: ["你答应毕业后回去，接手的不只是现成的收入，也有每天必须自己负责的账和人。"],
          effects: [{ flag: "inherit" }, { stress: 6 }, { counter: "callHome", add: 1 }],
        },
      },
      {
        label: "说明自己想走的路",
        sayNo: true,
        ok: {
          text: ["你把准备和顾虑一起说完，电话里沉默了一会儿，至少这次没有用随便敷衍过去。"],
          effects: [{ stress: 4 }, { attr: "yueli", add: 2 }, { counter: "callHome", add: 1 }],
        },
      },
      {
        label: "约好常联系再商量",
        ok: {
          text: ["你没有马上做决定，约好周末再打一次电话。问题仍在，也给彼此留了一点时间。"],
          effects: [{ stress: -3 }, { counter: "callHome", add: 1 }],
        },
      },
    ],
  },
];

export function getRetakeEvent(sem: number, difficulty: number): EventDef {
  const base = events.find((event) => event.id === "crisis_retake")!;
  return {
    ...base,
    choices: base.choices.map((choice) =>
      choice.check
        ? {
            ...choice,
            check: {
              ...choice.check,
              dc: BALANCE.finals.expected + BALANCE.finals.perSem * (sem - 1) + difficulty,
            },
          }
        : { ...choice },
    ),
  };
}

export default events;
