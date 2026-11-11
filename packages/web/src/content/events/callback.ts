import { BALANCE } from "@/game/balance";
import type { EventDef } from "@/game/types";

const C = BALANCE.callbacks;

/** Facts established by the marked outcomes, never interpolated from player text. */
export const CALLBACK_MARKS: readonly { id: string; callbackId: string; line: string }[] = [
  {
    id: "mark_window",
    callbackId: "callback_window",
    line: "玩家入学时挑了靠窗的床，也接下了关窗的任务。",
  },
  {
    id: "mark_door",
    callbackId: "callback_door",
    line: "玩家入学时挑了靠门的床，顺手关门成了日常。",
  },
  {
    id: "mark_upper_bunk",
    callbackId: "callback_upper_bunk",
    line: "玩家入学时爬上剩下的铺，把课本摆在床头，也保住了自己的桌角。",
  },
  {
    id: "mark_class_help",
    callbackId: "callback_class_help",
    line: "玩家曾向老秦承认没有听懂，课后留下请教。",
  },
  {
    id: "mark_cet_notes",
    callbackId: "callback_cet_notes",
    line: "玩家认真完成四级考试，查分时确认成绩合格。",
  },
  {
    id: "mark_band_cable",
    callbackId: "callback_band_cable",
    line: "玩家曾为社团排练买了一根连接线，消除了当时的电流声。",
  },
  {
    id: "mark_paid_files",
    callbackId: "callback_paid_files",
    line: "玩家曾在月底接下整理资料的工作，交付文件并收到报酬。",
  },
  {
    id: "mark_home_photo",
    callbackId: "callback_home_photo",
    line: "玩家曾拍下校园里开花的树，把照片发回家庭群。",
  },
];

