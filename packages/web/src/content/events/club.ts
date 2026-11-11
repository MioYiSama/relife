import { BALANCE } from "@/game/balance";
import type { EventDef } from "@/game/types";

const basketballMarathon: EventDef = {
  id: "club_basketball_2",
  kind: "scene",
  pool: "club",
  arc: "basketball",
  beat: 2,
  title: "终点还在前面",
  scene: "playground",
  tags: ["club", "sport"],
  text: [
    "校园马拉松的号码布别在胸前，安全别针扎破了一个小洞。你平时熟悉的球场正在路线旁边，今天却不能抄近路。广播提醒不舒服就停下，终点的志愿者把最后一箱饮用水搬到桌上，你开始估量自己的呼吸。",
  ],
  choices: [
    {
      label: "按节奏跑完全程",
      check: { attr: "tipo", dc: 60 },
      ok: {
        text: ["你放慢了前半程的速度，最后还是越过终点。号码布沾着汗，奖牌贴在胸口有点凉。"],
        effects: [{ flag: "marathon" }, { attr: "tipo", add: 4 }, { stress: 8 }],
      },
      fail: {
        text: ["你在补给点停下来，向志愿者说明身体不适。没有完赛，但也没有拿身体硬换那块奖牌。"],
        effects: [{ attr: "tipo", add: 1 }, { stress: 6 }],
      },
    },
    {
      label: "退出比赛去补给",
      sayNo: true,
      ok: {
        text: ["你交回计时芯片，留下来递水。看着跑者一个个经过，你仍然惦记那条没跑完的路线。"],
        effects: [{ attr: "renyuan", add: 2 }, { attr: "tipo", add: -1 }, { stress: -4 }],
      },
    },
  ],
};

const basketballEnlist: EventDef = {
  id: "club_basketball_3",
  kind: "scene",
  pool: "club",
  arc: "basketball",
  beat: 3,
  title: "报名表的背面",
  scene: "classroom",
  tags: ["club", "sport"],
  text: [
    "征兵宣讲结束，你留下来问完体检、学业衔接和日常训练。讲台边已经没剩几个人，负责人把流程单翻到背面，提醒你逐项看清要求。你捏着报名表，没有把训练场上的热血当作答案，这件事会改动接下来几年的安排。",
  ],
  choices: [
    {
      label: "递交报名表",
      when: { attr: "tipo", gte: 65 },
      ok: {
        text: [
          "你确认过流程，也给家里打了电话，才把报名表交出去。后面还有体检和选拔，你愿意认真准备。",
        ],
        effects: [{ flag: "enlist" }, { attr: "yueli", add: 4 }, { stress: 10 }],
      },
    },
    {
      label: "保留原来的安排",
      sayNo: true,
      cost: 30,
      ok: {
        text: ["你把流程单收好，没有报名。回程请同行的队友喝水，承认自己更想先完成眼前的学业。"],
        effects: [{ attr: "yueli", add: 2 }, { stress: -4 }],
      },
    },
  ],
};

