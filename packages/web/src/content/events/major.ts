import type { EventDef } from "@/game/types";

const events: EventDef[] = [
  {
    id: "major_cs_1",
    kind: "scene",
    pool: "major",
    title: "只在演示时崩溃",
    scene: "lab",
    when: { major: "cs" },
    tags: ["study"],
    text: [
      "你的小组项目在宿舍跑了十遍，换到机房电脑就只剩一行红字。验收还有二十分钟，队友抱着笔记本问能不能直接录屏。你盯着日志，发现数据库连接串里还写着自己电脑的地址，投影幕布已经缓缓降下。",
    ],
    choices: [
      {
        label: "重配演示环境",
        check: { attr: "xueshi", dc: 55 },
        ok: {
          text: [
            "你改好配置，赶在点名之前跑通登录。老师没问界面配色，只追问了你刚修好的连接问题。",
          ],
          effects: [{ attr: "xueshi", add: 4 }, { stress: 6 }],
        },
        fail: {
          text: ["你修好连接，又遇到依赖版本冲突。验收暂缓，今晚的安排换成了整理部署说明。"],
          effects: [{ attr: "xueshi", add: 1 }, { stress: 9 }],
        },
      },
      {
        label: "改用录屏交差",
        ok: {
          text: ["你播放昨晚的录屏，功能总算讲完。现场操作分没拿到，倒是学会了提前准备演示备份。"],
          effects: [{ attr: "yueli", add: 2 }, { attr: "xueshi", add: -1 }, { stress: -3 }],
        },
      },
    ],
  },
  {
    id: "major_cs_2",
    kind: "scene",
    pool: "major",
    title: "四十八小时做一款游戏",
    scene: "lab",
    when: { major: "cs" },
    tags: ["study"],
    text: [
      "48 小时 game jam 公布题目：只能往前走。你负责程序，桌边摊着手绘小人和两袋面包。倒计时还剩一半，角色仍会穿过地板，队友却又想加天气系统。你得在做完一个小关卡和继续堆功能之间定下来。",
    ],
    choices: [
      {
        label: "砍掉功能做关卡",
        check: { attr: "linggan", dc: 60 },
        ok: {
          text: [
            "你把穿模改成了穿墙机制，终于做出能从头玩到尾的关卡。试玩队伍排起来，外套上还粘着面包屑。",
          ],
          effects: [{ attr: "linggan", add: 4 }, { stress: 10 }, { flag: "game_jam" }],
        },
        fail: {
          text: [
            "你把关卡串起来，最后一次打包却卡住了。展示只剩编辑器窗口，队友仍陪你把故障记进复盘。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { stress: 10 }],
        },
      },
      {
        label: "退出冲刺回宿舍",
        sayNo: true,
        ok: {
          text: [
            "你把现有代码交接清楚，退出最后一晚的冲刺。成品页没有你的展示位，至少明早还能清醒地上课。",
          ],
          effects: [{ stress: -6 }, { attr: "linggan", add: -1 }],
        },
      },
    ],
  },
  {
    id: "major_med_1",
    kind: "scene",
    pool: "major",
    title: "这一页又背过",
    scene: "library",
    when: { major: "med" },
    tags: ["study"],
    text: [
      "你在蓝色教材上贴了整排便签，翻到心脏那章，昨天背过的内容又变得十分陌生。走廊里全是压低声音背书的同学，连自动售货机前都站着一位。明天要抽查，你试着合上书，第一句就卡在嘴边。",
    ],
    choices: [
      {
        label: "合书口述一遍",
        check: { attr: "xueshi", dc: 57 },
        ok: {
          text: ["你录下口述，再逐句对着教材补漏。录音里停顿很多，第二遍终于不必一直翻回第一页。"],
          effects: [{ attr: "xueshi", add: 5 }, { stress: 7 }],
        },
        fail: {
          text: ["你把几个名词串错，重听录音时逐个圈出来。今晚没能背完，至少知道最该补哪几处。"],
          effects: [{ attr: "xueshi", add: 1 }, { stress: 8 }],
        },
      },
      {
        label: "停下背诵去吃饭",
        sayNo: true,
        ok: {
          text: [
            "你收起教材，去窗口赶上最后一份热饭。抽查范围仍有半章没碰，饭后的脑子倒不再一团雾。",
          ],
          effects: [{ attr: "tipo", add: 2 }, { stress: -5 }, { attr: "xueshi", add: -1 }],
        },
      },
    ],
  },
  {
    id: "major_med_2",
    kind: "scene",
    pool: "major",
    title: "模型不接受含糊",
    scene: "lab",
    when: { major: "med" },
    tags: ["study"],
    text: [
      "你站在临床技能室的练习模型前，手套刚戴好，计时器就亮了。考核表把每一步都列成小格，连操作前的说明也不能省。上一位同学提醒你别只顾手上的动作，你看了眼镜子，发现自己连自我介绍都忘了。",
    ],
    choices: [
      {
        label: "按流程完整练习",
        check: { attr: "xueshi", dc: 58 },
        ok: {
          text: [
            "你从说明到收尾完整走了一遍，老师在核对栏连续打勾。手心都是汗，顺序总算记进了动作里。",
          ],
          effects: [{ attr: "xueshi", add: 3 }, { attr: "yueli", add: 2 }, { stress: 7 }],
        },
        fail: {
          text: [
            "你在两个步骤间停住，老师按下计时器带你重来。练习册多了几条批注，回宿舍也比预计晚了。",
          ],
          effects: [{ attr: "yueli", add: 2 }, { stress: 8 }],
        },
      },
      {
        label: "先做同伴观察员",
        ok: {
          text: [
            "你替同学逐项核对流程，发现旁观时更容易看见遗漏。轮到自己操作的时间少了，只好另约练习。",
          ],
          effects: [{ attr: "renyuan", add: 2 }, { attr: "xueshi", add: 1 }, { stress: 3 }],
        },
      },
    ],
  },
  {
    id: "major_chinese_1",
    kind: "scene",
    pool: "major",
    title: "一个字查到闭馆",
    scene: "library",
    when: { major: "chinese" },
    tags: ["study"],
    text: [
      "你借来的两种诗集校注，在同一句上偏偏用了不同的字。课程论文原本只差收尾，现在书桌摊满工具书，借书条上还印着下周到期。旁边同学问你，一个字真要占掉整晚吗？闭馆广播恰好响起第一遍。",
    ],
    choices: [
      {
        label: "追查版本出处",
        check: { attr: "xueshi", dc: 54 },
        ok: {
          text: [
            "你在书目索引里找到版本线索，给论文补上了扎实的注释。篇幅只多两百字，晚饭却彻底凉了。",
          ],
          effects: [{ attr: "xueshi", add: 3 }, { attr: "linggan", add: 2 }, { stress: 6 }],
        },
        fail: {
          text: [
            "你翻遍能借到的书，仍找不到足够依据。论文暂时保留疑问，原定今晚写完的结尾又往后挪了。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { stress: 7 }],
        },
      },
      {
        label: "注明异文先收尾",
        ok: {
          text: [
            "你把两种写法并列注明，不再替证据下结论。论文按时收尾，最想追的那个问题只留在笔记边上。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { attr: "linggan", add: -1 }, { stress: -3 }],
        },
      },
    ],
  },
  {
    id: "major_chinese_2",
    kind: "scene",
    pool: "major",
    title: "稿费按采用算",
    scene: "classroom",
    when: { major: "chinese" },
    tags: ["study"],
    text: [
      "你收到校刊约稿，主题是鹿鸣大学的一扇窗。编辑圈出你写的三处形容词，留言说想看看窗外到底有什么。稿酬不多，截稿倒很近。你推开教室窗，楼下的修车摊正在收工具，刚好够写，却得重新开头。",
    ],
    choices: [
      {
        label: "重写窗下见闻",
        check: { attr: "linggan", dc: 56 },
        ok: {
          text: [
            "你删掉开场的抒情，写下修车摊最后一只轮胎。编辑确认采用，稿费到账时你已经改了第三遍。",
          ],
          effects: [{ attr: "linggan", add: 3 }, { money: 200 }, { stress: 6 }],
        },
        fail: {
          text: ["你把细节写得很满，篇幅却越改越散。编辑建议下期再投，桌上的课程阅读也还没动。"],
          effects: [{ attr: "linggan", add: 1 }, { stress: 7 }],
        },
      },
      {
        label: "谢绝这次约稿",
        sayNo: true,
        ok: {
          text: [
            "你告诉编辑这次赶不上，把打印好的样稿收回文件夹。没有稿费，印稿的钱也收不回，但今晚能专心读文献。",
          ],
          effects: [{ stress: -5 }, { money: -30 }],
        },
      },
    ],
  },
  {
    id: "major_finance_1",
    kind: "scene",
    pool: "major",
    title: "模型里的手续费",
    scene: "lab",
    when: { major: "finance" },
    tags: ["study"],
    text: [
      "你在课程模拟盘里做出的收益曲线一路向上，汇报前才发现表格没算手续费。隔壁组把图做成金色，组员催你先换个好看的模板。你按真实交易次数补进一列，曲线立刻弯了，离上台还有半小时。",
    ],
    choices: [
      {
        label: "重算交易成本",
        check: { attr: "xueshi", dc: 56 },
        ok: {
          text: [
            "你把收益缩水的原因摊开讲清楚，老师追问时也有数据可答。漂亮的曲线没了，报告倒终于站得住。",
          ],
          effects: [{ attr: "xueshi", add: 3 }, { attr: "yueli", add: 2 }, { stress: 6 }],
        },
        fail: {
          text: [
            "你临时重算时漏改了一处引用，汇报页前后对不上。老师让你补交底表，这周又多一份作业。",
          ],
          effects: [{ attr: "xueshi", add: 1 }, { stress: 8 }],
        },
      },
      {
        label: "缩小展示范围",
        ok: {
          text: [
            "你只讲已经核实的样本，并注明成本尚未算完。报告没有预想中亮眼，好在没把未核对的数字讲成结论。",
          ],
          effects: [{ attr: "yueli", add: 2 }, { attr: "xueshi", add: -1 }, { stress: -2 }],
        },
      },
    ],
  },
  {
    id: "major_finance_2",
    kind: "scene",
    pool: "major",
    title: "报名费不会复利",
    scene: "library",
    when: { major: "finance" },
    tags: ["study"],
    text: [
      "你刷到证书考试的报名提醒，倒计时旁边正好弹出一条培训广告。学长发来的二手教材有八成新，书里夹着两张没用完的计划表。你核对完考试科目，又看了眼课表，周末那格已经写着小组报告。",
    ],
    choices: [
      {
        label: "买旧教材备考",
        cost: 180,
        ok: {
          text: [
            "你买下旧教材，把报名条件和复习章节逐条核清。计划只排到周末，省得第三张空白计划表也归你。",
          ],
          effects: [{ attr: "xueshi", add: 4 }, { stress: 6 }],
        },
      },
      {
        label: "推迟报名做报告",
        sayNo: true,
        ok: {
          text: [
            "你关掉报名页，先把课程报告的数据补齐。下一次考试还得等，但眼前总算不用同时赶两份进度。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { attr: "yueli", add: -1 }, { stress: -3 }],
        },
      },
    ],
  },
  {
    id: "major_civil_1",
    kind: "scene",
    pool: "major",
    title: "安全帽压住发型",
    scene: "gate",
    when: { major: "civil" },
    tags: ["study"],
    text: [
      "你跟着带队老师到工地见习，安全帽调到最小还是往眉毛上滑。现场工程师摊开一张沾了灰的图纸，让你找楼梯间的位置。教室里熟悉的线条突然都立在眼前，鞋底也多了一层泥，集合返校还剩一小时。",
    ],
    choices: [
      {
        label: "对照图纸逐处记",
        check: { attr: "xueshi", dc: 55 },
        ok: {
          text: [
            "你沿指定路线对上图纸和现场，把几处看不懂的标记问清。返校时笔记本沾了灰，页码却写得很满。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { attr: "yueli", add: 3 }, { stress: 5 }],
        },
        fail: {
          text: ["你把轴线认反，工程师用笔重新划给你看。见习记录得重画，回程车上也没能补成觉。"],
          effects: [{ attr: "yueli", add: 2 }, { stress: 7 }],
        },
      },
      {
        label: "按要求记录基础项",
        ok: {
          text: [
            "你守着带队路线完成基础记录，没有挤进临时讲解。作业能交，图纸上那片复杂节点仍只认识轮廓。",
          ],
          effects: [{ attr: "tipo", add: 2 }, { attr: "xueshi", add: -1 }, { stress: 2 }],
        },
      },
    ],
  },
  {
    id: "major_civil_2",
    kind: "scene",
    pool: "major",
    title: "打印店的最后一卷纸",
    scene: "lab",
    when: { major: "civil" },
    tags: ["study"],
    text: [
      "你把结构图发到打印店，店员回消息说尺寸不对。电脑上的标注挤成一团，明早收图时老师还要看线宽。群里有人已经开始晒成品，你的文件名却刚加到最终版第四次，打印店说今晚只剩一卷大幅纸。",
    ],
    choices: [
      {
        label: "重校标注再出图",
        cost: 80,
        check: { attr: "xueshi", dc: 58 },
        ok: {
          text: [
            "你重新设置比例和线宽，展开图纸时标注终于不再打架。出图费花得心疼，至少不用明早排队重印。",
          ],
          effects: [{ attr: "xueshi", add: 4 }, { stress: 7 }],
        },
        fail: {
          text: [
            "你修完尺寸才发现漏了一组标高，打印纸已经走完。只能在纸上补注，再等老师决定要不要重交。",
          ],
          effects: [{ attr: "xueshi", add: 1 }, { stress: 9 }],
        },
      },
      {
        label: "保留电子稿说明",
        ok: {
          text: [
            "你先提交电子稿，附上待修改清单。打印费暂时省了，延期扣分和后续补图仍得自己承担。",
          ],
          effects: [{ attr: "yueli", add: 1 }, { attr: "xueshi", add: -1 }, { stress: 3 }],
        },
      },
    ],
  },
  {
    id: "major_design_1",
    kind: "scene",
    pool: "major",
    title: "把灰调得活泼一点",
    scene: "lab",
    when: { major: "design" },
    tags: ["study"],
    text: [
      "你给校内展览做海报，收到的修改意见是把灰调得活泼一点。对方发来五张风格完全不同的参考图，标题却又添了两行。你盯着挤满文字的画板，鼠标旁边摆着刚买的色卡，今晚原本准备做自己的作品集。",
    ],
    choices: [
      {
        label: "整理需求重排版",
        check: { attr: "linggan", dc: 57 },
        ok: {
          text: [
            "你先确认信息优先级，再用两版样稿谈清方向。海报终于通过，自己的作品集却只来得及改一页。",
          ],
          effects: [{ attr: "linggan", add: 3 }, { attr: "renyuan", add: 2 }, { stress: 7 }],
        },
        fail: {
          text: [
            "你重排两版，对方又从旧稿里挑回一半元素。文件夹越来越满，今晚的作品集只能继续等。",
          ],
          effects: [{ attr: "yueli", add: 2 }, { stress: 9 }],
        },
      },
      {
        label: "拒绝追加修改",
        sayNo: true,
        ok: {
          text: [
            "你按约定交付现有版本，说明新增内容得另约时间。对方语气冷下来，今晚的个人作品总算能继续。",
          ],
          effects: [{ attr: "linggan", add: 2 }, { attr: "renyuan", add: -1 }, { stress: -3 }],
        },
      },
    ],
  },
  {
    id: "major_design_2",
    kind: "scene",
    pool: "major",
    title: "四十八小时画出入口",
    scene: "lab",
    when: { major: "design" },
    tags: ["study"],
    text: [
      "48 小时 game jam 开场，你分到美术和界面。程序已经搭好测试场景，玩家却总把退出按钮当开始。你画了一整页漂亮图标，缩到手机大小全糊在一起。离提交只剩一晚，你得决定重画入口，还是把现有素材先塞进去。",
    ],
    choices: [
      {
        label: "重画交互与引导",
        check: { attr: "linggan", dc: 60 },
        ok: {
          text: [
            "你删去花纹，用动作和颜色重新做引导。试玩者不再追问从哪开始，四十八小时的成果终于能被顺畅玩完。",
          ],
          effects: [{ attr: "linggan", add: 4 }, { stress: 10 }, { flag: "game_jam" }],
        },
        fail: {
          text: [
            "你重画的入口很好看，却没赶上程序合并。展示时只能分别打开素材和旧版本，复盘又记满一页。",
          ],
          effects: [{ attr: "linggan", add: 2 }, { stress: 10 }],
        },
      },
      {
        label: "交付简版保住睡眠",
        ok: {
          text: [
            "你交付能用的简版图标，写清尺寸后回去休息。作品少了一层打磨，醒来时倒不用扶着墙找水喝。",
          ],
          effects: [{ attr: "tipo", add: 2 }, { attr: "linggan", add: -1 }, { stress: -4 }],
        },
      },
    ],
  },
  {
    id: "major_law_1",
    kind: "scene",
    pool: "major",
    title: "证据没有按剧本来",
    scene: "classroom",
    when: { major: "law" },
    tags: ["study"],
    text: [
      "你在模拟法庭负责质证，精心标亮的发言稿刚翻开，对面就递来一份补充材料。老师提醒别只念条文，要说清证据与主张的关系。旁听席的同学都抬起头，你发现自己背得最熟的那段，恰好用不上。",
    ],
    choices: [
      {
        label: "逐项追问证据",
        check: { attr: "renyuan", dc: 57 },
        ok: {
          text: [
            "你从材料的时间顺序问起，终于找出一处无法对应的细节。稿子几乎没用上，握笔的手却一直绷着。",
          ],
          effects: [{ attr: "renyuan", add: 3 }, { attr: "xueshi", add: 2 }, { stress: 7 }],
        },
        fail: {
          text: [
            "你追问到一半绕回原主张，老师暂停演练帮你区分层次。发言稿得重写，今晚多了一次小组复盘。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { stress: 8 }],
        },
      },
      {
        label: "申请短暂停顿",
        ok: {
          text: [
            "你申请暂停，和组员重新核对材料。少了临场表现的分数，至少没有把不确定的判断越讲越满。",
          ],
          effects: [{ attr: "yueli", add: 2 }, { attr: "renyuan", add: -1 }, { stress: -2 }],
        },
      },
    ],
  },
  {
    id: "major_law_2",
    kind: "scene",
    pool: "major",
    title: "法条背到问用途",
    scene: "library",
    when: { major: "law" },
    tags: ["study"],
    text: [
      "你把法条背到能接出下一句，刷题时却连续选错。解析里只有一句结合案情，案情偏偏长得像绕口令。桌边的错题纸越叠越高，复习搭子提议逐项拆开请求与事实，而你原定今晚还要背完下一章。",
    ],
    choices: [
      {
        label: "拆解案例重做题",
        check: { attr: "xueshi", dc: 58 },
        ok: {
          text: [
            "你把事实和条件逐条连起来，终于说明白为什么不能选最眼熟的答案。新章节没动，旧错题少了一页。",
          ],
          effects: [{ attr: "xueshi", add: 5 }, { stress: 6 }],
        },
        fail: {
          text: [
            "你刚分清一组条件，又在例外情形上打结。错题纸上添了问号，明天还得带着具体问题去请教。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { stress: 8 }],
        },
      },
      {
        label: "照原计划背新章",
        ok: {
          text: [
            "你暂时收起错题，把下一章背到计划页的末尾。进度表可以打勾，遇到相似案例还是得重新停下来。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { stress: 4 }],
        },
      },
    ],
  },
  {
    id: "major_math_1",
    kind: "scene",
    pool: "major",
    title: "显然不太显然",
    scene: "classroom",
    when: { major: "math" },
    tags: ["study"],
    text: [
      "你盯着讲义上一句显然可得，已经看了二十分钟。黑板擦完又写，老师说这一步留给大家补全，同桌的笔停在同一行。讨论班马上结束，你可以举手把这个缺口摊开，也可以带着一整页问号回宿舍。",
    ],
    choices: [
      {
        label: "举手补全证明",
        check: { attr: "xueshi", dc: 60 },
        ok: {
          text: [
            "你从定义试着补出中间两步，老师让你写到黑板上。粉笔折了一截，那句显然总算有了来路。",
          ],
          effects: [{ attr: "xueshi", add: 5 }, { stress: 7 }],
        },
        fail: {
          text: [
            "你刚写出第一步就卡住，老师换了个反例解释。没能独立证明，倒把自己混淆的条件找了出来。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { stress: 8 }],
        },
      },
      {
        label: "先从具体例子算",
        ok: {
          text: [
            "你拿最简单的例子算到下课，大致摸到了结论的样子。证明仍空着，今晚不能只看答案就睡。",
          ],
          effects: [{ attr: "linggan", add: 2 }, { stress: 3 }],
        },
      },
    ],
  },
  {
    id: "major_math_2",
    kind: "scene",
    pool: "major",
    title: "反例只差一个条件",
    scene: "library",
    when: { major: "math" },
    tags: ["study"],
    text: [
      "你和同学约好各带一道题来讨论，翻开本子才发现双方选了同一道。答案看起来只有半页，你们推了整晚却总缺一个条件。桌上的草稿已经混在一起，闭馆还有四十分钟，谁先找到反例，谁就得负责讲清楚。",
    ],
    choices: [
      {
        label: "构造极端反例",
        check: { attr: "linggan", dc: 58 },
        ok: {
          text: [
            "你把条件推到边界，找到一个足以拆穿原思路的例子。讨论终于往前走，晚上的散步计划也正式取消。",
          ],
          effects: [{ attr: "linggan", add: 3 }, { attr: "xueshi", add: 2 }, { stress: 6 }],
        },
        fail: {
          text: [
            "你构造的例子又悄悄用了待证结论。两个人重新划掉半页草稿，约定明天去问讨论班助教。",
          ],
          effects: [{ attr: "renyuan", add: 1 }, { attr: "xueshi", add: 1 }, { stress: 7 }],
        },
      },
      {
        label: "收起草稿明天问",
        ok: {
          text: [
            "你把卡住的位置圈好，先收起混成一摞的草稿。今晚没有解出题，至少明天能准确说出哪里不懂。",
          ],
          effects: [{ stress: -4 }, { attr: "xueshi", add: -1 }],
        },
      },
    ],
  },
  {
    id: "major_journalism_1",
    kind: "scene",
    pool: "major",
    title: "录音里的电动车声",
    scene: "gate",
    when: { major: "journalism" },
    tags: ["study"],
    text: [
      "你在校门口做街头采访，问到关键处，一辆电动车的提示音盖过整句话。受访者赶着去接班，已经把头盔拿起来。录音里只剩注意安全四个字格外清楚，而课程作业要求保留可核实的原话，你还没攒够素材。",
    ],
    choices: [
      {
        label: "征求同意再核对",
        check: { attr: "renyuan", dc: 55 },
        ok: {
          text: [
            "你用一句话确认原意，再约好允许核对的方式。素材终于能用，返程时食堂最便宜的套餐已经卖完。",
          ],
          effects: [
            { attr: "renyuan", add: 3 },
            { attr: "yueli", add: 2 },
            { money: -25 },
            { stress: 4 },
          ],
        },
        fail: {
          text: [
            "受访者确实赶时间，只来得及摆手告别。你没有拿模糊录音凑原话，作业还缺一段得重新找人。",
          ],
          effects: [{ attr: "yueli", add: 2 }, { stress: 7 }],
        },
      },
      {
        label: "舍弃这段换角度",
        ok: {
          text: [
            "你把这段标为不可引用，改写已经核实的观察。成稿少了一句鲜活表达，也省去猜测原话的心虚。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { attr: "linggan", add: -1 }, { stress: -2 }],
        },
      },
    ],
  },
  {
    id: "major_journalism_2",
    kind: "scene",
    pool: "major",
    title: "字幕还差三百句",
    scene: "lab",
    when: { major: "journalism" },
    tags: ["study"],
    text: [
      "你剪的校园短片已经过了粗剪，自动字幕却把鹿鸣大学认成了六名大虾。组员在群里夸节奏不错，没人接字幕校对的话。机房即将清场，导出还要留时间，桌上那杯冰饮已经只剩一圈水印。",
    ],
    choices: [
      {
        label: "逐句校对再导出",
        check: { attr: "xueshi", dc: 54 },
        ok: {
          text: [
            "你按录音改完错字，导出时顺手列好交付清单。字幕终于不再跑偏，回宿舍的路却只剩路灯陪着。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { attr: "linggan", add: 2 }, { stress: 8 }],
        },
        fail: {
          text: [
            "你改好字幕才发现有一处时间轴错位，最后导出没赶上清场。明早得重新借机房，早餐时间先让出来。",
          ],
          effects: [{ attr: "yueli", add: 2 }, { stress: 9 }],
        },
      },
      {
        label: "删减片段保交付",
        ok: {
          text: [
            "你删掉尚未核对的长采访，只留下确认过的片段。短片按时交上，最喜欢的转场也跟着剪掉了。",
          ],
          effects: [{ attr: "yueli", add: 2 }, { attr: "linggan", add: -1 }, { stress: -2 }],
        },
      },
    ],
  },
  {
    id: "major_bio_1",
    kind: "scene",
    pool: "major",
    title: "空白组先有了颜色",
    scene: "lab",
    when: { major: "bio" },
    tags: ["study"],
    text: [
      "你守着一排标好编号的试管，原本应该澄清的空白组先有了颜色。实验记录本还停在预期结果那一栏，师姐提醒先别急着解释数据。预约的仪器时段快到了，你得决定重查操作记录，还是承认这轮样本暂时不能用。",
    ],
    choices: [
      {
        label: "逐步排查污染源",
        check: { attr: "xueshi", dc: 58 },
        ok: {
          text: [
            "你对着编号查出一支错放的移液器，重新安排对照。实验得重做，但这回记录能说明问题从哪里来。",
          ],
          effects: [{ attr: "xueshi", add: 4 }, { attr: "yueli", add: 1 }, { stress: 7 }],
        },
        fail: {
          text: [
            "你查完操作记录仍找不到明确来源，只能把异常如实记下。仪器预约作废，下次实验还得从准备开始。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { stress: 9 }],
        },
      },
      {
        label: "停止这轮重约仪器",
        ok: {
          text: [
            "你标记样本不可用，清理台面后重新预约。今天没有拿到数据，至少不会把异常当成想要的结果。",
          ],
          effects: [{ stress: -3 }, { money: -60 }, { attr: "yueli", add: 1 }],
        },
      },
    ],
  },
  {
    id: "major_bio_2",
    kind: "scene",
    pool: "major",
    title: "表格比培养皿还多",
    scene: "lab",
    when: { major: "bio" },
    tags: ["study"],
    text: [
      "你把实验数据复制到第五张表，终于发现两份文件的列名不一样。实验室电脑上有一本编程入门，扉页写着先别手动点三百次。明天要交基础统计，你没学过脚本，但也不想再对着屏幕把同一列拖一整晚。",
    ],
    choices: [
      {
        label: "写脚本清洗数据",
        check: { attr: "xueshi", dc: 57 },
        ok: {
          text: [
            "你先拿小样本核对，再让脚本跑完整张表。省下的时间都花在查错上，至少下一批数据不必重新拖拽。",
          ],
          effects: [{ attr: "xueshi", add: 3 }, { attr: "linggan", add: 2 }, { stress: 7 }],
        },
        fail: {
          text: [
            "你把缺失值当成了零，结果明显不对。核对样本后只能重来，脚本和手工表都还没能交付。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { stress: 9 }],
        },
      },
      {
        label: "手动核对先交表",
        ok: {
          text: [
            "你一行行对完最急的那部分，记录好尚未整理的文件。基础统计赶上截止，新的技能只能改天再学。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { stress: 5 }],
        },
      },
    ],
  },
  {
    id: "major_edu_1",
    kind: "scene",
    pool: "major",
    title: "试讲只剩三分钟",
    scene: "classroom",
    when: { major: "edu" },
    tags: ["study"],
    text: [
      "你对着空教室练了四遍试讲，上台才发现板书写得太小。扮学生的同学举手问为什么，计时牌却只剩三分钟。课件后面还有五页，教案上的小组活动尚未开始，你得决定赶完流程，还是把这个问题讲透。",
    ],
    choices: [
      {
        label: "缩减内容讲清问题",
        check: { attr: "renyuan", dc: 56 },
        ok: {
          text: [
            "你用桌上的纸杯换了个例子，后排终于有人点头。教案没能走完，老师倒记下了你调整解释的那一刻。",
          ],
          effects: [{ attr: "renyuan", add: 3 }, { attr: "xueshi", add: 2 }, { stress: 6 }],
        },
        fail: {
          text: [
            "你换了例子仍没讲清，计时牌已经翻到零。老师让你把问题带回教案，下一次从这一处重新设计。",
          ],
          effects: [{ attr: "yueli", add: 2 }, { stress: 8 }],
        },
      },
      {
        label: "记下提问继续讲",
        ok: {
          text: [
            "你记下疑问，按原计划完成剩余环节。流程齐了，但反馈表上多了一句需要给理解留出时间。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { stress: 4 }],
        },
      },
    ],
  },
  {
    id: "major_edu_2",
    kind: "scene",
    pool: "major",
    title: "家教前先问会什么",
    scene: "library",
    when: { major: "edu" },
    tags: ["study"],
    text: [
      "你接到一次周末家教，对方发来厚厚一叠错题，要求两小时全部讲完。试做第一页时，孩子连题目的条件都没读清。你备好的讲义讲得很快，未必真能听懂，家长已经问下次要不要再加一套练习。",
    ],
    choices: [
      {
        label: "沟通后重排辅导",
        check: { attr: "renyuan", dc: 57 },
        ok: {
          text: [
            "你用几道基础题说明当前卡点，商量好少做一点但逐题复述。课时费拿到手，备课却比讲课更费工夫。",
          ],
          effects: [
            { attr: "renyuan", add: 2 },
            { attr: "yueli", add: 2 },
            { money: 250 },
            { stress: 6 },
          ],
        },
        fail: {
          text: [
            "你解释了调整理由，对方仍坚持赶完错题。双方没谈拢后续安排，这次备好的讲义只能收回包里。",
          ],
          effects: [{ attr: "yueli", add: 2 }, { stress: 7 }],
        },
      },
      {
        label: "谢绝追加课时",
        sayNo: true,
        ok: {
          text: [
            "你完成约定的试讲，说明暂时不接追加课。周末空下来，来回车费和已经花掉的备课时间也收不回了。",
          ],
          effects: [{ stress: -4 }, { money: -40 }],
        },
      },
    ],
  },
  {
    id: "major_philosophy_1",
    kind: "scene",
    pool: "major",
    title: "这句话到底在指什么",
    scene: "library",
    when: { major: "philosophy" },
    tags: ["study"],
    text: [
      "你读到原著的一长句，主语刚找见，后面又跟了三层限定。读书会让每人带一处疑问，你的书签几乎夹满整本。群里已经有人发出两页摘录，你看着自己那句完全不懂，犹豫要不要就拿它开场。",
    ],
    choices: [
      {
        label: "逐句拆开概念",
        check: { attr: "xueshi", dc: 57 },
        ok: {
          text: [
            "你把概念的指向分别写出来，终于能问出一个具体问题。整晚只读了两页，笔记却不再全是照抄。",
          ],
          effects: [{ attr: "xueshi", add: 3 }, { attr: "linggan", add: 2 }, { stress: 6 }],
        },
        fail: {
          text: [
            "你拆到最后发现前一个概念也没读懂。问题比开始更多，只好带着标记去读书会请大家一起厘清。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { stress: 7 }],
        },
      },
      {
        label: "先读导论再回头",
        ok: {
          text: [
            "你换一本到期更近的导论，先补上整段论证的来路。原著进度暂时停住，今晚倒终于读完了一个完整章节。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { attr: "linggan", add: -1 }, { stress: -3 }],
        },
      },
    ],
  },
  {
    id: "major_philosophy_2",
    kind: "scene",
    pool: "major",
    title: "食堂里也有反例",
    scene: "canteen",
    when: { major: "philosophy" },
    tags: ["study"],
    text: [
      "你在食堂和同学聊课程论文，刚说出自由选择，窗口就只剩一种盖饭。桌上有人拿这个当反例，接着追问选择与条件到底怎么区分。你的饭已经快凉了，论文提纲却被问得很热闹，下一场课马上就要开始。",
    ],
    choices: [
      {
        label: "澄清论证边界",
        check: { attr: "linggan", dc: 56 },
        ok: {
          text: [
            "你承认例子里被忽略的限制，把论文主张缩到能说明白的范围。提纲得重写，饭也只好边走边吃。",
          ],
          effects: [{ attr: "linggan", add: 3 }, { attr: "renyuan", add: 2 }, { stress: 5 }],
        },
        fail: {
          text: [
            "你越解释越添新概念，盖饭吃完也没厘清。大家把问题写在餐巾纸上，论文提纲暂时不能照旧交。",
          ],
          effects: [{ attr: "renyuan", add: 2 }, { stress: 7 }],
        },
      },
      {
        label: "暂停讨论先吃饭",
        sayNo: true,
        ok: {
          text: [
            "你把问题记到手机里，先把已经凉下来的饭吃完。讨论散了，那个没答好的追问仍得留到写论文时处理。",
          ],
          effects: [{ attr: "tipo", add: 2 }, { attr: "linggan", add: -1 }, { stress: -4 }],
        },
      },
    ],
  },
];

export default events;
