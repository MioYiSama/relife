import { BALANCE } from "@/game/balance";
import type { EventDef, TrackId, Tier } from "@/game/types";

const M = BALANCE.milestones;

export const FIRST_RESULT_TEXT = {
  high: [
    "你在成绩页面反复确认学号，生怕高分属于隔壁同名同学。奖学金通知紧跟着弹出来，桌上的复习草稿还没来得及收。室友问今晚吃什么，你第一次觉得可以把菜单往后翻一页。",
  ],
  pass: [
    "你点开第一份成绩单，手指在刷新键上停了一会儿。分数没有想象中漂亮，也没把天花板砸下来。室友把选课群里的避雷名单转给你，你开始知道，大学里的学习还得自己摸索。",
  ],
  low: [
    "你盯着成绩单里没过的那一门，先把手机扣在桌上。走廊有人拆快递，有人问中午吃什么，生活并没有停。补考通知已经发到班群，你翻出课本，发现第一页还夹着开学的车票。",
  ],
} satisfies Record<string, string[]>;

export function getFirstResultText(gpa: number): string[] {
  return gpa >= M.firstHigh
    ? FIRST_RESULT_TEXT.high
    : gpa >= M.firstPass
      ? FIRST_RESULT_TEXT.pass
      : FIRST_RESULT_TEXT.low;
}

type TrackCopy = { title: string; text: string[] };
export const MIDWAY_COPY: Record<TrackId, TrackCopy> = {
  baoyan: {
    title: "夏令营的号码牌",
    text: [
      "你在夏令营签到处领到一张号码牌，夹子比纸厚。候场的人低头改自我介绍，走廊空调吹得手背发凉。轮到你时，屏幕上是改过十七遍的第一页，你决定先把名字和做过的事说清楚。",
    ],
  },
  kaoyan: {
    title: "报名表的最后一栏",
    text: [
      "你把考研报名页面开了又关，院校名单在收藏夹里挤成一团。室友提醒你照片不能露眉毛以外的奇怪东西，你才发现上传的是食堂证件照。志愿只能填一份，今晚得先选一个能认真准备的目标。",
    ],
  },
  job: {
    title: "第一场面试",
    text: [
      "你提前二十分钟到会议室，在门口把简历四个角捋平。面试官问起项目里最难的一步，你脑子里先闪过打印店卡纸。桌上那杯水还没动，你决定从自己真正做过的部分开始讲。",
    ],
  },
  gongwu: {
    title: "岗位表拉到最右边",
    text: [
      "你在岗位表里筛掉一大半选项，滚动条仍然细得像一根针。专业、地区、人数，每一列都得重新看。室友问你到底想去哪座城，你把鼠标停下来，第一次不只盯着最后那列报名人数。",
    ],
  },
  abroad: {
    title: "查分页面终于打开",
    text: [
      "你等语言考试成绩等到网页刷新都能背出节奏，验证码倒是每次不同。分数终于出现，旁边的申请表还有几格空白。桌上散着学校清单和预算纸，你先把现在能交的材料摆到一起。",
    ],
  },
  startup: {
    title: "第一次路演",
    text: [
      "你把路演投影调好，封面上的标志还有一点歪。台下第一句问题不是梦想，是谁愿意为这个东西付钱。你翻到用户记录那页，终于庆幸前几天没有只在宿舍里问室友好不好用。",
    ],
  },
  none: {
    title: "室友们都在忙",
    text: [
      "你回到宿舍，桌上分别摊着考研真题、面试西装和一份岗位表。有人问你接下来怎么打算，语气只是顺口，你却拿着水杯站了半天。你还没选定方向，但今天的空白也需要由自己安排。",
    ],
  },
};