const events: EventDef[] = [
  {
    id: "club_band_1",
    kind: "scene",
    pool: "club",
    arc: "band",
    beat: 1,
    title: "各唱各的第一遍",
    scene: "clubroom",
    tags: ["club", "fun"],
    text: [
      "你推开排练室的门，鼓手正在用外卖筷子找节拍，音箱里还留着上一支乐队的电流声。第一遍合奏刚过前奏，几个人就分别进入了不同的小节。墙上的时钟显示离门禁还剩一小时，大家等着你决定这晚怎么练。",
    ],
    choices: [
      {
        label: "带着大家重来",
        check: { attr: "linggan", dc: 45 },
        ok: {
          text: [
            "你把速度降下来，从四个拍子开始数。第三遍终于一起收尾，排练室外的保洁阿姨也听见了。",
          ],
          effects: [{ attr: "linggan", add: 4 }, { attr: "renyuan", add: 2 }, { stress: 6 }],
        },
        fail: {
          text: ["你数得很坚定，手却抢了半拍。大家倒回去重练，今晚的进度比白板上写的少了一大截。"],
          effects: [{ attr: "linggan", add: 2 }, { stress: 8 }],
        },
      },
      {
        label: "出钱换根连接线",
        cost: 80,
        ok: {
          text: ["电流声总算消失了。你蹲在音箱旁听完一整首，自己的段落只能留到下次再练。"],
          effects: [
            { attr: "yueli", add: 2 },
            { attr: "renyuan", add: 2 },
            { stress: 2 },
            {
              when: { stat: "sem", lte: BALANCE.callbacks.setupLastSem.band_cable },
              then: [{ flag: "mark_band_cable" }],
            },
          ],
        },
      },
    ],
  },
  {
    id: "club_band_2",
    kind: "scene",
    pool: "club",
    arc: "band",
    beat: 2,
    title: "轮到你们上台",
    scene: "clubroom",
    tags: ["club", "fun"],
    text: [
      "校园歌手大赛的后台挤满衣架，你的袖口勾住一件亮片外套，差点把整排演出服带走。报幕已经念到上一组，队友递来最后一瓶常温水。台下坐着认识你的人，你突然很想再确认一次开头究竟由谁数拍。",
    ],
    choices: [
      {
        label: "走到灯光下面",
        check: { attr: "linggan", dc: 60 },
        ok: {
          text: ["你迎着灯光数出第一拍，声音比排练时更稳。散场后，熟人追着问下一场还能不能来听。"],
          effects: [
            { flag: "on_stage" },
            { attr: "linggan", add: 4 },
            { attr: "renyuan", add: 2 },
            { stress: 8 },
          ],
        },
        fail: {
          text: [
            "你在第二段漏了一个音，队友顺着接住。演出还是完整结束，你带着发烫的耳朵鞠躬下台。",
          ],
          effects: [{ flag: "on_stage" }, { attr: "linggan", add: 2 }, { stress: 10 }],
        },
      },
      {
        label: "退到幕后调音",
        sayNo: true,
        cost: 50,
        ok: {
          text: [
            "你买来备用电池，守住了整场的音量。谢幕的照片里没有你，队友却特意在群里补上名字。",
          ],
          effects: [{ attr: "yueli", add: 3 }, { attr: "renyuan", add: 2 }, { stress: 3 }],
        },
      },
    ],
  },
  {
    id: "club_band_3",
    kind: "scene",
    pool: "club",
    arc: "band",
    beat: 3,
    title: "留一首自己的歌",
    scene: "clubroom",
    tags: ["club", "work"],
    text: [
      "厂牌的演出负责人坐在最后一排，等你们试音。队友把原创曲的谱子摊在地上，改过的地方盖着好几层笔迹。你收到一份合作意向，里面写着排练和演出的安排；签名之前，今晚还有一首歌需要完整交给台下。",
    ],
    choices: [
      {
        label: "演完原创再谈",
        check: { attr: "linggan", dc: 75 },
        ok: {
          text: [
            "你唱完了反复修改的那一段。散场后，大家逐条确认合作约定，再共同在正式文件上签名。",
          ],
          effects: [{ flag: "band_signed" }, { attr: "linggan", add: 6 }, { stress: 12 }],
        },
        fail: {
          text: [
            "演出结束，负责人认为作品还需要打磨。你把意见记进谱子，没有答应那份并不合适的合作。",
          ],
          effects: [{ attr: "linggan", add: 3 }, { stress: 10 }],
        },
      },
      {
        label: "先保留校园乐队",
        sayNo: true,
        cost: 200,
        ok: {
          text: ["你谢过邀请，和队友分摊了这次场地费。没有签约日期，下一次排练却仍然写进了日历。"],
          effects: [{ attr: "yueli", add: 3 }, { stress: -6 }],
        },
      },
    ],
  },
  {
    id: "club_esports_1",
    kind: "scene",
    pool: "club",
    arc: "esports",
    beat: 1,
    title: "选拔先测麦克风",
    scene: "clubroom",
    tags: ["club", "game"],
    text: [
      "校队选拔给每个人贴了编号，平时熟悉的游戏昵称突然都换成个位数。你戴上耳机，听见麦克风把自己的呼吸放大了三倍。队长说这轮先看配合，不看个人战绩，屏幕右下角却偏偏弹出一条催你单挑的消息。",
    ],
    choices: [
      {
        label: "关消息打配合",
        check: { attr: "linggan", dc: 45 },
        ok: {
          text: ["你报出了关键位置，队友及时跟上。战绩栏不算好看，队长却把你的编号留在了名单上。"],
          effects: [{ attr: "renyuan", add: 3 }, { counter: "game", add: 2 }, { stress: 5 }],
        },
        fail: {
          text: ["你和队友的指令撞在一起，整队晚了一步。队长让你参加下一轮训练，先学会把话说短。"],
          effects: [{ attr: "yueli", add: 2 }, { counter: "game", add: 1 }, { stress: 7 }],
        },
      },
      {
        label: "改做替补记战术",
        cost: 40,
        ok: {
          text: [
            "你买了本薄笔记，记录每次失误的位置。选拔席位暂时让了出去，训练群倒是把你拉进来了。",
          ],
          effects: [{ attr: "yueli", add: 3 }, { attr: "linggan", add: 1 }, { stress: 2 }],
        },
      },
    ],
  },
  {
    id: "club_esports_2",
    kind: "scene",
    pool: "club",
    arc: "esports",
    beat: 2,
    title: "联赛最后一局",
    scene: "clubroom",
    tags: ["club", "game"],
    text: [
      "高校联赛打到决胜局，你的手边摆着已经凉透的饭。暂停时，队友指着小地图讨论下一步，围观的人却开始替你们开香槟。计时器只剩半分钟，队长把指挥的位置交给你，提醒别再照着上一局的失败路线走。",
    ],
    choices: [
      {
        label: "接过最后的指挥",
        check: { attr: "linggan", dc: 60 },
        ok: {
          text: ["你让全队等了三秒，等到对面的破绽。结束画面跳出来时，凉饭终于有机会进微波炉。"],
          effects: [
            { attr: "linggan", add: 3 },
            { attr: "renyuan", add: 2 },
            { counter: "game", add: 3 },
            { stress: 9 },
          ],
        },
        fail: {
          text: ["你判断错了位置，队伍没能翻盘。复盘时你先承认指令的问题，笔记一直写到食堂关门。"],
          effects: [{ attr: "yueli", add: 3 }, { counter: "game", add: 2 }, { stress: 10 }],
        },
      },
      {
        label: "守住自己的位置",
        cost: 60,
        ok: {
          text: ["你让更熟悉局势的队友指挥，认真补齐每次协防。赛后请全队吃夜宵，听完了所有复盘。"],
          effects: [{ attr: "renyuan", add: 3 }, { counter: "game", add: 1 }, { stress: 4 }],
        },
      },
    ],
  },
  {
    id: "club_esports_3",
    kind: "scene",
    pool: "club",
    arc: "esports",
    beat: 3,
    when: { counter: "game", gte: 30 },
    title: "训练室里的试训",
    scene: "clubroom",
    tags: ["club", "game"],
    text: [
      "俱乐部发来试训邀请，附件列出每天的训练时长、复盘要求和候补规则。你按时进入训练室，没有观众，也没有校园联赛时熟悉的加油声。教练核对完你的训练记录，把第一轮对局排在下午，你需要决定是否继续。",
    ],
    choices: [
      {
        label: "参加完整试训",
        check: { attr: "linggan", dc: 70 },
        ok: {
          text: ["你打完了规定的对局，也说清每次判断。通过通知抵达时，你先重新读了一遍训练安排。"],
          effects: [{ flag: "tryout_pass" }, { attr: "linggan", add: 5 }, { stress: 14 }],
        },
        fail: {
          text: [
            "试训没有通过，教练具体指出了差距。你带走复盘记录，给等消息的队友发去如实的回复。",
          ],
          effects: [{ attr: "yueli", add: 4 }, { stress: 10 }],
        },
      },
      {
        label: "把游戏留在课余",
        sayNo: true,
        cost: 100,
        ok: {
          text: [
            "你付清往返路费，谢过这次机会。回校后的第一场训练，你仍然准时上线，但不再挤占课程。",
          ],
          effects: [{ attr: "yueli", add: 3 }, { stress: -6 }],
        },
      },
    ],
  },
  {
    id: "club_debate_1",
    kind: "scene",
    pool: "club",
    arc: "debate",
    beat: 1,
    title: "新生赛的水杯",
    scene: "classroom",
    tags: ["club", "social"],
    text: [
      "新生辩论赛还没开场，你已经喝掉半杯水。资料卡按颜色排得很整齐，真正要说的第一句话却在脑子里挤成一团。主持人开始介绍规则，队友把计时牌转向你，台下第一排的观众刚好打了个很长的哈欠。",
    ],
    choices: [
      {
        label: "先把论点说清楚",
        check: { attr: "renyuan", dc: 45 },
        ok: {
          text: ["你删掉了准备好的长开场，直接说出论点。第一排终于坐直，计时牌还留着够用的绿色。"],
          effects: [{ attr: "renyuan", add: 4 }, { attr: "xueshi", add: 1 }, { stress: 6 }],
        },
        fail: {
          text: [
            "你在定义上绕了太久，结论只来得及说一半。队友帮你接住，赛后约好一起拆解这段稿子。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { stress: 8 }],
        },
      },
      {
        label: "换去资料席支援",
        cost: 30,
        ok: {
          text: [
            "你临时加印了资料，在关键问题旁贴好标签。正面发言的机会少了，整队翻页倒是快了许多。",
          ],
          effects: [{ attr: "xueshi", add: 3 }, { attr: "renyuan", add: 1 }, { stress: 3 }],
        },
      },
    ],
  },
  {
    id: "club_debate_2",
    kind: "scene",
    pool: "club",
    arc: "debate",
    beat: 2,
    title: "这个问题答不上来",
    scene: "classroom",
    tags: ["club", "study"],
    text: [
      "自由辩论进行到一半，对面问了一个很短的问题，正好落在你资料里空着的地方。你翻到第三张卡片，找到的只有昨晚记下的晚饭订单。计时没有暂停，队友看见你按住话筒，等你决定是承认不知道，还是换个角度回答。",
    ],
    choices: [
      {
        label: "承认漏洞再回应",
        check: { attr: "renyuan", dc: 60 },
        ok: {
          text: [
            "你承认这一处证据不足，把讨论拉回能够说明的范围。没能全答上来，但场面没有再失控。",
          ],
          effects: [{ attr: "renyuan", add: 3 }, { attr: "yueli", add: 3 }, { stress: 7 }],
        },
        fail: {
          text: ["你试着换一种表述，还是没能绕开那个漏洞。赛后你把问题抄在首页，准备从头补资料。"],
          effects: [{ attr: "xueshi", add: 3 }, { stress: 9 }],
        },
      },
      {
        label: "交棒后补查资料",
        cost: 40,
        ok: {
          text: ["你把发言交给队友，赛后付费借到那份报告。错过这轮交锋，也终于看清准备缺在哪里。"],
          effects: [{ attr: "xueshi", add: 4 }, { stress: 4 }],
        },
      },
    ],
  },
  {
    id: "club_debate_3",
    kind: "scene",
    pool: "club",
    arc: "debate",
    beat: 3,
    title: "不必赢的六分钟",
    scene: "clubroom",
    tags: ["club", "social"],
    text: [
      "开放麦给你留了六分钟，没有正反方，也没有评分表。你把曾经答不上来的那个问题写进稿子，留下自己当时的窘迫。主持人确认了你的名字，台下有人安静等着；你第一次需要想清楚，除了赢一场，还愿意说些什么。",
    ],
    choices: [
      {
        label: "讲完自己的故事",
        check: { attr: "renyuan", dc: 70 },
        ok: {
          text: [
            "你把那次失语讲到最后，留出停顿听观众的回应。下台时，主持人问你愿不愿意参加下一场。",
          ],
          effects: [
            { flag: "openmic" },
            { flag: "on_stage" },
            { attr: "renyuan", add: 5 },
            { attr: "linggan", add: 2 },
            { stress: 10 },
          ],
        },
        fail: {
          text: [
            "你讲到中途忘了词，拿出稿纸才接上结尾。主持人认真道谢，你决定再把这一段慢慢改好。",
          ],
          effects: [{ attr: "linggan", add: 3 }, { stress: 8 }],
        },
      },
      {
        label: "把稿子交给刊物",
        cost: 50,
        ok: {
          text: ["你退出今晚的演出，打印稿子寄给校刊。文字还在等待回复，你暂时不想用舞台检验它。"],
          effects: [{ attr: "linggan", add: 4 }, { stress: -3 }],
        },
      },
    ],
  },
  {
    id: "club_union_1",
    kind: "scene",
    pool: "club",
    arc: "union",
    beat: 1,
    title: "干事的第一张表",
    scene: "clubroom",
    tags: ["club", "work"],
    text: [
      "进入学生会的第一周，你收到的不是工作证，是一张合并了十三次的表格。活动室的桌子还没搬好，群里已经在催最终版流程。你发现名单里同一个班出现了两个负责人，门口搬音箱的同学又来问究竟听哪一位安排。",
    ],
    choices: [
      {
        label: "打电话逐项核对",
        check: { attr: "renyuan", dc: 45 },
        ok: {
          text: [
            "你逐个确认名字和职责，流程表终于不再互相打架。手机电量见底，活动倒是按时开了场。",
          ],
          effects: [{ attr: "renyuan", add: 3 }, { attr: "yueli", add: 3 }, { stress: 7 }],
        },
        fail: {
          text: ["你漏问了场地交接时间，搬桌子的人多等半小时。活动照常开始，你的晚饭却只剩面包。"],
          effects: [{ attr: "yueli", add: 2 }, { stress: 9 }],
        },
      },
      {
        label: "只接现场搬运",
        cost: 30,
        ok: {
          text: [
            "你明确只负责现场，买手套搬完了桌椅。会议记录没有你的名字，背上却记住了每一张桌子。",
          ],
          effects: [{ attr: "tipo", add: 2 }, { attr: "yueli", add: 2 }, { stress: 3 }],
        },
      },
    ],
  },
  {
    id: "club_union_2",
    kind: "scene",
    pool: "club",
    arc: "union",
    beat: 2,
    title: "换届前的钥匙串",
    scene: "clubroom",
    tags: ["club", "social"],
    text: [
      "换届名单贴出来，活动室那串分不清门的钥匙终于要交到新人手里。有人劝你竞选负责人，说再坚持一年就熟了。你翻着自己改过的流程表，知道接下来不只有台上的介绍，还有深夜找场地、替漏项收尾的那些小事。",
    ],
    choices: [
      {
        label: "报名竞选负责人",
        check: { attr: "renyuan", dc: 60 },
        ok: {
          text: [
            "你把具体改法带上竞选台，接下了那串钥匙。掌声停后，第一件事是重新核对下月的值班表。",
          ],
          effects: [{ attr: "renyuan", add: 4 }, { attr: "yueli", add: 2 }, { stress: 10 }],
        },
        fail: {
          text: [
            "你的票数差了一点，承诺改好的表格还是留给了新负责人。你收回讲稿，空出几晚自己的时间。",
          ],
          effects: [{ attr: "yueli", add: 3 }, { stress: 6 }],
        },
      },
      {
        label: "整理完交接离任",
        cost: 50,
        ok: {
          text: [
            "你印好交接册，标出每把钥匙对应的门。下一轮不再由你负责，最后的答疑仍然花了一整晚。",
          ],
          effects: [{ attr: "yueli", add: 3 }, { stress: 3 }],
        },
      },
    ],
  },
  {
    id: "club_union_3",
    kind: "scene",
    pool: "club",
    arc: "union",
    beat: 3,
    title: "留下来做什么",
    scene: "classroom",
    tags: ["club", "work"],
    text: [
      "辅导员请你坐下，问你是否考虑留校做学生工作。桌边摞着你熟悉的活动材料，另一边是临时求助和待回访的记录。你听完岗位日常与后续流程，知道这份邀请并不只因为活动办得好，也意味着愿意长久处理这些具体的困难。",
    ],
    choices: [
      {
        label: "接受留校邀请",
        when: { attr: "renyuan", gte: 75 },
        ok: {
          text: [
            "你说明自己的打算，接下后续申请安排。走出办公室时，你已经开始想怎样做好第一次学生访谈。",
          ],
          effects: [{ flag: "counselor_offer" }, { attr: "yueli", add: 4 }, { stress: 10 }],
        },
      },
      {
        label: "谢过邀请去看看",
        sayNo: true,
        cost: 80,
        ok: {
          text: [
            "你感谢这几年的照顾，决定先去校外找工作。买好去招聘会的车票，原来熟悉的安排就此放下。",
          ],
          effects: [{ attr: "yueli", add: 3 }, { stress: 4 }],
        },
      },
    ],
  },
  {
    id: "club_literary_1",
    kind: "scene",
    pool: "club",
    arc: "literary",
    beat: 1,
    title: "第一封退稿信",
    scene: "library",
    tags: ["club", "study"],
    text: [
      "你的第一篇小说收到回复，邮件正文只有三行，附件却给了满页修改意见。读书会还没开始，你把电脑亮度调低，假装只是在查词。社长问今天谁愿意分享草稿，你的文件名还叫最终版，后面已经排到了第五个数字。",
    ],
    choices: [
      {
        label: "摊开退稿一起改",
        check: { attr: "linggan", dc: 45 },
        ok: {
          text: [
            "你发现开头那段漂亮的雨和故事确实没关系。删掉以后，大家终于开始问主角接下来怎么办。",
          ],
          effects: [{ attr: "linggan", add: 4 }, { attr: "renyuan", add: 1 }, { stress: 5 }],
        },
        fail: {
          text: [
            "你越解释越舍不得删，讨论只改好了半页。退稿意见仍在桌上，今晚至少没再给文件改名。",
          ],
          effects: [{ attr: "linggan", add: 2 }, { stress: 7 }],
        },
      },
      {
        label: "买本书独自重读",
        cost: 60,
        ok: {
          text: [
            "你带回一本常被推荐的小说，从标记段落开始读。错过了这次讨论，也暂时关掉了邮箱提醒。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { attr: "linggan", add: 2 }, { stress: -3 }],
        },
      },
    ],
  },
  {
    id: "club_literary_2",
    kind: "scene",
    pool: "club",
    arc: "literary",
    beat: 2,
    title: "读者记得那把伞",
    scene: "library",
    tags: ["club", "fun"],
    text: [
      "你连载的小说终于有了固定读者。最新一章下面，有人认真问配角上个月借走的那把伞到底还没还，你自己已经完全忘了。社团群里有人催更，课程群又弹出作业截止提醒，两条消息挨在一起，像提前排好的对照实验。",
    ],
    choices: [
      {
        label: "列好伏笔继续写",
        check: { attr: "linggan", dc: 60 },
        ok: {
          text: ["你重读旧章，把忘记的伞接回情节。新章按时发出，课上的作业只能再挤出一晚完成。"],
          effects: [{ attr: "linggan", add: 4 }, { attr: "yueli", add: 1 }, { stress: 9 }],
        },
        fail: {
          text: ["你补上的解释又挖了一个新坑。留言仍然愿意等，你先发出延期说明，关掉页面补作业。"],
          effects: [{ attr: "linggan", add: 2 }, { stress: 8 }],
        },
      },
      {
        label: "暂停一周做提纲",
        cost: 40,
        ok: {
          text: [
            "你买好卡片，把角色关系铺在桌上。更新停了一周，收藏少了几个，故事的结尾终于清楚了。",
          ],
          effects: [{ attr: "linggan", add: 3 }, { attr: "yueli", add: 2 }, { stress: 3 }],
        },
      },
    ],
  },
  {
    id: "club_literary_3",
    kind: "scene",
    pool: "club",
    arc: "literary",
    beat: 3,
    title: "最后一章的句号",
    scene: "library",
    tags: ["club", "study"],
    text: [
      "长篇剩下最后一章，屏幕旁压着你第一次投稿的打印稿。几位读者一直跟到这里，社团也为你留好了完稿分享的时间。你知道结尾还缺一处交代，必须重新检查整条故事线；光把最后一句敲出来，并不算真的写完。",
    ],
    choices: [
      {
        label: "修完整篇再落笔",
        check: { attr: "linggan", dc: 80 },
        ok: {
          text: [
            "你改好前文的伏笔，再写下最后一段。备份完成后，你给一路读下来的读者认真写了封致谢。",
          ],
          effects: [{ flag: "manuscript_done" }, { attr: "linggan", add: 6 }, { stress: 12 }],
        },
        fail: {
          text: [
            "通读时你发现结尾仍然站不住。你没有宣布完稿，把问题留在文档最上方，等下一轮修订。",
          ],
          effects: [{ attr: "linggan", add: 3 }, { stress: 10 }],
        },
      },
      {
        label: "延后完稿慢慢改",
        cost: 80,
        ok: {
          text: ["你取消分享，打印全稿重新校读。还没到能说完成的时候，桌上的纸页会陪你再走一段。"],
          effects: [{ attr: "xueshi", add: 3 }, { stress: -4 }],
        },
      },
    ],
  },
  {
    id: "club_volunteer_1",
    kind: "scene",
    pool: "club",
    arc: "volunteer",
    beat: 1,
    title: "棋盘先摆好",
    scene: "gate",
    tags: ["club", "social"],
    text: [
      "第一次去敬老院，你准备的节目单被风吹折了一角。老人们刚吃过午饭，有人想听歌，有人只想安静下棋，院里的工作人员提醒别把所有人叫到一起。你抱着借来的音箱站在门口，发现报名表上的热情还不能直接派上用场。",
    ],
    choices: [
      {
        label: "先问需要再安排",
        check: { attr: "renyuan", dc: 45 },
        ok: {
          text: ["你放下音箱，陪一桌人摆好棋盘。节目只演了一小段，离开前却有人记住了你下棋很慢。"],
          effects: [{ attr: "yueli", add: 3 }, { attr: "renyuan", add: 3 }, { stress: 4 }],
        },
        fail: {
          text: ["你问得太急，几种需求记混在一起。工作人员帮忙重新安排，你留到最后才整理完桌椅。"],
          effects: [{ attr: "yueli", add: 2 }, { stress: 6 }],
        },
      },
      {
        label: "去厨房帮忙收拾",
        cost: 30,
        ok: {
          text: ["你买来一包清洁手套，安静洗完餐盘。没认识几位新朋友，围裙上倒留下了午饭的味道。"],
          effects: [{ attr: "yueli", add: 3 }, { attr: "tipo", add: 1 }, { stress: 2 }],
        },
      },
    ],
  },
  {
    id: "club_volunteer_2",
    kind: "scene",
    pool: "club",
    arc: "volunteer",
    beat: 2,
    title: "山里寄来的信",
    scene: "clubroom",
    tags: ["club", "social"],
    text: [
      "社团收到山里学校的回信，信封里夹着孩子们画的图书角。清单写明缺什么教材，也提醒别再寄旧练习册，上一批还有填完答案的。你负责整理新一轮物资，桌上同时摆着义卖收入表和一张长得有些让人心虚的采购单。",
    ],
    choices: [
      {
        label: "核实清单办义卖",
        check: { attr: "yueli", dc: 55 },
        ok: {
          text: [
            "你逐项核对版本，把预算留给真正缺的书。义卖忙掉整个周末，寄出的箱子终于有了准确去处。",
          ],
          effects: [{ attr: "yueli", add: 4 }, { attr: "renyuan", add: 2 }, { stress: 8 }],
        },
        fail: {
          text: [
            "你订错了一套教材的版本，赶在发货前退掉。最后寄出的数量少了些，承诺的日期也向后挪了。",
          ],
          effects: [{ attr: "yueli", add: 2 }, { stress: 7 }],
        },
      },
      {
        label: "补齐缺口再寄出",
        cost: 300,
        ok: {
          text: [
            "你承担了缺口，把核对好的书寄走。回执贴进记录本，这个月给自己留的娱乐钱也一起花完。",
          ],
          effects: [{ attr: "yueli", add: 3 }, { stress: 3 }],
        },
      },
    ],
  },
  {
    id: "club_volunteer_3",
    kind: "scene",
    pool: "club",
    arc: "volunteer",
    beat: 3,
    title: "去之前问清楚",
    scene: "classroom",
    tags: ["club", "work"],
    text: [
      "西部计划的说明会结束，报名页还停在你的手机上。你问完岗位、培训和生活保障，也听返校的志愿者讲了难以适应的日常。山里寄来的那封信放在包里，你不想只靠一次感动做决定，已经把接下来一年的安排重新算过。",
    ],
    choices: [
      {
        label: "提交服务申请",
        when: { attr: "yueli", gte: 55 },
        ok: {
          text: [
            "你填完申请，记下培训和选拔日期。还有许多准备要做，你先从核实自己能承担的工作开始。",
          ],
          effects: [{ flag: "zhijiao_apply" }, { attr: "yueli", add: 4 }, { stress: 10 }],
        },
      },
      {
        label: "留在本地做服务",
        cost: 100,
        ok: {
          text: [
            "你没有提交远行的申请，转而认领本地的长期服务。交好交通费用后，每周的时间也正式留了下来。",
          ],
          effects: [{ attr: "renyuan", add: 3 }, { attr: "yueli", add: 2 }, { stress: 4 }],
        },
      },
    ],
  },
  {
    id: "club_startup_1",
    kind: "scene",
    pool: "club",
    arc: "startup",
    beat: 1,
    title: "第一个点子很大",
    scene: "clubroom",
    tags: ["club", "work"],
    text: [
      "你把第一个创业点子写满白板，箭头从食堂一直连到校门外。社团前辈听完，没有问市场有多大，只问谁会为第一单付钱。你打开准备好的介绍，发现十几页里没有一位真正的顾客，窗外正好有人为打印店涨价抱怨。",
    ],
    choices: [
      {
        label: "拿着问题访谈",
        check: { attr: "yueli", dc: 45 },
        ok: {
          text: [
            "你问过十几个人，删掉白板上大半箭头。留下的小需求不够壮观，却终于能试着接到第一单。",
          ],
          effects: [{ attr: "yueli", add: 4 }, { attr: "renyuan", add: 2 }, { stress: 7 }],
        },
        fail: {
          text: ["受访者都说点子不错，一问付费就换了话题。你把这些客气话划掉，发现还得重新提问。"],
          effects: [{ attr: "yueli", add: 2 }, { stress: 8 }],
        },
      },
      {
        label: "花小钱做个样品",
        cost: 300,
        ok: {
          text: [
            "你做出勉强能用的样品，亲自试完才发现流程太长。预算少了一截，演示稿也总算能删几页。",
          ],
          effects: [{ attr: "linggan", add: 2 }, { attr: "yueli", add: 3 }, { stress: 4 }],
        },
      },
    ],
  },
  {
    id: "club_startup_2",
    kind: "scene",
    pool: "club",
    arc: "startup",
    beat: 2,
    title: "先把分工写下来",
    scene: "clubroom",
    tags: ["club", "work"],
    text: [
      "愿意一起做项目的人终于坐满一张桌子，奶茶杯围住了你的电脑。讨论愿景时人人点头，一提谁负责售后、亏损怎么分，吸管突然都忙起来。你面前有一份空白合作约定，今晚得把不好开口的问题写进真正能执行的分工里。",
    ],
    choices: [
      {
        label: "把责任谈清再做",
        check: { attr: "yueli", dc: 60 },
        ok: {
          text: ["你们逐条写清投入和退出办法，留下的人比最初少。第一次工作安排反而不必再靠猜测。"],
          effects: [{ attr: "yueli", add: 4 }, { attr: "renyuan", add: 2 }, { stress: 8 }],
        },
        fail: {
          text: [
            "谈到分账时有人离席，原定进度停了下来。你收好未签名的文件，没有用一句以后再说糊过去。",
          ],
          effects: [{ attr: "yueli", add: 3 }, { stress: 10 }],
        },
      },
      {
        label: "先按单次项目合作",
        cost: 200,
        ok: {
          text: [
            "你支付第一笔试做费用，暂时不谈长期绑定。项目能向前走，关系却还停在需要继续观察的位置。",
          ],
          effects: [{ attr: "yueli", add: 3 }, { stress: 4 }],
        },
      },
    ],
  },
  {
    id: "club_startup_3",
    kind: "scene",
    pool: "club",
    arc: "startup",
    beat: 3,
    title: "这次要签自己的名字",
    scene: "clubroom",
    tags: ["club", "work"],
    text: [
      "合作方劝你退学全职做项目，给出的时间表与课程安排完全重叠。你把现金、订单、团队分工和最坏情况摊开核对，又问清了学校的学籍流程。桌上两份材料不能替你签字，你需要承担的也不只是这一次会谈的结果。",
    ],
    choices: [
      {
        label: "办退学全职投入",
        when: { attr: "yueli", gte: 60 },
        check: { attr: "yueli", dc: 75 },
        ok: {
          text: [
            "你办妥手续，把全部时间投进项目。团队扛过最紧的周转期，订单稳定下来，这次选择终于有了回报。",
          ],
          effects: [
            { flag: "dropout" },
            { flag: "startup_hit" },
            { attr: "yueli", add: 6 },
            { stress: 16 },
          ],
        },
        fail: {
          text: [
            "退学手续已经完成，项目却没能撑过回款延期。你停下扩张清点损失，开始重新安排自己的生活。",
          ],
          effects: [{ flag: "dropout" }, { attr: "yueli", add: 3 }, { stress: 16 }],
        },
      },
      {
        label: "保留学籍缩小项目",
        cost: 500,
        ok: {
          text: [
            "你补上已产生的费用，重新谈定较小的交付范围。全职机会放过去了，课程和项目都得继续顾好。",
          ],
          effects: [{ attr: "yueli", add: 4 }, { stress: 6 }],
        },
      },
    ],
  },
  {
    id: "club_basketball_1",
    kind: "scene",
    pool: "club",
    arc: "basketball",
    beat: 1,
    title: "替补席也有战术",
    scene: "playground",
    tags: ["club", "sport"],
    text: [
      "你在替补席坐了半场，已经熟悉每位队友水杯上的贴纸。暂停时教练忽然点你的名字，让你上去守住一个位置。你扯下外套，才发现鞋带在刚才的紧张里系成了死结，场上的哨声已经催到第二遍，队友正伸手等你击掌。",
    ],
    choices: [
      {
        label: "上场守住篮下",
        check: { attr: "tipo", dc: 45 },
        ok: {
          text: [
            "你没拿到多少分，却卡住了最后一个篮板。回到替补席，原来放水杯的位置给你腾出了一块。",
          ],
          effects: [{ attr: "tipo", add: 4 }, { attr: "renyuan", add: 2 }, { stress: 5 }],
        },
        fail: {
          text: [
            "你跟丢了一次防守，赶紧叫队友补位。换下场后你没有找借口，拿着战术板问清刚才的路线。",
          ],
          effects: [{ attr: "tipo", add: 2 }, { stress: 7 }],
        },
      },
      {
        label: "申请先补基础训练",
        cost: 50,
        ok: {
          text: [
            "你说明还没准备好，买了训练用的标志碟。比赛暂时轮不到你，散场后的折返跑却不能再省。",
          ],
          effects: [{ attr: "tipo", add: 3 }, { stress: 3 }],
        },
      },
    ],
  },
  basketballMarathon,
  basketballEnlist,
  {
    id: "club_media_1",
    kind: "scene",
    pool: "club",
    arc: "media",
    beat: 1,
    title: "十二个赞的首映",
    scene: "clubroom",
    tags: ["club", "phone"],
    text: [
      "你们拍的第一条校园短片发布了，十二个赞里有一半能对上社团名单。你把播放页面刷新了几次，连食堂关门都没注意。搭档问下条拍什么，桌上摆着借来的收音设备，录音文件里还有一整段清晰响亮的塑料袋摩擦声。",
    ],
    choices: [
      {
        label: "剪掉杂音再复盘",
        check: { attr: "linggan", dc: 45 },
        ok: {
          text: [
            "你找出观众划走的位置，重新做了声音和开头。数据还很小，至少知道下次该把话筒放哪里。",
          ],
          effects: [{ attr: "linggan", add: 4 }, { attr: "yueli", add: 1 }, { stress: 6 }],
        },
        fail: {
          text: ["你剪得太狠，把最自然的一段也删了。播放量没有起色，社团决定先留下原版一起对照。"],
          effects: [{ attr: "linggan", add: 2 }, { stress: 7 }],
        },
      },
      {
        label: "租支话筒补拍",
        cost: 120,
        ok: {
          text: ["你借到一支更合用的话筒，重新约齐了出镜的人。声音终于清楚了，周末也交给了补拍。"],
          effects: [{ attr: "linggan", add: 2 }, { attr: "renyuan", add: 2 }, { stress: 3 }],
        },
      },
    ],
  },
  {
    id: "club_media_2",
    kind: "scene",
    pool: "club",
    arc: "media",
    beat: 2,
    title: "通知响了一下午",
    scene: "phone",
    tags: ["club", "phone"],
    text: [
      "新视频被几个校园账号转发，手机从午休一直震到晚饭。留言有人夸镜头，也有人认真指出字幕里的一个错字。你刚准备庆祝，合作店家发来邀请，想让下一条顺便介绍店里的新品，措辞听着轻松，附件却足有三页要求。",
    ],
    choices: [
      {
        label: "先改错再做新片",
        check: { attr: "linggan", dc: 60 },
        ok: {
          text: ["你补上更正，按原来的选题做完下一条。新观众愿意留下，你也少睡了两晚才赶上更新。"],
          effects: [
            { counter: "viral_seed", add: 1 },
            { attr: "linggan", add: 3 },
            { attr: "renyuan", add: 2 },
            { stress: 10 },
          ],
        },
        fail: {
          text: ["你急着更新，成片比上一条仓促。热度慢慢降下来，错字更正倒是得到了几句认真回复。"],
          effects: [{ attr: "yueli", add: 2 }, { stress: 8 }],
        },
      },
      {
        label: "谢绝合作慢慢拍",
        sayNo: true,
        cost: 80,
        ok: {
          text: [
            "你婉拒合作，自己承担下一次拍摄的材料费。消息少了许多，脚本终于不用对着三页要求修改。",
          ],
          effects: [{ attr: "linggan", add: 3 }, { stress: -3 }],
        },
      },
    ],
  },
  {
    id: "club_media_3",
    kind: "scene",
    pool: "club",
    arc: "media",
    beat: 3,
    when: { counter: "viral_seed", gte: 2 },
    title: "醒来以后很多人",
    scene: "phone",
    tags: ["club", "work"],
    text: [
      "一夜之间，视频被转到了你从未关注过的地方。合作邮件和陌生私信挤满收件箱，出镜的同学担心生活受到打扰。你召集社团重新核对授权、署名和评论管理，数据还在上涨，接不接住这份关注需要大家一起决定。",
    ],
    choices: [
      {
        label: "确认授权接住关注",
        cost: 300,
        ok: {
          text: [
            "你们补齐授权和分工，投入费用维护账号。视频继续传播，你也为公开作品承担起持续回应的责任。",
          ],
          effects: [
            { flag: "viral" },
            { attr: "renyuan", add: 5 },
            { attr: "yueli", add: 3 },
            { stress: 14 },
          ],
        },
      },
      {
        label: "隐藏作品保护生活",
        sayNo: true,
        ok: {
          text: [
            "你征得同意后隐藏作品，停止接洽合作。流量和邀约渐渐散去，社团仍然保留着下一次拍摄的约定。",
          ],
          effects: [{ attr: "yueli", add: 3 }, { attr: "renyuan", add: -2 }, { stress: -8 }],
        },
      },
    ],
  },
  {
    id: "club_astro_1",
    kind: "scene",
    pool: "club",
    arc: "astro",
    beat: 1,
    title: "土星不是贴纸",
    scene: "rooftop",
    night: true,
    tags: ["club", "study"],
    text: [
      "天文社把望远镜搬上楼顶，你排了好一会儿才轮到目镜前的位置。刚低头，视野里只有一片黑，旁边有人小声提醒先别闭错眼。调整之后，一个带着细环的小圆点慢慢出现，你很难相信它和书上的图竟然能对得上。",
    ],
    choices: [
      {
        label: "学着追踪土星",
        check: { attr: "linggan", dc: 45 },
        ok: {
          text: [
            "你照着说明调好角度，让那圈细环多留了一会儿。记下观测时间时，手指已经被风吹得发凉。",
          ],
          effects: [{ attr: "linggan", add: 4 }, { attr: "xueshi", add: 1 }, { stress: 3 }],
        },
        fail: {
          text: ["你调得太快，把土星移出了视野。社员帮忙找回来，你重新排到队尾，把步骤写进手机。"],
          effects: [{ attr: "xueshi", add: 2 }, { stress: 4 }],
        },
      },
      {
        label: "买张星图慢慢认",
        cost: 40,
        ok: {
          text: [
            "你让出望远镜，拿着星图比对头顶的光点。错过了最清楚的一刻，也终于认出了集合时的方向。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { attr: "yueli", add: 2 }, { stress: -2 }],
        },
      },
    ],
  },
  {
    id: "club_astro_2",
    kind: "scene",
    pool: "club",
    arc: "astro",
    beat: 2,
    title: "流星落在话说完前",
    scene: "rooftop",
    night: true,
    tags: ["club", "social"],
    text: [
      "流星雨预报把社团的人叫上楼顶，你在保温杯里灌好热水，还多带了一条毯子。大家约好看到流星就报方向，结果有人刚说完左边，整排人便一起转错头。手机还有一条没发出的邀请，你望着天边变薄的云，犹豫要不要按发送。",
    ],
    choices: [
      {
        label: "邀人一起等流星",
        cost: 60,
        ok: {
          text: [
            "你发出邀请，也准备好独自等待。有人赴约便分一半热水，没人来就把第一颗流星记进观测本。",
          ],
          effects: [
            { attr: "linggan", add: 3 },
            { stress: 4 },
            { when: { npc: "crush", met: true }, then: [{ npc: "crush", add: 8 }] },
          ],
        },
      },
      {
        label: "留下做观测记录",
        check: { attr: "xueshi", dc: 55 },
        ok: {
          text: [
            "你盯住约定的天区，记下时间和方向。流星没有照片里那么密，表格却是几个人合写的一整页。",
          ],
          effects: [{ attr: "xueshi", add: 3 }, { attr: "linggan", add: 2 }, { stress: 5 }],
        },
        fail: {
          text: [
            "你低头写时间时错过了最亮的一颗，只好向旁边的人核对。观测表有空缺，夜风倒记得很清楚。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { stress: 4 }],
        },
      },
    ],
  },
  {
    id: "club_astro_3",
    kind: "scene",
    pool: "club",
    arc: "astro",
    beat: 3,
    title: "等天色慢慢亮",
    scene: "rooftop",
    night: true,
    tags: ["club", "rest"],
    text: [
      "最后一次社团观测接近结束，望远镜已经收进箱子，东边的楼还只有深色的轮廓。几个人提议留下等日出，你摸了摸包里带来的外套。明早的安排需要调整，眼前也没有壮阔景色可以保证，你只是忽然舍不得立刻离开。",
    ],
    choices: [
      {
        label: "留到太阳升起来",
        cost: 50,
        ok: {
          text: [
            "你们分完热早餐，看着光慢慢照到楼顶。回去后你把上午留给补觉，照片没有拍出那时的安静。",
          ],
          effects: [
            { flag: "sunrise" },
            { attr: "linggan", add: 4 },
            { attr: "tipo", add: -2 },
            { stress: -6 },
          ],
        },
      },
      {
        label: "道别后回去休息",
        sayNo: true,
        ok: {
          text: [
            "你帮忙搬完最后一箱器材，先向大家告别。日出留在群里的照片中，今晚你选择照顾自己的睡眠。",
          ],
          effects: [{ attr: "tipo", add: 2 }, { attr: "linggan", add: -1 }, { stress: -6 }],
        },
      },
    ],
  },
  {
    ...basketballMarathon,
    id: "daily_campus_marathon",
    pool: "daily",
    arc: undefined,
    beat: undefined,
    weight: 0.4,
    when: { not: { club: "basketball" } },
  },
  {
    ...basketballEnlist,
    id: "daily_campus_enlist",
    pool: "daily",
    arc: undefined,
    beat: undefined,
    weight: 0.4,
    when: { not: { club: "basketball" } },
  },
];

export default events;
