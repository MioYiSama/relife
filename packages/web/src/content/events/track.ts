import type { EventDef } from "@/game/types";

const events: EventDef[] = [
  {
    id: "track_baoyan_1",
    kind: "scene",
    pool: "track",
    title: "排名表里的小数点",
    scene: "library",
    when: { all: [{ track: "baoyan" }, { stat: "sem", gte: 4 }] },
    tags: ["track"],
    text: [
      "你把成绩单和推免细则摊在一起，发现自己一直算错一门课的学分权重。排名表上相邻两行只差一点，群里却已经有人讨论夏令营住哪。你重新打开表格，课程成绩、材料证明和竞赛加分挤在同一块屏幕上。",
    ],
    choices: [
      {
        label: "逐项核对申请条件",
        check: { attr: "xueshi", dc: 57 },
        ok: {
          text: [
            "你按正式细则重新算过，把缺少的证明单独列出来。排名没有凭空上升，接下来该补什么倒终于清楚。",
          ],
          effects: [{ track: 6 }, { attr: "xueshi", add: 2 }, { stress: 6 }],
        },
        fail: {
          text: [
            "你发现一项加分还需额外认证，原来的估算暂时作废。得重新找材料，今晚也没心思再刷申请群。",
          ],
          effects: [{ track: -3 }, { attr: "yueli", add: 1 }, { stress: 8 }],
        },
      },
      {
        label: "先守住本学期成绩",
        ok: {
          text: [
            "你把申请清单缩到最急的两项，剩下时间留给课程。信息搜集慢了一些，每天的复习安排仍得踏实执行。",
          ],
          effects: [{ track: 2 }, { attr: "xueshi", add: 2 }, { stress: 4 }],
        },
      },
    ],
  },
  {
    id: "track_baoyan_2",
    kind: "scene",
    pool: "track",
    title: "邮件附件不是最终版",
    scene: "library",
    when: { all: [{ track: "baoyan" }, { stat: "sem", gte: 5 }] },
    tags: ["track"],
    text: [
      "你准备联系意向课题组，邮件草稿写得比课程论文开头还客气。老师的研究介绍里，有几个词你只在综述里见过。附件文件名仍带着修改中，群友建议广撒网，你却连这封邮件里说的研究兴趣都还没讲具体。",
    ],
    choices: [
      {
        label: "读论文再写邮件",
        check: { attr: "xueshi", dc: 60 },
        ok: {
          text: [
            "你挑一篇相关论文读透，把兴趣写成一个能讨论的问题。邮件终于发出，这两晚的娱乐安排也让给了文献。",
          ],
          effects: [{ track: 7 }, { attr: "xueshi", add: 3 }, { stress: 8 }],
        },
        fail: {
          text: [
            "你卡在论文的方法部分，发现草稿里的表述并不准确。邮件暂时没发，申请日历又少了两天空余。",
          ],
          effects: [{ track: -2 }, { attr: "xueshi", add: 2 }, { stress: 9 }],
        },
      },
      {
        label: "只整理已熟悉方向",
        ok: {
          text: [
            "你删去自己解释不了的兴趣点，只保留做过的课程项目。申请范围收窄，材料总算不再像替陌生人写简历。",
          ],
          effects: [{ track: 3 }, { attr: "yueli", add: 1 }, { stress: 4 }],
        },
      },
    ],
  },
  {
    id: "track_baoyan_3",
    kind: "scene",
    pool: "track",
    title: "十分钟讲清做过什么",
    scene: "classroom",
    when: { all: [{ track: "baoyan" }, { stat: "sem", gte: 6 }] },
    tags: ["track"],
    text: [
      "你借到一间空教室练申请汇报，第一遍还没讲到结果，十分钟就用完了。帮忙听的同学问，这个项目里哪些部分是你独立完成的。你重新看向那几页写满团队成果的幻灯片，决定今晚得给自己的工作留出准确的位置。",
    ],
    choices: [
      {
        label: "重排个人贡献",
        check: { attr: "renyuan", dc: 60 },
        ok: {
          text: [
            "你删掉铺陈背景的几页，把负责的步骤和局限讲清楚。第二遍仍然紧张，但已经能在规定时间里回答追问。",
          ],
          effects: [{ track: 8 }, { attr: "renyuan", add: 2 }, { stress: 8 }],
        },
        fail: {
          text: [
            "你在追问里又混淆了团队分工，停下来逐处核实。原定今晚定稿的汇报得再练，休息时间也随之缩短。",
          ],
          effects: [{ track: -3 }, { attr: "yueli", add: 1 }, { stress: 10 }],
        },
      },
      {
        label: "压缩成保守版本",
        ok: {
          text: [
            "你只保留能够独立解释的部分，把不确定的数据撤下。汇报少了亮眼的篇幅，却需要接受准备还不充分的事实。",
          ],
          effects: [{ track: 3 }, { stress: 4 }],
        },
      },
    ],
  },
  {
    id: "track_kaoyan_1",
    kind: "scene",
    pool: "track",
    title: "占座纸条写到明年",
    scene: "library",
    when: { all: [{ track: "kaoyan" }, { stat: "sem", gte: 4 }] },
    tags: ["track"],
    text: [
      "你背着参考书到图书馆，靠窗一排全压着占座纸条，有一张写着备考勿动。管理员说长期空置的座位会清理，也提醒别替别人挪书。你还没坐下就开始焦虑，目录里的复习计划却连第一周都排得过满。",
    ],
    choices: [
      {
        label: "换座并重排计划",
        check: { attr: "xueshi", dc: 54 },
        ok: {
          text: [
            "你找到普通阅览位，把一天的任务删到真正能完成。窗景让给了别人，第一组练习总算按计划做完。",
          ],
          effects: [{ track: 6 }, { attr: "xueshi", add: 2 }, { stress: 5 }],
        },
        fail: {
          text: [
            "你换了两层楼才坐下，第一组题仍比预计耗时许多。计划表再次改写，空白格看起来也有点刺眼。",
          ],
          effects: [{ track: -2 }, { attr: "xueshi", add: 1 }, { stress: 7 }],
        },
      },
      {
        label: "改去空教室复习",
        ok: {
          text: [
            "你去空教室复习，晚课前得带书换一次地方。安静的整块时间少了，至少不再盯着那张占座纸条发愁。",
          ],
          effects: [{ track: 3 }, { stress: 3 }],
        },
      },
    ],
  },
  {
    id: "track_kaoyan_2",
    kind: "scene",
    pool: "track",
    title: "参考书单悄悄换了",
    scene: "library",
    when: { all: [{ track: "kaoyan" }, { stat: "sem", gte: 5 }] },
    tags: ["track"],
    text: [
      "你在目标院系的招生页发现新版参考书单，多了一本没见过的教材。备考群里有人说只是换皮，有人已经下单全套资料。你手上的旧书写满批注，距离做完一轮复习还差好几章，不能只凭群消息决定全部推倒重来。",
    ],
    choices: [
      {
        label: "核对大纲列差异",
        check: { attr: "xueshi", dc: 58 },
        ok: {
          text: [
            "你把大纲和目录并排对照，圈出确实新增的内容。旧笔记还能用，只是周末必须留出补读的时间。",
          ],
          effects: [{ track: 7 }, { attr: "xueshi", add: 2 }, { stress: 7 }],
        },
        fail: {
          text: [
            "你把相似章节当成同一内容，试做题时才发现缺了一块。复习顺序得重新排，群里的催促也更让人心烦。",
          ],
          effects: [{ track: -3 }, { stress: 9 }],
        },
      },
      {
        label: "借来新书逐章补",
        cost: 60,
        ok: {
          text: [
            "你付了资料打印费，借书按差异目录慢慢补。没敢赌新版变化很小，原定周末的出游也只能取消。",
          ],
          effects: [{ track: 4 }, { attr: "xueshi", add: 1 }, { stress: 5 }],
        },
      },
    ],
  },
  {
    id: "track_kaoyan_3",
    kind: "scene",
    pool: "track",
    title: "把会做换成按时做完",
    scene: "classroom",
    when: { all: [{ track: "kaoyan" }, { stat: "sem", gte: 6 }] },
    tags: ["track"],
    text: [
      "你把历年卷放在桌上，关掉手机准备按正式时长模拟。前几次看解析时，每一道都觉得会了，真正计时却总卡在中间的大题。距离考试越来越近，你需要知道自己能完成多少，也知道这个结果未必让今晚好过。",
    ],
    choices: [
      {
        label: "完整计时并复盘",
        check: { attr: "xueshi", dc: 62 },
        ok: {
          text: [
            "你按时间取舍题目，终于把整张卷走完。复盘仍有失分，但接下来每天要补的弱项不再只是模糊的担心。",
          ],
          effects: [{ track: 8 }, { attr: "xueshi", add: 2 }, { stress: 9 }],
        },
        fail: {
          text: [
            "铃响时你还有一整题没动，熟悉的知识没能及时写出来。你把卡住的时间逐项记下，今晚需要先缓一缓。",
          ],
          effects: [{ track: -4 }, { attr: "xueshi", add: 1 }, { stress: 10 }],
        },
      },
      {
        label: "推迟模拟先休整",
        sayNo: true,
        ok: {
          text: [
            "你收起试卷，给自己留出一晚完整的睡眠。少了一次摸底，明天仍需重新坐回桌前面对那张卷子。",
          ],
          effects: [{ track: -2 }, { stress: -8 }, { attr: "tipo", add: 1 }],
        },
      },
    ],
  },
  {
    id: "track_job_1",
    kind: "scene",
    pool: "track",
    title: "简历只有半页是真的",
    scene: "library",
    when: { all: [{ track: "job" }, { stat: "sem", gte: 4 }] },
    tags: ["track"],
    text: [
      "你套好一份简历模板，删除所有示例后只剩半页。课程项目写成负责相关工作，自己看着也不知道具体做过什么。招聘通知要求附作品或成果，你翻出旧作业文件夹，里面的命名比简历更像需要解释的项目。",
    ],
    choices: [
      {
        label: "拆解项目补证据",
        check: { attr: "yueli", dc: 55 },
        ok: {
          text: [
            "你找回记录，把负责的任务和可展示的结果写具体。简历仍只有一页，准备这一页却花掉了整个晚上。",
          ],
          effects: [{ track: 6 }, { attr: "yueli", add: 2 }, { stress: 6 }],
        },
        fail: {
          text: [
            "你找不到关键文件，写好的成果数字也无法核实。只能先删掉那一行，重新联系组员核对分工。",
          ],
          effects: [{ track: -2 }, { attr: "yueli", add: 1 }, { stress: 8 }],
        },
      },
      {
        label: "先投基础岗位试水",
        ok: {
          text: [
            "你用核实过的经历投了几份基础岗位，暂时没碰最想去的那家。申请开始动起来，也得准备接受零散的回复。",
          ],
          effects: [{ track: 3 }, { stress: 4 }],
        },
      },
    ],
  },
  {
    id: "track_job_2",
    kind: "scene",
    pool: "track",
    title: "群面里没有空座位",
    scene: "fair",
    when: { all: [{ track: "job" }, { stat: "sem", gte: 5 }] },
    tags: ["track"],
    text: [
      "你参加一场线上群面，刚确认麦克风没静音，两位候选人已经同时开始分工。题目要求给活动排预算，大家却先争了五分钟谁做汇报。共享文档仍然空着，你盯着剩余时间，意识到不开口也会成为一种表现。",
    ],
    choices: [
      {
        label: "拿出预算推进讨论",
        check: { attr: "renyuan", dc: 59 },
        ok: {
          text: [
            "你把约束写进共享表，邀请大家先填数字再讨论。方案终于成形，你也得承担被集中追问预算依据的压力。",
          ],
          effects: [
            { track: 7 },
            { attr: "renyuan", add: 2 },
            { attr: "yueli", add: 1 },
            { stress: 7 },
          ],
        },
        fail: {
          text: [
            "你的建议被几次打断，最后只留下半张预算表。面试结束后，你重听记录，找出自己没讲清的切入点。",
          ],
          effects: [{ track: -3 }, { attr: "yueli", add: 2 }, { stress: 9 }],
        },
      },
      {
        label: "接下记录和核算",
        ok: {
          text: [
            "你把零散意见记成表格，提醒了两处明显超支。讨论少不了这份记录，但留给你解释思路的时间已经不多。",
          ],
          effects: [{ track: 3 }, { attr: "yueli", add: 1 }, { stress: 4 }],
        },
      },
    ],
  },
  {
    id: "track_job_3",
    kind: "scene",
    pool: "track",
    title: "薪资后面还有几行字",
    scene: "phone",
    when: { all: [{ track: "job" }, { stat: "sem", gte: 6 }] },
    tags: ["track"],
    text: [
      "你收到一份岗位意向说明，醒目的月薪下面，还有试用期、工作地点和浮动奖金的几行小字。对方希望尽快确认是否继续流程。你很想先把截图发进宿舍群，又清楚现在的开心不能替你回答实际要去哪里、怎样工作的疑问。",
    ],
    choices: [
      {
        label: "列清问题再沟通",
        check: { attr: "yueli", dc: 61 },
        ok: {
          text: [
            "你逐项问清固定薪资和地点，得到可留存的回复。结果不全如愿，但比较岗位时终于有了完整依据。",
          ],
          effects: [{ track: 8 }, { attr: "yueli", add: 2 }, { stress: 7 }],
        },
        fail: {
          text: [
            "你问得太绕，对方仍只重复总包数字。流程暂时停在确认前，你得换一种更清楚的方式重新沟通。",
          ],
          effects: [{ track: -3 }, { attr: "yueli", add: 1 }, { stress: 9 }],
        },
      },
      {
        label: "请求延后确认时间",
        ok: {
          text: [
            "你争取到短暂的考虑期，把说明发给可信的人一起看。压力缓了一些，也要接受岗位未必会一直等着你。",
          ],
          effects: [{ track: -2 }, { stress: -5 }],
        },
      },
    ],
  },
  {
    id: "track_gongwu_1",
    kind: "scene",
    pool: "track",
    title: "岗位表筛掉九成",
    scene: "library",
    when: { all: [{ track: "gongwu" }, { stat: "sem", gte: 4 }] },
    tags: ["track"],
    text: [
      "你第一次打开往年的招录岗位表，筛选按钮比想象中多。专业名称差两个字能不能报，备注里的限制算不算满足，都不能凭感觉。保存到桌面的表格已有三份，你还没开始刷题，先被几列资格条件拦在外面。",
    ],
    choices: [
      {
        label: "对照目录核条件",
        check: { attr: "xueshi", dc: 55 },
        ok: {
          text: [
            "你按官方专业目录逐项比对，把有疑问的条件另列出来。能考虑的岗位少了，却不再拿明显不符的选项安慰自己。",
          ],
          effects: [{ track: 6 }, { attr: "xueshi", add: 2 }, { stress: 6 }],
        },
        fail: {
          text: [
            "你漏看一条备注，筛出的列表需要重做。原本以为还有很多选择，现在得重新核对每一个候选岗位。",
          ],
          effects: [{ track: -2 }, { stress: 8 }],
        },
      },
      {
        label: "先练通用题型",
        ok: {
          text: [
            "你暂时关掉岗位表，先做一组基础练习。报名疑问没有消失，至少知道自己接下来该怎样安排题目训练。",
          ],
          effects: [{ track: 3 }, { attr: "xueshi", add: 1 }, { stress: 4 }],
        },
      },
    ],
  },
  {
    id: "track_gongwu_2",
    kind: "scene",
    pool: "track",
    title: "报名系统又要重传照片",
    scene: "phone",
    when: { all: [{ track: "gongwu" }, { stat: "sem", gte: 5 }] },
    tags: ["track"],
    text: [
      "你登录国考报名系统，照片审核反复提示尺寸不符。修好照片后，刚才填过的学习经历又没保存。浏览器里还开着资格说明，截止时间不会因为页面卡住往后挪，你提醒自己别在着急时把毕业时间和专业代码填错。",
    ],
    choices: [
      {
        label: "备份材料逐项提交",
        check: { attr: "xueshi", dc: 57 },
        ok: {
          text: [
            "你先把材料存好，再逐项核对提交，终于看到受理提示。审核还要等，至少这次没有凭记忆乱填空格。",
          ],
          effects: [{ track: 7 }, { attr: "yueli", add: 2 }, { stress: 7 }],
        },
        fail: {
          text: [
            "你提交后发现一项信息需要说明，只能按指引补充材料。报名没有就此结束，今晚还得盯着审核消息。",
          ],
          effects: [{ track: -3 }, { stress: 9 }],
        },
      },
      {
        label: "先核疑问再填报",
        ok: {
          text: [
            "你把不确定的资格问题列好，等咨询答复后再填。少了一次匆忙提交，留给修正材料的时间也更紧了。",
          ],
          effects: [{ track: 3 }, { stress: 5 }],
        },
      },
    ],
  },
  {
    id: "track_gongwu_3",
    kind: "scene",
    pool: "track",
    title: "最后一题还没读完",
    scene: "classroom",
    when: { all: [{ track: "gongwu" }, { stat: "sem", gte: 6 }] },
    tags: ["track"],
    text: [
      "你参加校内的限时模拟练习，草稿纸写满算式，抬头才发现后面还有整组资料题。平时不限时能做出的题，现在每一题都在挤占下一题的时间。收卷后有人约付费冲刺，你先看着自己的空题，想弄清究竟该补知识还是改顺序。",
    ],
    choices: [
      {
        label: "重做分段计时训练",
        check: { attr: "xueshi", dc: 61 },
        ok: {
          text: [
            "你记录每类题的耗时，重新安排取舍顺序。正确率没有突然翻倍，但下一轮终于能把会做的题先写完。",
          ],
          effects: [{ track: 8 }, { attr: "xueshi", add: 2 }, { stress: 8 }],
        },
        fail: {
          text: [
            "你为了赶时间漏读了几个条件，复盘分数反而更低。训练仍要继续，今晚先把失误和不会分开记清。",
          ],
          effects: [{ track: -4 }, { stress: 10 }],
        },
      },
      {
        label: "拒绝冲刺先休整",
        sayNo: true,
        ok: {
          text: [
            "你谢绝追加的冲刺安排，按原计划休息一晚。少了一轮练习，也给自己留下重新排训练顺序的余地。",
          ],
          effects: [{ track: -2 }, { stress: -7 }],
        },
      },
    ],
  },
  {
    id: "track_abroad_1",
    kind: "scene",
    pool: "track",
    title: "口语录音里的长停顿",
    scene: "classroom",
    when: { all: [{ track: "abroad" }, { stat: "sem", gte: 4 }] },
    tags: ["track"],
    text: [
      "你找一间空教室练雅思口语，话题卡让你描述一次改变计划的经历。准备时想得很完整，录音一开却只说出三句。你反复听到自己拖长的停顿，背好的漂亮表达一句也插不进这段真正需要讲清楚的经历。",
    ],
    choices: [
      {
        label: "换简单词重新录",
        check: { attr: "renyuan", dc: 56 },
        ok: {
          text: [
            "你不再等那个想不起的词，换种说法把经历讲完。表达还不华丽，回听时终于能听见一段完整的叙述。",
          ],
          effects: [{ track: 6 }, { attr: "renyuan", add: 2 }, { stress: 6 }],
        },
        fail: {
          text: [
            "你录了三遍仍被同一处卡住，只好先写下最短的提纲。今晚的口语没练顺，喉咙倒有些发干。",
          ],
          effects: [{ track: -2 }, { attr: "renyuan", add: 1 }, { stress: 8 }],
        },
      },
      {
        label: "先练短答找节奏",
        ok: {
          text: [
            "你把长话题放下，先用短答练完整句子。最难的那部分还在等着，但不必每次开口都像一次正式考试。",
          ],
          effects: [{ track: 3 }, { stress: 3 }],
        },
      },
    ],
  },
  {
    id: "track_abroad_2",
    kind: "scene",
    pool: "track",
    title: "文书不能只写热爱",
    scene: "library",
    when: { all: [{ track: "abroad" }, { stat: "sem", gte: 5 }] },
    tags: ["track"],
    text: [
      "你写的申请文书开头连用了三次热爱，读完却看不出具体想学什么。项目页面列着课程模块，和网上范文说的优势并不完全相同。你打开自己做过的课程项目，发现真正能解释申请动机的细节，一直被挤在文书最后两行。",
    ],
    choices: [
      {
        label: "对照课程重写动机",
        check: { attr: "xueshi", dc: 59 },
        ok: {
          text: [
            "你从做过的任务写到还欠缺的能力，把课程选择接在后面。文书终于有了自己的逻辑，修改占掉了整个周末。",
          ],
          effects: [{ track: 7 }, { attr: "xueshi", add: 2 }, { stress: 8 }],
        },
        fail: {
          text: [
            "你发现想申请的课程并不补自己的短板，原来的名单也要重看。文书没有定稿，截止日期却仍在靠近。",
          ],
          effects: [{ track: -3 }, { attr: "yueli", add: 1 }, { stress: 9 }],
        },
      },
      {
        label: "缩减项目逐份写",
        ok: {
          text: [
            "你先撤下准备最少的两项申请，把精力留给确实了解的课程。选择范围变窄，余下的文书仍需要逐句核实。",
          ],
          effects: [{ track: 3 }, { stress: 4 }],
        },
      },
    ],
  },
  {
    id: "track_abroad_3",
    kind: "scene",
    pool: "track",
    title: "推荐信链接还有一天",
    scene: "phone",
    when: { all: [{ track: "abroad" }, { stat: "sem", gte: 6 }] },
    tags: ["track"],
    text: [
      "你检查申请状态，发现一封推荐信仍显示未提交。老师先前答应帮忙，最近却一直在外开会。截止还剩一天，你把课程记录和约好的材料重新找齐，想提醒得清楚一些，又担心自己在慌张里只发出一串催促。",
    ],
    choices: [
      {
        label: "整理链接礼貌提醒",
        check: { attr: "renyuan", dc: 60 },
        ok: {
          text: [
            "你把截止时间、提交链接和材料放在同一封邮件里。老师回复已经收到，你等到状态更新才发现晚饭忘了吃。",
          ],
          effects: [{ track: 8 }, { attr: "renyuan", add: 2 }, { stress: 8 }],
        },
        fail: {
          text: [
            "提醒发出后仍未收到回复，你继续按项目指引查询补交办法。现在不能假定材料齐全，也不能替老师做出承诺。",
          ],
          effects: [{ track: -4 }, { stress: 10 }],
        },
      },
      {
        label: "先完成可控的材料",
        ok: {
          text: [
            "你先核对成绩单和已经完成的提交项，把待确认状态记清。少了一轮催问，推荐信的时间风险仍然存在。",
          ],
          effects: [{ track: 2 }, { stress: 4 }],
        },
      },
    ],
  },
  {
    id: "track_startup_1",
    kind: "scene",
    pool: "track",
    title: "同学说好不等于会用",
    scene: "canteen",
    when: { all: [{ track: "startup" }, { stat: "sem", gte: 4 }] },
    tags: ["track"],
    text: [
      "你拿着校园服务点子问了一圈，大家都说挺好，问到愿不愿试用却纷纷说下次。合伙人的表格里已经写了预计用户数，你手上真正留下的只有几张聊天截图。晚饭前还有一点时间，你想再问清楚，这个问题现在到底怎么被解决。",
    ],
    choices: [
      {
        label: "追问实际使用场景",
        check: { attr: "renyuan", dc: 55 },
        ok: {
          text: [
            "你不再介绍功能，先听对方讲上一次遇到问题的经过。漂亮的设想被删掉一半，试用名单倒终于有了具体需求。",
          ],
          effects: [{ track: 6 }, { attr: "yueli", add: 2 }, { stress: 6 }],
        },
        fail: {
          text: [
            "你还是忍不住先推销点子，收回的回答又都是客气赞同。访谈记录不能当订单，原来的用户估算得先撤下。",
          ],
          effects: [{ track: -3 }, { attr: "yueli", add: 1 }, { stress: 8 }],
        },
      },
      {
        label: "缩小点子做手工试用",
        ok: {
          text: [
            "你先用手工方式服务两位愿意尝试的同学。规模暂时谈不上，每天的零碎反馈却得亲自记录和处理。",
          ],
          effects: [{ track: 3 }, { stress: 5 }],
        },
      },
    ],
  },
  {
    id: "track_startup_2",
    kind: "scene",
    pool: "track",
    title: "第一笔钱先付给谁",
    scene: "clubroom",
    when: { all: [{ track: "startup" }, { stat: "sem", gte: 5 }] },
    tags: ["track"],
    text: [
      "你和合伙人把试用版演示完，白板上留下服务器、物料和宣传三项开支。每一项看着都不贵，加起来就超过现有预算。群里的试用者刚问下次什么时候开放，你得决定花钱做一轮小测试，还是继续用人手勉强撑着。",
    ],
    choices: [
      {
        label: "付费做小规模测试",
        cost: 300,
        ok: {
          text: [
            "你把预算只放进最需要验证的一步，写好停止测试的条件。反馈比想象中零散，钱花出去后也不能靠热情补账。",
          ],
          effects: [{ track: 6 }, { attr: "yueli", add: 2 }, { stress: 6 }],
        },
      },
      {
        label: "保留手工版本运营",
        ok: {
          text: [
            "你暂缓付费扩张，继续手动处理试用需求。支出没有增加，合伙人的晚间空闲却得轮流填进这套流程里。",
          ],
          effects: [{ track: 3 }, { attr: "renyuan", add: -1 }, { stress: 7 }],
        },
      },
    ],
  },
  {
    id: "track_startup_3",
    kind: "scene",
    pool: "track",
    title: "估值从哪一个数字来",
    scene: "fair",
    when: { all: [{ track: "startup" }, { stat: "sem", gte: 6 }] },
    tags: ["track"],
    text: [
      "你在路演预演里讲完产品，评委先问估值依据，再问现有用户有多少愿意付费。幻灯片上的增长曲线画得很整齐，真正可核实的试用记录却没有那么长。你知道下一页不能靠换个更大的数字撑过去，需要把已经做到和还在设想的部分分开。",
    ],
    choices: [
      {
        label: "按真实记录重算",
        check: { attr: "yueli", dc: 62 },
        ok: {
          text: [
            "你收回缺少依据的估值，讲清成本、留存和下一步验证。路演没了夸张的数字，也让团队接下更具体的追问。",
          ],
          effects: [{ track: 8 }, { attr: "yueli", add: 2 }, { stress: 9 }],
        },
        fail: {
          text: [
            "你翻到试用记录才发现口径不一致，暂时无法回答追问。团队需要重新核账，下一场路演也必须重新准备。",
          ],
          effects: [{ track: -4 }, { attr: "yueli", add: 1 }, { stress: 10 }],
        },
      },
      {
        label: "撤下路演先补记录",
        sayNo: true,
        ok: {
          text: [
            "你说明现有材料不足，撤下这次展示报名。少了一次被看见的机会，也给团队留出按实际情况重新准备的空间。",
          ],
          effects: [{ track: -3 }, { stress: -6 }],
        },
      },
    ],
  },
];

export default events;