const events: EventDef[] = [
  {
    id: "callback_window",
    kind: "scene",
    pool: "daily",
    once: true,
    weight: C.weight,
    title: "窗边又漏风",
    sticker: "books",
    scene: "dorm",
    when: {
      all: [
        { flag: "mark_window" },
        { stat: "sem", gte: C.setupLastSem.window + C.handwrittenDelay },
      ],
    },
    text: [
      "你刚合上书，窗边又哐当一响。入学时挑了靠窗的床，关窗也成了你的活。如今窗扣松了，{r1}抱着被子等风停，{r2}翻出报修二维码，{r3}找来一卷只剩纸芯的胶带。楼下小店还没关门，明早的作业也还没写完。",
    ],
    choices: [
      {
        label: "买胶带先封窗",
        cost: C.cost.window,
        ok: {
          text: ["你买回胶带封住缝隙，再补上报修单。风声轻了，今晚写作业的时间也少了一截。"],
          effects: [
            { attr: "yueli", add: C.attrGain },
            { stress: C.effortStress },
            { npc: "roommates", add: C.roommateGain },
          ],
        },
      },
      {
        label: "把报修单交出去",
        ok: {
          text: ["你把二维码发进群里，先拉好自己的床帘。今晚不再跑腿，漏风的窗仍等着有人处理。"],
          effects: [{ stress: C.reliefStress }],
        },
      },
    ],
  },
  {
    id: "callback_door",
    kind: "scene",
    pool: "daily",
    once: true,
    weight: C.weight,
    title: "门口的旧习惯",
    sticker: "books",
    scene: "dorm",
    when: {
      all: [{ flag: "mark_door" }, { stat: "sem", gte: C.setupLastSem.door + C.handwrittenDelay }],
    },
    text: [
      "你还没放下书包，门外先响起一串敲门声。入学时挑了靠门的床，开门也渐渐成了你的活。{r1}忘带钥匙，{r2}提着两袋东西，{r3}在群里问能不能顺便接一下快递。你刚坐稳，又得把椅子往后挪。",
    ],
    choices: [
      {
        label: "买挂钩整理钥匙",
        cost: C.cost.door,
        ok: {
          text: ["你买回挂钩，把备用钥匙的位置说清楚。大家少跑几趟，你的这顿晚饭却又吃凉了。"],
          effects: [
            { attr: "renyuan", add: C.attrGain },
            { stress: C.effortStress },
            { npc: "roommates", add: C.roommateGain },
          ],
        },
      },
      {
        label: "约定各带各的钥匙",
        ok: {
          text: [
            "你在群里说好以后各自带钥匙，今晚不再守门。耳边清静下来，门外的敲门声还得另找人应。",
          ],
          effects: [{ stress: C.reliefStress }],
        },
      },
    ],
  },
  {
    id: "callback_upper_bunk",
    kind: "scene",
    pool: "daily",
    once: true,
    weight: C.weight,
    title: "那块没借出的桌角",
    sticker: "books",
    scene: "dorm",
    when: {
      all: [
        { flag: "mark_upper_bunk" },
        { stat: "sem", gte: C.setupLastSem.upper_bunk + C.handwrittenDelay },
      ],
    },
    text: [
      "你从上铺下来，发现桌角还留着入学时摆的那摞课本。当初爬上剩下的铺，倒一直保住了这块没人借用的位置。{r1}拿着海报草稿过来，想借桌面赶个排版；纸张摊开后，你今晚准备读的书只剩一条窄边。",
    ],
    choices: [
      {
        label: "买夹板一起排版",
        cost: C.cost.upper_bunk,
        ok: {
          text: ["你买块夹板把草稿铺平，陪着改好两处错位。海报能交了，自己的书只能留到明晚。"],
          effects: [
            { attr: "linggan", add: C.attrGain },
            { stress: C.effortStress },
            { npc: "roommates", add: C.roommateGain },
          ],
        },
      },
      {
        label: "留好自己的桌面",
        sayNo: true,
        ok: {
          text: ["你收齐课本，没有把桌角让出去。今晚读完了原定章节，那张海报仍得去别处找位置。"],
          effects: [{ stress: C.reliefStress }],
        },
      },
    ],
  },
  {
    id: "callback_class_help",
    kind: "scene",
    pool: "daily",
    once: true,
    weight: C.weight,
    title: "又一次课后留下",
    sticker: "books",
    scene: "classroom",
    when: {
      all: [
        { flag: "mark_class_help" },
        { stat: "sem", gte: C.setupLastSem.class_help + C.handwrittenDelay },
      ],
    },
    text: [
      "你收书时，老秦又把保温杯放在讲台边。早先那次没懂就留下请教的事，老秦还记着。今天有位同学也卡在同一个前提，老秦问你愿不愿意找出当时的笔记。你翻到折角的一页，午饭的队伍大概已经排到门口。",
    ],
    choices: [
      {
        label: "印份旧笔记再讲",
        cost: C.cost.class_help,
        ok: {
          text: ["你印出旧笔记，陪着从前提推到结尾。问题终于接上了，午饭只剩窗口最后一盘菜。"],
          effects: [{ attr: "xueshi", add: C.attrGain }, { stress: C.effortStress }],
        },
      },
      {
        label: "留下页码先去吃饭",
        ok: {
          text: [
            "你圈好关键页码，把书递过去就去吃饭。午休保住了，当面讲清那一步的机会也让了出去。",
          ],
          effects: [{ stress: C.reliefStress }],
        },
      },
    ],
  },
  {
    id: "callback_cet_notes",
    kind: "scene",
    pool: "daily",
    once: true,
    weight: C.weight,
    title: "词汇书又被翻开",
    sticker: "books",
    scene: "library",
    when: {
      all: [
        { flag: "mark_cet_notes" },
        { stat: "sem", gte: C.setupLastSem.cet_notes + C.handwrittenDelay },
      ],
    },
    text: [
      "你从书架底下抽出四级词汇书，夹着的准考证已经卷边。那次认真答完、查到合格的经历，同学还记着。如今有人问能不能借走这本书，顺便讲讲最后几周怎么安排。你本来打算用这个下午补上另一门课的进度。",
    ],
    choices: [
      {
        label: "印张复习安排",
        cost: C.cost.cet_notes,
        ok: {
          text: ["你印好当时的安排，边翻旧书边讲清取舍。对方记满一页，你自己的复习又往后挪了些。"],
          effects: [{ attr: "xueshi", add: C.attrGain }, { stress: C.effortStress }],
        },
      },
      {
        label: "借出书先做作业",
        ok: {
          text: ["你把书借出去，提醒别把旧准考证弄丢。手头作业按时写完，复习经验只能改天再聊。"],
          effects: [{ stress: C.reliefStress }],
        },
      },
    ],
  },
  {
    id: "callback_band_cable",
    kind: "scene",
    pool: "daily",
    once: true,
    weight: C.weight,
    title: "连接线还在",
    sticker: "books",
    scene: "clubroom",
    when: {
      all: [
        { flag: "mark_band_cable" },
        { stat: "sem", gte: C.setupLastSem.band_cable + C.handwrittenDelay },
      ],
    },
    text: [
      "你路过排练室，又听见音箱里的电流声。当初出钱换的连接线还贴着标记，如今被压在一摞谱子下面。社团群正讨论要不要再买一根，有人认出你的字，问这回能不能帮着试试。门外钟声响了，原定的自习已经开始。",
    ],
    choices: [
      {
        label: "买转接头再试音",
        cost: C.cost.band_cable,
        ok: {
          text: ["你买来转接头，翻出旧线一起试音。杂音总算停了，自己计划练的段落却没时间再过。"],
          effects: [{ attr: "linggan", add: C.attrGain }, { stress: C.effortStress }],
        },
      },
      {
        label: "说明旧线的位置",
        sayNo: true,
        ok: {
          text: ["你发出旧线的照片和位置，没有留下试音。自习没再耽误，排练室里还得慢慢排查杂音。"],
          effects: [{ stress: C.reliefStress }],
        },
      },
    ],
  },
  {
    id: "callback_paid_files",
    kind: "scene",
    pool: "daily",
    once: true,
    weight: C.weight,
    title: "旧文件带来新消息",
    sticker: "books",
    scene: "phone",
    when: {
      all: [
        { flag: "mark_paid_files" },
        { stat: "sem", gte: C.setupLastSem.paid_files + C.handwrittenDelay },
      ],
    },
    text: [
      "你翻找课程资料，收到一条熟悉的整理文件邀约。上次月底接下的活，文件名里还留着你逐项改过的日期。这回对方想让你教新同学统一格式，先问能不能做份示例。报酬和时间还没谈好，你周末的补觉安排已经开始松动。",
    ],
    choices: [
      {
        label: "打印示例谈清工时",
        cost: C.cost.paid_files,
        ok: {
          text: ["你印好示例，逐项谈清要交付哪些内容。工作安排说定了，准备材料仍花掉半个午休。"],
          effects: [{ attr: "yueli", add: C.attrGain }, { stress: C.effortStress }],
        },
      },
      {
        label: "留好模板婉拒邀约",
        sayNo: true,
        ok: {
          text: [
            "你把旧模板发过去，说明这周不再接单。补觉的时间留住了，这次后续合作也先停在这里。",
          ],
          effects: [{ stress: C.reliefStress }],
        },
      },
    ],
  },
  {
    id: "callback_home_photo",
    kind: "scene",
    pool: "daily",
    once: true,
    weight: C.weight,
    title: "家里还记得那棵树",
    sticker: "books",
    scene: "phone",
    when: {
      all: [
        { flag: "mark_home_photo" },
        { stat: "sem", gte: C.setupLastSem.home_photo + C.handwrittenDelay },
      ],
    },
    text: [
      "你点开家庭群，早先拍回家的校园花树又被转了一遍。照片下多了一句：现在长成什么样了？当时家里问品种，你也没查明白，如今树旁倒挂了介绍牌。天色还亮，绕过去拍一张不难，只是今晚出门前的空档已经不多了。",
    ],
    choices: [
      {
        label: "印张新照寄回去",
        cost: C.cost.home_photo,
        ok: {
          text: ["你拍清介绍牌，把新照片印好寄回去。群里终于认准树名，你却没赶上原定的晚饭时间。"],
          effects: [{ attr: "linggan", add: C.attrGain }, { stress: C.effortStress }],
        },
      },
      {
        label: "约好下回再拍",
        ok: {
          text: ["你回复这周有点赶，把新照片留到下次。今晚按时出门，群里的旧照片还会继续用一阵。"],
          effects: [{ stress: C.reliefStress }],
        },
      },
    ],
  },
];

export default events;
