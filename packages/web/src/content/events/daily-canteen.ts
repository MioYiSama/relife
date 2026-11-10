import type { EventDef } from "@/game/types";

const events: EventDef[] = [
  {
    id: "daily_canteen_wangyi_1",
    kind: "scene",
    pool: "daily",
    title: "王姨多打一勺",
    scene: "canteen",
    tags: ["eat"],
    when: {
      all: [
        { stat: "sem", gte: 0, lte: 7 },
        { counter: "eat", gte: 6 },
        { not: { flag: "wangyi_1" } },
      ],
    },
    text: [
      "你第六回端着盘子来到三号窗口，王姨没等你开口，就往米饭边多添了一勺辣子鸡。勺子没有抖，眼神却扫过你碗里的青菜：光吃肉可不行。后面的队伍还在往前挪，你第一次觉得这块玻璃后面有人认得你。",
    ],
    choices: [
      {
        label: "加份青菜慢慢吃",
        cost: 4,
        ok: {
          text: [
            "你端着多出来的菜找座位，午饭比平常吃得久。王姨隔着窗口点点头，像确认你终于把青菜吃完。",
          ],
          effects: [{ flag: "wangyi_1" }, { stress: -4 }, { attr: "tipo", add: 1 }],
        },
      },
      {
        label: "帮收拾回收台",
        check: { attr: "tipo", dc: 35 },
        ok: {
          text: [
            "你吃完顺手整理餐盘，忙到午休少了一截。王姨记住了你的名字，下次不用再喊那位同学。",
          ],
          effects: [{ flag: "wangyi_1" }, { attr: "yueli", add: 2 }, { stress: 3 }],
        },
        fail: {
          text: ["餐盘叠得太高，你赶紧分成两摞重新收好。忙得一身汗，王姨塞来纸巾让你别着急。"],
          effects: [{ flag: "wangyi_1" }, { stress: 6 }, { attr: "yueli", add: 1 }],
        },
      },
    ],
  },
  {
    id: "daily_canteen_wangyi_2",
    kind: "scene",
    pool: "daily",
    title: "王姨教你颠勺",
    scene: "canteen",
    tags: ["eat", "work"],
    when: {
      all: [
        { stat: "sem", gte: 1, lte: 7 },
        { counter: "eat", gte: 12 },
        { flag: "wangyi_1" },
        { not: { flag: "wangyi_2" } },
      ],
    },
    text: [
      "你等到午市收尾才去三号窗口，王姨正收起最后一盆配菜。看你盯着炒锅，王姨把空锅递过来，说先试手感，再碰食材。锅柄握进手里比想象中沉，旁边的土豆块排得整整齐齐，像等着一场小型体测。",
    ],
    choices: [
      {
        label: "交材料费学一锅",
        cost: 30,
        check: { attr: "tipo", dc: 48 },
        ok: {
          text: [
            "你练到手腕发酸，终于让土豆稳稳落回锅里。午休全用在灶台边，带走的那份却是自己做的。",
          ],
          effects: [
            { flag: "wangyi_2" },
            { attr: "tipo", add: 2 },
            { attr: "yueli", add: 2 },
            { stress: 4 },
          ],
        },
        fail: {
          text: ["土豆翻得不高，落点却很分散。王姨带你重做一遍，材料费没省下，手腕也记住了分量。"],
          effects: [{ flag: "wangyi_2" }, { attr: "yueli", add: 1 }, { stress: 6 }],
        },
      },
      {
        label: "谢过再赶去上课",
        sayNo: true,
        ok: {
          text: [
            "你放回空锅，认真谢过这份邀请。上课不用赶路了，亲手炒一份午饭的机会暂时留在身后。",
          ],
          effects: [{ flag: "wangyi_2" }, { stress: -3 }],
        },
      },
    ],
  },
  {
    id: "daily_canteen_wangyi_3",
    kind: "scene",
    pool: "daily",
    title: "王姨问你要不要入股",
    scene: "canteen",
    tags: ["eat", "work"],
    when: {
      all: [
        { stat: "sem", gte: 4, lte: 7 },
        { counter: "eat", gte: 20 },
        { flag: "wangyi_2" },
        { not: { flag: "wangyi_3" } },
      ],
    },
    text: [
      "你吃完饭，王姨把一份扩店预算放到桌上。租金、设备和食材都有明细，缺口是两万元。王姨说愿意让你入股，但分红不能保证，也得抽时间参与经营。你看着熟悉的三号窗口，知道这次不能只凭一顿饭的情分答应。",
    ],
    choices: [
      {
        label: "看清合同再入股",
        when: { stat: "money", gte: 20000 },
        cost: 20000,
        ok: {
          text: [
            "你逐项核对合同，签下自己的名字。积蓄变成了一份需要负责的投入，往后的账要认真算。",
          ],
          effects: [
            { flag: "wangyi_3" },
            { flag: "canteen_invest" },
            { attr: "yueli", add: 3 },
            { stress: 8 },
          ],
        },
      },
      {
        label: "说明暂不入股",
        sayNo: true,
        ok: {
          text: [
            "你把预算轻轻推回去，说清自己的安排。王姨收好纸张，合作的机会放下了，饭仍可以照常来吃。",
          ],
          effects: [{ flag: "wangyi_3" }, { stress: -4 }],
        },
      },
    ],
  },
  {
    id: "daily_canteen_queue",
    kind: "scene",
    pool: "daily",
    title: "三号窗口排队",
    scene: "canteen",
    tags: ["eat", "social"],
    when: { stat: "sem", gte: 0, lte: 3 },
    text: [
      "你从三号窗口一路排到门口，午饭的队伍拐了两个弯。一只胖橘猫趴在门垫中央，脖子上的小牌写着橘座。有人推门时差点碰到猫尾巴，前面的队却又向前挪了一截；你得在护住门口和护住位置之间腾出手来。",
    ],
    choices: [
      {
        label: "请人留位照看猫",
        cost: 18,
        check: { attr: "renyuan", dc: 35 },
        ok: {
          text: ["你请后排同学留位，把门挡稳。橘座蹭了蹭你的鞋，等吃上饭时，午休已经少了一大半。"],
          effects: [{ meet: "juzuo" }, { npc: "juzuo", add: 3 }, { stress: 3 }],
        },
        fail: {
          text: ["你顾着挡门，回头才发现队伍已经散了一个岔。橘座倒是认得你，只能陪你等下一锅饭。"],
          effects: [{ meet: "juzuo" }, { npc: "juzuo", add: 1 }, { stress: 6 }],
        },
      },
      {
        label: "换家店尽快吃饭",
        cost: 25,
        ok: {
          text: ["你绕开门垫去旁边买饭，很快找到空座。肚子及时填饱了，惦记的辣子鸡只能改天再吃。"],
          effects: [{ stress: -3 }],
        },
      },
    ],
  },
  {
    id: "daily_canteen_mooncake",
    kind: "scene",
    pool: "daily",
    title: "月饼炒辣椒",
    scene: "canteen",
    tags: ["eat", "fun"],
    when: { stat: "sem", gte: 2, lte: 5 },
    text: [
      "你端着盘子停在新菜前，标签认真写着月饼炒辣椒。红绿椒块之间露出半枚莲蓉月饼，旁边还贴着新品征求意见。前面的同学举起手机拍完照，却迟迟没有伸手打菜勺；锅里剩下的分量，足够你替这一队人先尝一口。",
    ],
    choices: [
      {
        label: "买小份尝个明白",
        cost: 8,
        chance: 0.5,
        ok: {
          text: [
            "你发现甜馅配一点辣味居然不坏，认真填了建议表。照片很好看，今晚却不想再吃甜点了。",
          ],
          effects: [{ attr: "yueli", add: 2 }, { stress: -3 }],
        },
        fail: {
          text: [
            "第一口是甜，第二口只剩辣。你灌下半杯水写完反馈，这份新鲜感得靠清淡晚饭来缓一缓。",
          ],
          effects: [{ stress: 4 }, { attr: "yueli", add: 1 }],
        },
      },
      {
        label: "改打熟悉的青菜",
        cost: 6,
        ok: {
          text: ["你把勺子移向旁边，安全吃完一顿饭。意见表空着离开，新菜到底什么味道仍然是个谜。"],
          effects: [{ stress: -2 }, { attr: "tipo", add: 1 }],
        },
      },
    ],
  },
  {
    id: "daily_canteen_balance",
    kind: "scene",
    pool: "daily",
    title: "饭卡余额零点三",
    scene: "canteen",
    tags: ["eat"],
    when: { stat: "sem", gte: 0, lte: 3 },
    text: [
      "你端着满满一盘饭刷卡，机器清清楚楚报出余额不足。屏幕上的零点三元像一道小数题，后面的队伍却没给你草稿纸。充值页面还在转圈，窗口已经把下一份饭打好，你只好先把餐盘往边上挪了挪。",
    ],
    choices: [
      {
        label: "补好余额再付钱",
        cost: 30,
        ok: {
          text: ["你站到一旁等充值到账，再回来刷卡结清。饭有点凉了，余额提醒也被你认真打开。"],
          effects: [{ stress: 3 }, { attr: "yueli", add: 1 }],
        },
      },
      {
        label: "和同学商量拼饭",
        cost: 8,
        check: { attr: "renyuan", dc: 38 },
        ok: {
          text: ["你说明情况，换成一份能分着吃的套餐。花费少了一点，想吃的那道菜只能先放弃。"],
          effects: [{ stress: -2 }, { attr: "renyuan", add: 1 }],
        },
        fail: {
          text: [
            "你问得太突然，对方也只带了刚够一顿的钱。最后换成便宜小份，饱腹感和面子都差了一点。",
          ],
          effects: [{ stress: 5 }, { attr: "tipo", add: -1 }],
        },
      },
    ],
  },
  {
    id: "daily_canteen_rain",
    kind: "scene",
    pool: "daily",
    title: "打包刚好赶上雨",
    scene: "canteen",
    tags: ["eat", "rest"],
    when: { stat: "sem", gte: 3, lte: 7 },
    text: [
      "你拎着两盒刚打包的饭走到门口，天就像有人拧开水龙头。宿舍隔着一整片广场，塑料袋上很快挂满水珠。大厅里等雨的人越来越多，热汤隔着盒盖冒出白雾，天气预报却还固执地显示阴天。",
    ],
    choices: [
      {
        label: "买把伞护好饭盒",
        cost: 28,
        ok: {
          text: ["你把饭盒抱在怀里走回去，裤脚还是湿了半截。热饭保住了，桌边又多出一把应急伞。"],
          effects: [{ stress: 2 }, { attr: "yueli", add: 1 }],
        },
      },
      {
        label: "等雨小些再走",
        check: { attr: "yueli", dc: 50 },
        ok: {
          text: ["你盯着雨势等到一个空当，顺利穿过广场。饭温刚好入口，原定的午睡却已经等没了。"],
          effects: [{ stress: 3 }, { attr: "yueli", add: 2 }],
        },
        fail: {
          text: [
            "你等了半小时，雨反而更密。两盒饭渐渐凉下去，回程还得继续想办法，下午也开始赶时间。",
          ],
          effects: [{ stress: 6 }, { attr: "tipo", add: -1 }],
        },
      },
    ],
  },
  {
    id: "daily_canteen_teacher",
    kind: "scene",
    pool: "daily",
    title: "偶遇老师拼桌",
    scene: "canteen",
    speaker: "laoqin",
    tags: ["eat", "study"],
    when: {
      all: [
        { stat: "sem", gte: 4, lte: 7 },
        { npc: "laoqin", met: true },
      ],
    },
    text: [
      "你找遍大厅，只剩老秦对面有个空位。老秦把保温杯挪开，示意你坐，还问最近那门课学得怎么样。你筷子刚夹起一块排骨，脑子已经开始检索上周的作业；这顿午饭显然不会只有咀嚼需要动脑。",
    ],
    choices: [
      {
        label: "拿一道难题请教",
        check: { attr: "xueshi", dc: 58 },
        ok: {
          text: [
            "你把困住自己的步骤讲清，老秦用纸巾画出一条思路。排骨放凉了，心里的疙瘩倒是解开一个。",
          ],
          effects: [{ attr: "xueshi", add: 3 }, { npc: "laoqin", add: 3 }, { stress: 4 }],
        },
        fail: {
          text: [
            "你发现自己连前提都没讲全，只能先记下要补的章节。老秦没有催你，午饭后却多了一项复习任务。",
          ],
          effects: [{ attr: "xueshi", add: 1 }, { npc: "laoqin", add: 1 }, { stress: 6 }],
        },
      },
      {
        label: "说明想先好好吃饭",
        sayNo: true,
        ok: {
          text: [
            "你笑着把话题带回饭菜，老秦也放下了刚拿起的笔。午饭吃得从容，这次请教的机会就先让过去。",
          ],
          effects: [{ stress: -4 }, { npc: "laoqin", add: -1 }],
        },
      },
    ],
  },
];

export default events;