export const SPRINT_COPY: Record<TrackId, TrackCopy> = {
  baoyan: {
    title: "推免材料最后一版",
    text: [
      "你把推免材料按清单排好，订书机偏偏在最后一本卡住。邮件截止时间写得很清楚，推荐信也终于回到收件箱。你关掉群里的排名讨论，准备把这几页真正能说明自己的材料再过一遍。",
    ],
  },
  kaoyan: {
    title: "考场门口的冷风",
    text: [
      "你在考场门口确认座位号，口袋里是两支新笔和一张折了四次的准考证。有人还在背最后一页，有人闭着眼。铃声响起，你把书收进包里，剩下的几个小时只需要面对眼前这张卷子。",
    ],
  },
  job: {
    title: "终面的那道追问",
    text: [
      "你在终面里讲完项目，对面问，如果重做一次会改哪里。准备好的漂亮句子突然不太够用。你看着桌上写满批注的简历，想起确实踩过的坑，决定把那个不太体面的返工过程讲清楚。",
    ],
  },
  gongwu: {
    title: "最后一套模拟题",
    text: [
      "你把最后一套模拟题摊开，草稿纸背面已经没有空位。倒计时开始，隔壁水杯的盖子咔哒一声扣上。做不完的题仍然做不完，你得练习判断，哪几分钟值得继续花，哪一道该先放下。",
    ],
  },
  abroad: {
    title: "提交申请之前",
    text: [
      "你在申请系统里逐项打勾，附件名字从最终版一路改到真的最终版。推荐人邮件已经确认，预算表也重新算过。提交键并不大，你却盯了很久，现在需要检查的只剩材料本身，不是想象中的人生。",
    ],
  },
  startup: {
    title: "把产品交给用户",
    text: [
      "你把产品链接发给第一批用户，群里安静了几分钟，随后冒出一个很具体的报错。演示稿里没有这一页，账户里的钱也不够无限试错。你拉过椅子，准备先解决那个让人没法继续用的问题。",
    ],
  },
  none: {
    title: "先把这件小事做完",
    text: [
      "你翻到计划本的最后几页，前面的方向栏仍然空着。室友的日历已经排到毕业，你今天只有一项想做完的小事。窗外球场亮了灯，你决定不再用比较耗掉整晚，先给自己的时间留下一点实物。",
    ],
  },
};

export const RESULT_COPY: Record<TrackId, Record<Tier, string>> = {
  baoyan: {
    S: "你收到最想去的研究组录取通知，附件里连报到事项都写好了。",
    A: "你收到本校录取通知，熟悉的实验楼又有了下一阶段的座位。",
    B: "你在候补名单里等到递补通知，确认邮件的手指还有些发抖。",
    F: "你没等到录取通知，桌上的备考资料需要重新排出一份计划。",
  },
  kaoyan: {
    S: "你查到的分数超过目标线，复试结果也把你的名字留在名单里。",
    A: "你反复核对拟录取名单，终于可以把那摞真题从桌中央移开。",
    B: "你收到调剂录取，学校不在最初的清单里，录取两个字却很真切。",
    F: "你查完结果，在二战与换条路之间，给自己留出一次认真商量的时间。",
  },
  job: {
    S: "你收到大公司的录用邮件，反复确认的重点从薪资变成入职日期。",
    A: "你收到一份合适的录用通知，开始逐条读合同里不再抽象的内容。",
    B: "你拿到小公司的录用通知，待遇和休息安排都需要重新掂量。",
    F: "你把没有回音的投递移到一边，准备更新简历，继续找下一次机会。",
  },
  gongwu: {
    S: "你在录取名单上找到名字，岗位和城市终于不再只是表格里的筛选项。",
    A: "你确认公示名单，家里的电话很快打来，先问你今天吃过饭没有。",
    B: "你收到事业单位的录取消息，先前改过的计划在这里接上一段。",
    F: "你没进最后的名单，把成绩记下来，再决定是否值得准备下一次。",
  },
  abroad: {
    S: "你收到带全额资助的录取，预算表上最重的那几行终于有了着落。",
    A: "你收到海外学校的录取邮件，接下来要把签证和费用一项项办妥。",
    B: "你收到一年制项目的录取，课程、花费和回程的安排都还需要细看。",
    F: "你没拿到合适的录取，先把申请支出记清楚，再决定下一年怎么过。",
  },
  startup: {
    S: "你收到投资确认，账户和责任一起变重，第一件事是核对合同。",
    A: "你发现项目已经能付出下一笔工资，公司还活着，需要继续照看。",
    B: "你把计划缩成一家小店，房租、进货和今天卖出去的杯数都有了形状。",
    F: "你合上亏损报表，欠款仍要处理，但先得把团队的交接和账目理清。",
  },
  none: {
    S: "你没有等一张统一的录取表，最近做成的事已经给你一些方向。",
    A: "你没有固定的放榜页面，几次尝试却让下一步比开学时具体了一点。",
    B: "你没有选定一条赛道，毕业日期仍然走近，眼前还有可以动手的事。",
    F: "你没有一份现成的去向，把空白放在桌上，开始列出愿意尝试的第一步。",
  },
};

