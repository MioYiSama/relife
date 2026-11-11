import { BALANCE } from "@/game/balance";
import type { EventDef } from "@/game/types";

const events: EventDef[] = [
  {
    id: "daily_money_month_end",
    kind: "scene",
    pool: "daily",
    title: "月底余额",
    scene: "phone",
    tags: ["work", "rest"],
    when: { stat: "sem", gte: 1 },
    text: [
      "你打开余额，数字很适合拿去考视力：短，而且看一眼就忘不掉。离下次生活费还有几天，购物记录里三杯奶茶整整齐齐地站着。班群有人招短时整理资料，报酬够填上缺口，但工作时间正好是你准备补觉的周末上午。",
    ],
    choices: [
      {
        label: "接资料整理活",
        check: { attr: "xueshi", dc: 32 },
        ok: {
          text: [
            "你按要求整理完文件，收到约定的报酬。早餐吃上了热的，周末补觉计划则变成下周的愿望。",
          ],
          effects: [
            { money: 180 },
            { attr: "yueli", add: 2 },
            { stress: 7 },
            {
              when: { stat: "sem", lte: BALANCE.callbacks.setupLastSem.paid_files },
              then: [{ flag: "mark_paid_files" }],
            },
          ],
        },
        fail: {
          text: [
            "文件格式比预想中乱，你补了两轮才交付。报酬照收，整个上午和原本的午休却都搭了进去。",
          ],
          effects: [
            { money: 100 },
            { stress: 10 },
            {
              when: { stat: "sem", lte: BALANCE.callbacks.setupLastSem.paid_files },
              then: [{ flag: "mark_paid_files" }],
            },
          ],
        },
      },
      {
        label: "列清单暂停加餐",
        ok: {
          text: [
            "你把正餐留足，暂时划掉奶茶和零食。余额没有凭空增加，晚饭后路过小卖部还得管住脚步。",
          ],
          effects: [{ stress: 3 }, { attr: "yueli", add: 2 }],
        },
      },
    ],
  },
  {
    id: "daily_money_shopping_festival",
    kind: "scene",
    pool: "daily",
    title: "双十一",
    scene: "phone",
    tags: ["phone", "fun"],
    when: {
      any: [
        { stat: "sem", eq: 0 },
        { stat: "sem", eq: 2 },
        { stat: "sem", eq: 4 },
        { stat: "sem", eq: 6 },
      ],
    },
    text: [
      "购物车提醒你再买一件就能省三十，你为了省这三十，已经挑了一小时本来不需要的收纳盒。寝室里同款盒子正叠在柜顶，里面还没有东西。倒计时鲜红地跳着，室友问要不要拼单，你突然不确定自己是在买日用品，还是在参加算术考试。",
    ],
    choices: [
      {
        label: "只买必需用品",
        cost: 120,
        ok: {
          text: [
            "你删掉凑单商品，只留下快用完的洗护用品。优惠少了一档，柜顶总算不用再长出一个空盒子。",
          ],
          effects: [{ stress: -4 }, { attr: "yueli", add: 1 }],
        },
      },
      {
        label: "退出购物页面",
        sayNo: true,
        ok: {
          text: ["你把今晚的折扣留给商家，明天再看真正缺什么。拼单没凑成，室友得重新算一遍运费。"],
          effects: [{ stress: -3 }, { npc: "roommate_random", add: -1 }],
        },
      },
    ],
  },
  {
    id: "daily_money_loan_reminder",
    kind: "scene",
    pool: "daily",
    title: "借出去的钱",
    scene: "phone",
    tags: ["social", "work"],
    when: { stat: "sem", gte: 2 },
    text: [
      "你翻聊天记录找课堂文件，看到上个月的一句「明天还你」。再往下翻，借钱的同学已经向你分享过七次食堂新品。金额不大，正好够交这周的材料费。输入框里的「在吗」删了又打，你怕尴尬，也不想继续替这笔钱安排延期。",
    ],
    choices: [
      {
        label: "说明需要还款",
        check: { attr: "renyuan", dc: 38 },
        ok: {
          text: [
            "你写清金额和用途，很快收到转账。对话暂时停在谢谢，关系没有立刻恢复到能聊新品的轻松程度。",
          ],
          effects: [{ money: 120 }, { attr: "renyuan", add: 2 }, { stress: 3 }],
        },
        fail: {
          text: [
            "对方回复最近也紧张，你们约好具体日期。钱还没到账，但你不用每天假装自己忘了这回事。",
          ],
          effects: [{ attr: "renyuan", add: 1 }, { stress: 5 }],
        },
      },
      {
        label: "先发账目确认",
        ok: {
          text: [
            "你发去当时的记录，请对方确认余额。提醒温和一些，材料费的缺口仍得从本周别的安排里挪。",
          ],
          effects: [{ attr: "yueli", add: 1 }, { stress: 3 }],
        },
      },
    ],
  },
  {
    id: "daily_money_late_wages",
    kind: "scene",
    pool: "daily",
    title: "兼职被拖工资",
    scene: "gate",
    tags: ["work", "social"],
    when: { stat: "sem", gte: 3 },
    text: [
      "兼职店长第三次说财务正在处理，你盯着排班表，那里明明一格不差地记着你的工时。下周还缺人，店长问你能不能继续来。你把聊天记录和签到照片存好，想起学校就业服务台提供劳动咨询，只是去一趟会撞上自己的复习时间。",
    ],
    choices: [
      {
        label: "带记录去咨询",
        check: { attr: "yueli", dc: 42 },
        ok: {
          text: [
            "你在咨询后提交完整工时记录，对方终于给出结算日期，先补了一部分。跑手续花掉了半天复习。",
          ],
          effects: [{ money: 360 }, { attr: "yueli", add: 3 }, { stress: 5 }],
        },
        fail: {
          text: [
            "材料还缺一张排班确认，你按建议补齐后继续追款。今天没有到账，但下一步总算不是继续干等。",
          ],
          effects: [{ attr: "yueli", add: 2 }, { stress: 7 }],
        },
      },
      {
        label: "拒绝继续排班",
        sayNo: true,
        ok: {
          text: [
            "你明确暂停后续班次，保留记录并继续书面催款。工资仍在路上，至少不再往缺口里添新的工时。",
          ],
          effects: [{ stress: -4 }, { attr: "yueli", add: 1 }, { money: -20 }],
        },
      },
    ],
  },
  {
    id: "daily_money_secondhand_find",
    kind: "scene",
    pool: "daily",
    title: "二手群捡漏",
    scene: "phone",
    tags: ["work", "study"],
    when: { stat: "sem", lte: 6 },
    text: [
      "二手群有人低价出显示器，说明只有一句「毕业带不走」。你桌上的旧屏幕正把白色显示成淡黄，照片里的新屏幕却只拍了背面。卖家说今天就得搬空寝室，可以当面试机。取货楼离你很远，还没有电梯，你的空闲时间只够折腾一次。",
    ],
    choices: [
      {
        label: "当面试机再买",
        cost: 180,
        check: { attr: "yueli", dc: 36 },
        ok: {
          text: [
            "你测试接口和坏点，确认能用后把屏幕抱回寝室。桌面亮了，双臂也暂时不想再碰任何重物。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { attr: "yueli", add: 1 }, { stress: 4 }],
        },
        fail: {
          text: ["试机才发现接口松动，卖家退回货款。你白跑一趟又花了车费，至少没把问题搬回桌上。"],
          effects: [{ money: 160 }, { attr: "yueli", add: 1 }, { stress: 5 }],
        },
      },
      {
        label: "留着旧屏继续用",
        ok: {
          text: [
            "你关掉群聊，把旧屏的色温重新调好。省下搬运和预算，做配色作业时仍得借一次室友的电脑。",
          ],
          effects: [{ stress: -3 }, { attr: "linggan", add: -1 }],
        },
      },
    ],
  },
];

export default events;
