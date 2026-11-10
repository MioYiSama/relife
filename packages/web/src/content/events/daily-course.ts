import type { EventDef } from "@/game/types";

const events: EventDef[] = [
  {
    id: "daily_course_server_down",
    kind: "scene",
    pool: "daily",
    title: "选课系统崩了",
    scene: "phone",
    tags: ["study", "phone"],
    when: { stat: "sem", lte: 5 },
    text: [
      "选课开放的那一秒，页面从课程列表变成白底报错。寝室同时响起三声刷新，只有你的加载圆圈还在坚持。你盯上的通识课只剩两席，备选课则在周五晚上开。群里不断有人宣布抢到了，却没人能说清到底点了哪个按钮。",
    ],
    choices: [
      {
        label: "盯住页面重试",
        check: { attr: "linggan", dc: 35 },
        ok: {
          text: ["你换了入口，终于挤进剩下的名额。确认成功后手指还在点刷新，原定的早餐已经凉透。"],
          effects: [{ attr: "xueshi", add: 2 }, { stress: 5 }],
        },
        fail: {
          text: [
            "页面恢复时名额已经清零。你把备选课加进课表，周五晚上从此多了一项不太期待的安排。",
          ],
          effects: [{ attr: "yueli", add: 1 }, { stress: 7 }],
        },
      },
      {
        label: "先锁定备选课",
        ok: {
          text: [
            "你趁系统短暂恢复选好备选，关掉不断刷屏的群聊。名额稳了，周五晚上的空白也一并填满。",
          ],
          effects: [{ attr: "xueshi", add: 1 }, { attr: "linggan", add: -1 }, { stress: -3 }],
        },
      },
    ],
  },
  {
    id: "daily_course_sports_slot",
    kind: "scene",
    pool: "daily",
    title: "蹲到体育课",
    scene: "phone",
    tags: ["sport", "study"],
    when: { stat: "sem", lte: 3 },
    text: [
      "你收藏的羽毛球课突然空出一个名额，开课时间是周二早上七点。隔壁寝室的同学说老师教得好，就是点名比宿管还准时。另一门理论体育还空着一排位置，介绍里写着运动赏析，配图是一张看起来很舒服的阶梯教室。",
    ],
    choices: [
      {
        label: "抢下羽毛球课",
        check: { attr: "linggan", dc: 30 },
        ok: {
          text: ["你成功选上，立刻把闹钟提前一小时。球还没摸到，周二赖床的权利已经先交了出去。"],
          effects: [{ attr: "tipo", add: 3 }, { stress: 4 }],
        },
        fail: {
          text: [
            "提交时页面显示名额已满，你只来得及选一门更早的晨练课。闹钟提前了，球拍倒暂时不用买。",
          ],
          effects: [{ attr: "tipo", add: 1 }, { stress: 6 }],
        },
      },
      {
        label: "选运动赏析",
        ok: {
          text: ["你保住睡眠，课表里多出两节看比赛的时间。下次体测仍得自己练，课程不会替你跑完。"],
          effects: [{ stress: -4 }, { attr: "tipo", add: -1 }, { attr: "xueshi", add: 1 }],
        },
      },
    ],
  },
  {
    id: "daily_course_mooc_blackout",
    kind: "scene",
    pool: "daily",
    title: "网课刷到一半断电",
    scene: "dorm",
    tags: ["study", "phone"],
    when: { stat: "sem", gte: 1 },
    text: [
      "网课进度停在百分之九十八，寝室忽然一黑。电脑在断电前勇敢地弹出低电量提示，然后替你下了线。课程今晚截止，手机还有百分之十九的电，流量包却只剩一个小尾巴。走廊有人举着手电问，谁家的电饭锅刚开始煮粥。",
    ],
    choices: [
      {
        label: "买流量接着学",
        cost: 15,
        ok: {
          text: [
            "你缩小画质看完最后一段，终于拿到完成记录。手机热得像暖手宝，洗澡前还得借个充电口。",
          ],
          effects: [{ attr: "xueshi", add: 3 }, { stress: 4 }],
        },
      },
      {
        label: "截图申请延期",
        ok: {
          text: [
            "你拍下停电的走廊，给助教提交说明。延期还没获批，今晚先关屏，未完成的进度留在心里。",
          ],
          effects: [{ stress: -3 }, { attr: "xueshi", add: -1 }],
        },
      },
    ],
  },
  {
    id: "daily_course_proxy_ad",
    kind: "scene",
    pool: "daily",
    title: "慕课代刷广告",
    scene: "phone",
    tags: ["study", "phone"],
    when: { stat: "sem", gte: 2 },
    text: [
      "课程群混进一条广告：「全程代刷，保证结课。」头像是一只正在看书的鸭子，报价却比你的教材还贵。你还有八节视频没看，明天也有别的作业。往上翻两屏，课程老师刚发过账号安全提醒，下面一个回复都没有。",
    ],
    choices: [
      {
        label: "拆成小段自己学",
        check: { attr: "xueshi", dc: 40 },
        ok: {
          text: [
            "你把视频拆进几个空档，关键概念总算接上。结课记录干干净净，这周的娱乐时间也压缩了一截。",
          ],
          effects: [{ attr: "xueshi", add: 4 }, { stress: 6 }],
        },
        fail: {
          text: [
            "你认真看了三节，进度仍追不上截止。你给助教发信问补修办法，不把账号交给那只鸭子。",
          ],
          effects: [{ attr: "xueshi", add: 1 }, { stress: 7 }],
        },
      },
      {
        label: "拒绝广告报补修",
        sayNo: true,
        ok: {
          text: [
            "你屏蔽代刷账号，按课程说明登记补修。眼前的压力少一点，之后的课表则多出一块不能挪的时间。",
          ],
          effects: [{ stress: -4 }, { attr: "xueshi", add: -1 }, { attr: "yueli", add: 1 }],
        },
      },
    ],
  },
  {
    id: "daily_course_gpa_calculator",
    kind: "scene",
    pool: "daily",
    title: "绩点计算器",
    scene: "phone",
    tags: ["study", "track"],
    when: { stat: "sem", gte: 3 },
    text: [
      "你往绩点计算器里输入一个理想分数，总绩点只动了零点零几。把另一门课改成满分，也还是那个小数点。室友问你是在算成绩还是给未来做精装修，你笑了一下，又忍不住把已出分的课程逐个核对，桌上的复习资料一页没动。",
    ],
    choices: [
      {
        label: "核对学分再规划",
        check: { attr: "xueshi", dc: 48 },
        ok: {
          text: [
            "你找出一门算错权重的课，把时间分给真正重要的部分。表格终于关上，脑袋却还在自动加权。",
          ],
          effects: [{ attr: "xueshi", add: 3 }, { attr: "yueli", add: 2 }, { stress: 4 }],
        },
        fail: {
          text: [
            "你换了两种算法，结果仍差最后一位小数。你记下疑问准备问教务，晚上的计划只完成了表头。",
          ],
          effects: [{ attr: "yueli", add: 1 }, { stress: 6 }],
        },
      },
      {
        label: "关表先做眼前题",
        ok: {
          text: [
            "你把页面收藏，抽出一张练习纸。未来暂时没有精确到小数点，今晚至少有一道题能写完。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { attr: "linggan", add: -1 }, { stress: -3 }],
        },
      },
    ],
  },
  {
    id: "daily_course_paid_notes",
    kind: "scene",
    pool: "daily",
    title: "期末前的知识付费",
    scene: "phone",
    tags: ["study", "work"],
    when: { stat: "sem", gte: 1 },
    text: [
      "期末前，一份「重点精讲」出现在二手群，封面写着三小时救回一学期。目录确实和课程接近，试读却只有两张彩色思维导图。卖家说今晚涨价，你看看倒计时，再看看自己没拆封的习题册，感觉两边都在催你先交点什么。",
    ],
    choices: [
      {
        label: "买资料对照教材",
        cost: 39,
        ok: {
          text: [
            "资料帮你整理了框架，却没包含老师反复强调的例题。你留着有用的几页，剩下仍得自己补。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { stress: 3 }],
        },
      },
      {
        label: "翻教材列提纲",
        check: { attr: "xueshi", dc: 43 },
        ok: {
          text: [
            "你自己列出一页重点，连着补了两道例题。省下的钱还在，今晚能睡的时间已经少了一小时。",
          ],
          effects: [{ attr: "xueshi", add: 4 }, { stress: 5 }],
        },
        fail: {
          text: [
            "你抄了半晚目录，才发现每节都像重点。你停下来向助教确认范围，进度比广告承诺的慢得多。",
          ],
          effects: [{ attr: "xueshi", add: 1 }, { stress: 6 }],
        },
      },
    ],
  },
];

export default events;