const events: EventDef[] = [
  {
    id: "ms_checkin",
    kind: "scene",
    pool: "milestone",
    title: "四张床，新的学期",
    sticker: "school",
    scene: "dorm",
    text: [
      "你拖着行李箱找到宿舍，轮子在门槛上卡了一下。{r1}正擦桌子，{r2}把插线板递过来，{r3}指了指剩下的床位。录取通知书还在背包里，窗外有人喊着领被褥，你得先给接下来的四年找个落脚处。",
    ],
    choices: [
      {
        label: "挑靠窗的床",
        ok: {
          text: ["你把书包放在窗边，先领到了傍晚的光，也领到了以后关窗的任务。"],
          effects: [
            { attr: "linggan", add: 2 },
            {
              when: { stat: "sem", lte: BALANCE.callbacks.setupLastSem.window },
              then: [{ flag: "mark_window" }],
            },
          ],
        },
      },
      {
        label: "挑靠门的床",
        ok: {
          text: ["你靠着门放好行李，室友很快记住了你，顺手关门也成了你的日常。"],
          effects: [
            { attr: "renyuan", add: 2 },
            {
              when: { stat: "sem", lte: BALANCE.callbacks.setupLastSem.door },
              then: [{ flag: "mark_door" }],
            },
          ],
        },
      },
      {
        label: "爬上剩下的铺",
        ok: {
          text: ["你把课本摆到床头，爬梯有点硌脚，好在暂时没人来借你的桌角。"],
          effects: [
            { attr: "xueshi", add: 2 },
            {
              when: { stat: "sem", lte: BALANCE.callbacks.setupLastSem.upper_bunk },
              then: [{ flag: "mark_upper_bunk" }],
            },
          ],
        },
      },
    ],
  },
  {
    id: "ms_junxun",
    kind: "scene",
    pool: "milestone",
    title: "军训最后一次集合",
    sticker: "sun",
    scene: "playground",
    text: [
      "你把帽檐压低一点，操场上的白线被太阳晒得发亮。教官说站完这一轮就结营，队列里连吞口水都格外清楚。室友在旁边悄悄挪了挪水壶，你算着剩下的分钟，也留意着自己是不是需要休息。",
    ],
    choices: [
      {
        label: "站好最后一班",
        check: { attr: "tipo", dc: M.militaryDc },
        ok: {
          text: ["你站到哨声响起，腿酸得真实。回宿舍时，楼梯看起来没有来时那么长。"],
          effects: [{ attr: "tipo", add: 3 }],
        },
        fail: {
          text: ["你举手示意头晕，室友扶你去医务室。结营照晚点再拍，先把水喝了。"],
          effects: [{ stress: 5 }, { npc: "roommate_random", add: 3 }],
        },
      },
      {
        label: "申请到阴处休息",
        sayNo: true,
        ok: {
          text: ["你说明身体不适，在树荫下坐稳。少站了一轮，收操后再补领结营材料。"],
          effects: [{ stress: -3 }, { attr: "tipo", add: -1 }],
        },
      },
    ],
  },
  {
    id: "ms_clubs",
    kind: "scene",
    pool: "milestone",
    special: "clubs",
    title: "百团大战",
    sticker: "megaphone",
    scene: "clubroom",
    text: [
      "你走进社团招新摊位，夏栀递来一张被风吹得卷边的传单。琴弦的试音和球鞋声挤在一起，报名表下面还压着半杯奶茶。每个摊位都说每周只花一点时间，你看了看自己的课表，打算最多选两个。",
    ],
    choices: [
      {
        label: "看看摊位",
        ok: {
          text: ["你把几张报名表摊平，准备认真问问活动时间，不只看桌上的免费糖。"],
          effects: [],
        },
      },
      {
        label: "先不报名",
        sayNo: true,
        ok: {
          text: ["你把传单留在包里，今天先不填表。空下来的时间，也得由自己安排。"],
          effects: [{ stress: -5 }],
        },
      },
    ],
  },
  {
    id: "ms_first_result",
    kind: "scene",
    pool: "milestone",
    title: "第一次成绩单",
    sticker: "memo",
    scene: "dorm",
    text: FIRST_RESULT_TEXT.pass,
    choices: [
      {
        label: "整理下学期笔记",
        when: { stat: "sem", gte: 1 },
        ok: {
          text: ["你把失分最多的几页折好，晚上的空闲少了一点，下次复习总算有了起点。"],
          effects: [{ attr: "xueshi", add: 2 }, { stress: 3 }],
        },
      },
      {
        label: "关掉成绩页面",
        sayNo: true,
        ok: {
          text: ["你暂时放下手机，去接一杯水。成绩留在页面里，今晚先不继续比较。"],
          effects: [{ stress: -4 }],
        },
      },
    ],
  },
  {
    id: "ms_transfer",
    kind: "scene",
    pool: "milestone",
    title: "转专业窗口",
    sticker: "books",
    scene: "classroom",
    text: [
      "你在公告栏前读完转专业通知，纸角被风吹得不停拍墙。新的课程表看起来很陌生，原来的课本也还没收进箱子。机会不是把四年重来一遍，你需要想清楚，自己想换掉的是专业，还是某一门难课。",
    ],
    choices: [
      {
        label: "看看可转的专业",
        when: { stat: "gpa", gte: M.transferGpa },
        ok: {
          text: ["你把备选课程表拿到手，开始逐项比较，原来熟悉的学习安排也得重新适应。"],
          effects: [{ stress: 4 }],
        },
      },
      {
        label: "留在现在的专业",
        sayNo: true,
        ok: {
          text: ["你收起通知，继续沿用手里的课表。留下不是保证轻松，只是这次不换路。"],
          effects: [{ stress: -2 }],
        },
      },
    ],
  },
  {
    id: "ms_cet",
    kind: "scene",
    pool: "milestone",
    title: "耳机里先响起试音",
    sticker: "headphone",
    scene: "exam",
    text: [
      "你坐在四级考场里，先把耳机音量调到不刺耳的位置。监考老师又提醒一遍不要提前翻卷，旁边有人检查了三次电池。窗外一辆自行车铃响过去，你压平答题卡的角，准备在规定的时间里把能写的写完。",
    ],
    choices: [
      {
        label: "提笔认真作答",
        check: { attr: "xueshi", dc: M.cetDc },
        ok: {
          text: ["你在交卷前补完最后一句，查分时终于看到合格，词汇书可以暂时收起来。"],
          effects: [
            { attr: "yueli", add: 3 },
            { flag: "cet_passed" },
            {
              when: { stat: "sem", lte: BALANCE.callbacks.setupLastSem.cet_notes },
              then: [{ flag: "mark_cet_notes" }],
            },
          ],
        },
        fail: {
          text: ["你差一点够到合格线，下学期还得再来。先记住这次最容易卡住的题型。"],
          effects: [{ stress: 6 }, { flag: "cet_retry" }, { queue: "ms_cet", delay: 3 }],
        },
      },
      {
        label: "按自己的节奏写",
        ok: {
          text: ["你把会做的题先写完，暂时不争这一张证书，下次考试仍然需要重新准备。"],
          effects: [{ stress: -2 }, { flag: "cet_retry" }, { queue: "ms_cet", delay: 3 }],
        },
      },
    ],
  },
  {
    id: "ms_contest",
    kind: "scene",
    pool: "milestone",
    title: "报名表还差一个名字",
    sticker: "trophy",
    scene: "lab",
    text: [
      "你把比赛通知转进宿舍群，消息下面很快冒出几种不同的意见。有人会写代码，有人擅长做展示，也有人先问结束后吃什么。报名表还差搭档的名字，你得选一个人一起承担截止日期，而不只是一起领奖。",
    ],
    choices: [
      {
        label: "叫上室友组队",
        check: { attr: "xueshi", dc: M.contestDc },
        ok: {
          text: ["你和搭档把最后一版交上去，获奖通知发来时，聊天记录里还留着凌晨的改稿。"],
          effects: [{ flag: "contest_win" }],
        },
        fail: {
          text: ["你和搭档没进获奖名单，收好评审意见，再一起把借来的设备还回去。"],
          effects: [{ stress: 5 }],
        },
      },
      {
        label: "放下这次报名",
        sayNo: true,
        ok: {
          text: ["你把比赛时间从日历里划掉，给眼前的课程留了位置，也错过这次合作。"],
          effects: [{ stress: -3 }],
        },
      },
    ],
  },
  {
    id: "ms_track",
    kind: "scene",
    pool: "milestone",
    title: "该想想以后了",
    sticker: "compass",
    scene: "dorm",
    text: [
      "你在宿舍的日历上翻到大三，空白处已经贴着几张考试和招聘通知。室友的打算各不相同，聊天总在某个城市或某张证书上停住。你不需要今天替一生签字，但接下来这一段时间，确实该由自己选个方向。",
    ],
    choices: [
      {
        label: "翻开方向清单",
        when: { stat: "sem", gte: 4 },
        ok: {
          text: ["你把不同方向的准备事项逐一看过，选择会占用时间，也会让接下来的安排具体。"],
          effects: [],
        },
      },
      {
        label: "再给自己一点时间",
        ok: {
          text: ["你暂时不锁定方向，空白仍在日历上，往后也需要自己给出一个安排。"],
          effects: [{ setTrack: "none" }],
        },
      },
    ],
  },
  {
    id: "ms_midway",
    kind: "scene",
    pool: "milestone",
    ...MIDWAY_COPY.none,
    scene: "dorm",
    choices: [
      {
        label: "认真走出下一步",
        when: { stat: "sem", gte: 5 },
        ok: {
          text: ["你把需要准备的事情拆成今天能做的一项，进展不大，却有了可以接着走的地方。"],
          effects: [{ track: 4 }, { stress: 4 }],
        },
      },
      {
        label: "留半天重新想想",
        sayNo: true,
        ok: {
          text: ["你没有跟着群里的时间表冲出去，先把疑问记下来，也暂时放慢了准备进度。"],
          effects: [{ stress: -4 }, { track: -2 }],
        },
      },
    ],
  },
  {
    id: "ms_recheck",
    kind: "scene",
    pool: "milestone",
    title: "再看一眼自己的方向",
    sticker: "compass",
    scene: "classroom",
    text: [
      "你拿到新学期的资格说明，表格把绩点和记录分成几栏，没有哪一栏会替人解释心情。原先写下的方向还在，你也比那时多走了一年。继续和改道都需要付出准备，现在至少可以把真实情况放在桌面上。",
    ],
    choices: [
      {
        label: "继续原来的安排",
        when: { stat: "sem", gte: 6 },
        ok: {
          text: ["你把已有材料重新排好，没有重新起跑，但仍要处理接下来更密集的日程。"],
          effects: [{ stress: 3 }],
        },
      },
      {
        label: "重新比较方向",
        ok: {
          text: ["你打开另一份清单，改道会损失一部分准备，接下来的时间要重新分配。"],
          effects: [],
        },
      },
    ],
  },
  {
    id: "ms_sprint",
    kind: "scene",
    pool: "milestone",
    ...SPRINT_COPY.none,
    scene: "classroom",
    choices: [
      {
        label: "专心完成最后一关",
        check: { attr: "xueshi", dc: M.sprintDc },
        ok: {
          text: ["你把准备过的内容稳稳做完，走出门时才发现，手心攥出了一小片汗。"],
          effects: [{ track: M.sprintGain }, { stress: 4 }],
        },
        fail: {
          text: ["你在最紧的地方卡了一下，准备没能全部用上，先离开现场喝口水再复盘。"],
          effects: [{ track: M.sprintLoss }, { stress: 6 }],
        },
      },
      {
        label: "收住节奏保留余力",
        sayNo: true,
        ok: {
          text: ["你没有把今晚也填满，提前收好材料。少争一点进度，换来一次完整休息。"],
          effects: [{ track: -2 }, { stress: -6 }],
        },
      },
    ],
  },
  {
    id: "ms_result",
    kind: "scene",
    pool: "milestone",
    title: "放榜这一天",
    sticker: "envelope",
    scene: "dorm",
    text: [
      "你打开等了很久的页面，先看名字，再看旁边那一行结果。宿舍的水壶刚好跳闸，熟悉的声响让你回过神来。过去几年的安排在这一刻有了回音，但明天的早餐、行李和下一步，仍要一件一件处理。",
    ],
    choices: [
      {
        label: "把消息告诉家里",
        when: { stat: "sem", gte: 7 },
        ok: {
          text: ["你拨通电话，把结果和打算一起说完。家里没有替你决定，只提醒你按时吃饭。"],
          effects: [{ counter: "callHome", add: 1 }, { stress: -3 }],
        },
      },
      {
        label: "留一点独处的时间",
        ok: {
          text: ["你把页面存好，独自走到楼下。晚些时候再解释，现在先让自己消化这个结果。"],
          effects: [{ stress: -4 }],
        },
      },
    ],
  },
  {
    id: "ms_thesis",
    kind: "scene",
    pool: "milestone",
    title: "论文题目不能再叫暂定",
    sticker: "memo",
    scene: "lab",
    text: [
      "你把毕设选题表推到桌子中间，文件名里还写着暂定两个字。导师问你准备用剩下的时间做到哪一步，没有要求你当场改变世界。日历上的答辩日期已经圈好，你得在想做、能做和来得及做之间给出一个答案。",
    ],
    choices: [
      {
        label: "选能做扎实的题",
        when: { stat: "sem", gte: 7 },
        ok: {
          text: ["你把范围缩到能验证清楚的一块，少一点展示的野心，换来可落实的答辩材料。"],
          effects: [{ finals: 4 }, { stress: 3 }, { flag: "thesis_steady" }],
        },
      },
      {
        label: "挑战一直想做的题",
        check: { attr: "linggan", dc: M.thesisDc },
        ok: {
          text: ["你把最难解释的部分终于做通，答辩稿多了扎实的一页，也占掉几个周末。"],
          effects: [{ finals: 10 }, { stress: 8 }, { flag: "thesis_ambitious" }],
        },
        fail: {
          text: ["你没在截止前补齐验证，只能带着缺口答辩。先把边界和现有结果写清楚。"],
          effects: [{ finals: -6 }, { stress: 6 }, { flag: "thesis_ambitious" }],
        },
      },
      {
        label: "压到最低要求",
        ok: {
          text: ["你交出一份勉强完整的稿子，今晚能睡了，答辩时也得承担准备不足的部分。"],
          effects: [{ finals: -4 }, { stress: -10 }, { flag: "thesis_rushed" }],
        },
      },
    ],
  },
  {
    id: "ms_farewell",
    kind: "scene",
    pool: "milestone",
    title: "最后一次约齐四个人",
    sticker: "graduation-cap",
    scene: "graduation",
    text: [
      "你把毕业材料放进文件袋，宿舍里已经有一张桌子收空。群里有人发来车票时间，约饭的消息第一次需要避开好几座城市。你翻出刚入学时的合照，才发现当年站得很拘谨的几个人，现在连点菜都不用重新问。",
    ],
    choices: [
      {
        label: "约一顿散伙饭",
        when: { stat: "sem", gte: 7 },
        cost: 200,
        ok: {
          text: ["你把餐桌边的位置留齐，饭菜慢慢凉了，没人急着先走。这次道别终于说出口。"],
          effects: [{ flag: "farewell_dinner" }, { npc: "roommates", add: 5 }, { stress: -4 }],
        },
      },
      {
        label: "认真商量同一座城",
        when: { flag: "dating" },
        ok: {
          text: ["你把两份行程摆在一起，选择去同一座城，也接受原有安排需要重新调整。"],
          effects: [{ flag: "follow_love" }, { stress: 5 }],
        },
      },
      {
        label: "把道别写在留言里",
        sayNo: true,
        ok: {
          text: ["你没有凑成这顿饭，仍把想说的话认真写下。车站很赶，留言可以慢慢读。"],
          effects: [{ stress: -2 }],
        },
      },
    ],
  },
];

/** Fresh event objects: callers may replace choices without mutating the registry. */
export function getTrackMilestone(
  id: "ms_midway" | "ms_sprint" | "ms_result",
  track: TrackId,
  tier: Tier = "F",
): EventDef {
  const base = events.find((event) => event.id === id)!;
  const event: EventDef = {
    ...base,
    text: [...base.text],
    choices: base.choices.map((choice) => ({ ...choice })),
  };
  if (id === "ms_midway") Object.assign(event, MIDWAY_COPY[track]);
  if (id === "ms_sprint") {
    Object.assign(event, SPRINT_COPY[track]);
    event.choices[0] = {
      ...event.choices[0]!,
      check: {
        attr:
          track === "job" || track === "startup"
            ? "yueli"
            : track === "none"
              ? "linggan"
              : "xueshi",
        dc: M.sprintDc,
      },
    };
  }
  if (id === "ms_result") {
    event.text = [
      RESULT_COPY[track][tier] +
        "你把页面存下来，水壶在桌边咔哒一声跳停。走廊里有人欢呼，也有人安静收好手机。你给自己倒了一杯水，接下来要做的事，仍然可以一件一件安排。",
    ];
  }
  event.text = [...event.text];
  return event;
}

export default events;
