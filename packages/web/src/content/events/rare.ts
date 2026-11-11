import { BALANCE } from "@/game/balance";
import type { EventDef } from "@/game/types";

const events: EventDef[] = [
  // This sentinel is never set: queues bypass when; weight zero alone permits all-zero draws.
  {
    id: "rare_senior_kept",
    kind: "scene",
    pool: "rare",
    title: "借来的一周",
    scene: "library",
    sticker: "books",
    weight: 0,
    when: { flag: "senior_queue_only" },
    text: [
      "你在图书馆整理旧本子，那张借书单又掉出来。纸上的安排已经照着过了好几个学期，连周末先去哪里，你都快不用想了。你把现在的课表摊在旁边，发现留给自己的空格越来越少。这份安排确实帮过忙，只是这次，你想看看它还适不适合。",
    ],
    choices: [
      {
        label: "继续留着安排",
        when: { flag: "senior_kept" },
        ok: {
          text: [
            "你把借书单重新夹好，在空白处添上自己的安排。那张牌继续留着，腾出整周空闲的念头先放一放。",
          ],
          effects: [],
        },
      },
      {
        label: "移出同类安排牌",
        when: { flag: "senior_kept" },
        sayNo: true,
        ok: {
          text: [
            "你把这类安排牌全部移出，后来拿到的同款也不留，再将旧纸夹回书里。牌少了一种，周末却终于有一块不用提前填满的空白。",
          ],
          // The inherited card ID is bound on a cloned template at queue delivery.
          effects: [{ stress: BALANCE.events.senior.removeStress }],
        },
      },
    ],
  },
  {
    id: "rare_senior_declined",
    kind: "scene",
    pool: "rare",
    title: "夹页里的新字",
    scene: "library",
    sticker: "books",
    weight: 0,
    when: { flag: "senior_queue_only" },
    text: [
      "你又借到那本旧书，卷角的借书单还夹在原来那一页。你没有照着那份安排过日子，本子里倒攒下了不少自己的改动：没赶上的讲座、临时约成的晚饭，还有终于空出来的周末。你撕下一张便签，想给下一位翻书的人留句话，却不想再替谁排好一周。",
    ],
    choices: [
      {
        label: "留一句自己的话",
        when: { flag: "senior_declined" },
        ok: {
          text: [
            "你写下这学期最想记住的一件小事，把便签夹在旧纸后面。没有课程表，也没有要求照做的叮嘱。",
          ],
          effects: [{ attr: "yueli", add: BALANCE.events.senior.noteYueli }],
        },
      },
      {
        label: "叫室友一起写",
        when: { flag: "senior_declined" },
        ok: {
          text: [
            "你把便签带回宿舍，三种笔迹挤满了纸角。第二天，你把这张有点吵的纸夹回书里，没再抄一份自己的安排。",
          ],
          effects: [{ npc: "roommates", add: BALANCE.events.senior.noteAffinity }],
        },
      },
    ],
  },
  {
    id: "rare_deja_vu_1",
    kind: "scene",
    pool: "rare",
    title: "这句话听过",
    scene: "classroom",
    tags: ["study", "rest"],
    when: { stat: "runs", gte: 1 },
    weight: 2,
    text: [
      "老师准备翻到下一页，你忽然知道接下来的笑话，连最后会卡在哪个字都很清楚。你在纸上提前写下半句，讲台上随即传来一模一样的停顿。窗边那只飞蛾也撞在熟悉的位置。你明明才来鹿鸣大学，却记得自己曾经在这间教室等过毕业。",
    ],
    choices: [
      {
        label: "记下接下来的话",
        check: { attr: "linggan", dc: 35 },
        ok: {
          text: [
            "你写下的下一句又对了。纸角的字迹和某段旧梦重叠，你把纸夹好，手心一直没有暖起来。",
          ],
          effects: [{ flag: "deja_vu_1" }, { attr: "linggan", add: 3 }, { stress: 6 }],
        },
        fail: {
          text: [
            "下一句没对上，可你记得的散场铃声仍然响了。你盯着纸面，决定先留着这张无法解释的证据。",
          ],
          effects: [{ flag: "deja_vu_1" }, { attr: "linggan", add: 1 }, { stress: 5 }],
        },
      },
      {
        label: "合本子缓一缓",
        ok: {
          text: [
            "你喝了口水，把目光移到窗外。那种上过一次大学的感觉没有散，刚才的课程也漏听了几行。",
          ],
          effects: [{ flag: "deja_vu_1" }, { stress: -3 }, { attr: "xueshi", add: -1 }],
        },
      },
    ],
  },
  {
    id: "rare_deja_vu_2",
    kind: "scene",
    pool: "rare",
    title: "走过的岔路",
    scene: "gate",
    tags: ["rest", "fun"],
    when: { all: [{ stat: "runs", gte: 1 }, { flag: "deja_vu_1" }] },
    weight: 2,
    text: [
      "你站在银杏大道的岔路口，突然记得左边那盏灯会闪三次，然后有人叫你的名字。灯真的闪了三次，身后却空无一人。你脑海里多出一段没发生过的大学生活：同一条路，同一个书包，只是毕业时你选了另一个方向。口袋里那张课堂便签摸起来很凉。",
    ],
    choices: [
      {
        label: "沿记忆走一遍",
        check: { attr: "linggan", dc: 48 },
        ok: {
          text: [
            "拐角的旧告示也和记忆一致，唯独日期换了。你走完这条路，像从上一回的大学里迟到了一次。",
          ],
          effects: [{ flag: "deja_vu_2" }, { attr: "linggan", add: 3 }, { stress: 7 }],
        },
        fail: {
          text: [
            "你走到尽头，只见一扇上锁的门。门后的琴声却是你记得的散伙歌，明明这次还没到那一年。",
          ],
          effects: [{ flag: "deja_vu_2" }, { attr: "linggan", add: 1 }, { stress: 6 }],
        },
      },
      {
        label: "换条路回寝",
        ok: {
          text: [
            "你刻意走向另一边，避开那盏灯。多绕的十分钟里，你一直在想，上一次自己是不是也这样选过。",
          ],
          effects: [
            { flag: "deja_vu_2" },
            { attr: "yueli", add: 1 },
            { attr: "xueshi", add: -1 },
            { stress: 2 },
          ],
        },
      },
    ],
  },
  {
    id: "rare_deja_vu_3",
    kind: "scene",
    pool: "rare",
    title: "上一次的你",
    scene: "library",
    night: true,
    tags: ["rest", "study"],
    when: { all: [{ stat: "runs", gte: 1 }, { flag: "deja_vu_2" }] },
    weight: 2,
    text: [
      "你在旧阅览桌底摸到一行浅浅的刻痕，是自己的名字，旁边留着一个已经看过的毕业日期。你记起上一回离校时没有说完的话，也记起某个结局来临前的安静。桌面映着现在的脸，门外却像响着另一场毕业典礼。你不能确定这次是回来，还是一直没离开。",
    ],
    choices: [
      {
        label: "把记忆写下来",
        check: { attr: "linggan", dc: 60 },
        ok: {
          text: [
            "你写下能记住的名字和去向，没有再补一个注定的结尾。纸上的大学属于上一回，今晚的决定还在你手里。",
          ],
          effects: [{ flag: "deja_vu_3" }, { attr: "linggan", add: 4 }, { stress: 5 }],
        },
        fail: {
          text: [
            "落笔时细节逐个模糊，你只写出一句来过这里。那不是证明，但你仍把纸带走，没有留给下一位读者。",
          ],
          effects: [{ flag: "deja_vu_3" }, { attr: "linggan", add: 2 }, { stress: 6 }],
        },
      },
      {
        label: "离馆找室友坐坐",
        ok: {
          text: [
            "你没再摸那些刻痕，回去听室友聊今天的琐事。旧结局没有消失，眼前这杯热水却只属于现在。",
          ],
          effects: [
            { flag: "deja_vu_3" },
            { stress: -7 },
            { attr: "xueshi", add: -1 },
            { npc: "roommate_random", add: 2 },
          ],
        },
      },
    ],
  },
  {
    id: "rare_lottery",
    kind: "scene",
    pool: "rare",
    title: "校门口彩票站",
    scene: "gate",
    tags: ["fun", "work"],
    when: { stat: "sem", gte: 1 },
    text: [
      "你在校门口等烤饼，旁边彩票站的喇叭循环播着中奖喜报。玻璃门上贴着一张大红纸，数字后面跟着长长一串零。老板把十元票递到柜台，问你要不要顺手试一张。你看看烤饼的价签，十元正好够给今天的晚饭多加两样东西。",
    ],
    choices: [
      {
        label: "买一张",
        cost: 10,
        chance: 0.03,
        ok: {
          text: [
            "你核对三遍号码，又请老板核对一遍。五十万元真的到账，烤饼师傅问你加什么，你半天没想起鸡蛋怎么说。",
          ],
          effects: [{ money: 500000 }, { flag: "lottery_win" }],
        },
        fail: {
          text: [
            "你刮出一行谢谢参与，旁边烤饼正好出炉。今天没迎来财务自由，只迎来一张不能夹菜的十元小纸片。",
          ],
          effects: [{ stress: 2 }],
        },
      },
      {
        label: "留钱加个鸡蛋",
        sayNo: true,
        ok: {
          text: [
            "你没接彩票，把钱留在钱包里。喜报还在循环，属于你的那串零没有出现，烤饼也照常香。",
          ],
          effects: [{ stress: -2 }, { attr: "linggan", add: -1 }],
        },
      },
    ],
  },
  {
    id: "rare_star_scout",
    kind: "scene",
    pool: "rare",
    title: "星探递来名片",
    scene: "gate",
    tags: ["social", "fun"],
    when: { stat: "sem", lte: 5 },
    text: [
      "你抱着教材走出校门，一个自称选角助理的人递来名片，说你的气质很适合校园短片。对方指着手机里的片场照，又提到需要先交一笔资料费。你低头看看自己洗到发白的外套，刚刚升起来的受宠若惊，开始和一点疑惑挤在一起。",
    ],
    choices: [
      {
        label: "核对项目再答复",
        check: { attr: "yueli", dc: 45 },
        ok: {
          text: [
            "你查到项目公开的联系渠道，发现名片信息对不上。没交资料费，但原定的自习花了一半在核对上。",
          ],
          effects: [{ attr: "yueli", add: 3 }, { stress: 3 }],
        },
        fail: {
          text: [
            "名片上的信息兜来转去也没核实，你拒绝付款，决定找校方咨询。那点被看中的兴奋慢慢凉下来。",
          ],
          effects: [{ attr: "yueli", add: 1 }, { stress: 5 }],
        },
      },
      {
        label: "拒绝留个人信息",
        sayNo: true,
        ok: {
          text: [
            "你道谢后离开，没有扫那个资料登记码。短片的主角机会随名片一起留在路边，下午仍旧回去上课。",
          ],
          effects: [{ stress: -3 }, { attr: "renyuan", add: -1 }],
        },
      },
    ],
  },
  {
    id: "rare_midnight_library",
    kind: "scene",
    pool: "rare",
    title: "午夜图书馆",
    scene: "library",
    night: true,
    tags: ["study", "fun"],
    when: { stat: "sem", gte: 3 },
    text: [
      "图书馆临时开放通宵阅览区，你到午夜才发现，自动门后的灯光和平时不一样。有人对着空白纸发呆，有人认真给保温杯贴名字。值班老师推来一车待上架的旧书，说愿意帮忙整理的同学可以先挑一本读，窗外的钟楼正好敲了十二下。",
    ],
    choices: [
      {
        label: "帮忙整理旧书",
        check: { attr: "xueshi", dc: 48 },
        ok: {
          text: [
            "你按索书号排完一架书，找到一本意外合拍的随笔。读到合书时已过一点，明早得少睡一会儿。",
          ],
          effects: [{ attr: "xueshi", add: 3 }, { attr: "linggan", add: 2 }, { stress: 5 }],
        },
        fail: {
          text: [
            "你把两排编号看反，和值班老师一起重新核对。书暂时没读上，倒是认清了这一整片书架。",
          ],
          effects: [{ attr: "xueshi", add: 1 }, { stress: 7 }],
        },
      },
      {
        label: "记书名回寝睡",
        ok: {
          text: [
            "你把感兴趣的书名记进手机，离开通宵区。今晚错过的那段安静，换成了明早比较清醒的一堂课。",
          ],
          effects: [{ stress: -6 }, { attr: "linggan", add: -1 }],
        },
      },
    ],
  },
  {
    id: "rare_alien_lecture",
    kind: "scene",
    pool: "rare",
    title: "外星文明讲座",
    scene: "classroom",
    tags: ["study", "fun"],
    when: { stat: "sem", gte: 1 },
    text: [
      "海报上写着「如果外星文明也要写毕业论文」，你以为是脱口秀，走进去才发现满黑板都是公式。讲者正认真解释遥远信号为什么可能只是噪声，最后一排摆着免费饼干。你原本只是躲雨，听着听着却开始想，宇宙有没有收不到回复的消息。",
    ],
    choices: [
      {
        label: "留下问个问题",
        check: { attr: "linggan", dc: 42 },
        ok: {
          text: [
            "你问出一个不太标准的问题，换来一段耐心的解释。散场后雨已经停了，你原定的复习也少了一小时。",
          ],
          effects: [{ attr: "linggan", add: 3 }, { attr: "xueshi", add: 2 }, { stress: 3 }],
        },
        fail: {
          text: [
            "问题刚问一半，你就忘了那个术语。讲者帮你补完，你带着答案回去，还得重新整理自己到底问了什么。",
          ],
          effects: [{ attr: "linggan", add: 2 }, { stress: 5 }],
        },
      },
      {
        label: "记下书单先离开",
        ok: {
          text: [
            "你拍下推荐书单，没拿第二块饼干就赶回去。外星文明留到下次，今晚先处理地球上的截止时间。",
          ],
          effects: [{ attr: "xueshi", add: 1 }, { attr: "linggan", add: -1 }, { stress: -2 }],
        },
      },
    ],
  },
  {
    id: "rare_found_wallet",
    kind: "scene",
    pool: "rare",
    title: "捡到钱包",
    scene: "gate",
    tags: ["social", "work"],
    when: { stat: "sem", lte: 6 },
    text: [
      "你在台阶下捡到一个钱包，里面有校园卡、一张折角的全家福和几张现金。失主的姓名有些眼熟，却想不起在哪见过。卡套背面夹着打印店收据，时间就在半小时前。服务台离这里不远，你的下一堂课却在完全相反的方向。",
    ],
    choices: [
      {
        label: "去打印店问线索",
        check: { attr: "renyuan", dc: 32 },
        ok: {
          text: [
            "店员联系到刚离开的失主，你当面交还钱包，婉拒了谢礼。赶去教室时，自己已经错过开头几分钟。",
          ],
          effects: [{ attr: "renyuan", add: 3 }, { attr: "xueshi", add: -1 }, { stress: 2 }],
        },
        fail: {
          text: [
            "店里没能确认联系方式，你转交校园服务台并登记经过。钱包有了去处，你也得向老师解释迟到。",
          ],
          effects: [{ attr: "yueli", add: 2 }, { stress: 5 }],
        },
      },
      {
        label: "直接交服务台",
        ok: {
          text: [
            "你把钱包原样交到服务台，留好登记信息。没有等到失主的道谢，去上课的路也多绕了一段。",
          ],
          effects: [{ attr: "yueli", add: 1 }, { stress: 2 }],
        },
      },
    ],
  },
  {
    id: "rare_time_capsule",
    kind: "scene",
    pool: "rare",
    title: "时间胶囊",
    scene: "gate",
    tags: ["fun", "rest"],
    when: { stat: "sem", lte: 4 },
    text: [
      "旧楼翻修，工人从花坛边挖出一只密封铁盒，交给学校档案室。学生志愿者正在收集新的时间胶囊留言，问你愿不愿意给几年后的自己留封信。桌上有信纸，也有一张开箱日期表。你看着那个年份，第一次觉得毕业不是课表最末端的一行字。",
    ],
    choices: [
      {
        label: "买信封认真写",
        cost: 6,
        ok: {
          text: [
            "你写下现在在意的几件小事，没列一串必须实现的目标。信封封好时，原定的一段自习也过去了。",
          ],
          effects: [{ attr: "linggan", add: 3 }, { attr: "xueshi", add: -1 }, { stress: -3 }],
        },
      },
      {
        label: "写句话留在手机",
        ok: {
          text: [
            "你没把信寄给远处的年份，只在备忘录留下一句问候。以后能随时修改，也就少了一次郑重开封的机会。",
          ],
          effects: [{ stress: -4 }, { attr: "linggan", add: -1 }],
        },
      },
    ],
  },
  {
    id: "rare_koi",
    kind: "scene",
    pool: "rare",
    title: "锦鲤把水甩过来",
    scene: "gate",
    tags: ["fun", "rest"],
    when: { stat: "sem", gte: 2 },
    text: [
      "人工湖边围了一圈人，一条花色奇怪的锦鲤被拍成校园新传说：看它一眼，抢课有空位，考试少一道大题。你刚弯腰找鱼，水面突然甩来一串水花，正中袖口。旁边同学说这是运气主动找上门，你摸着湿袖子，觉得运气也该先打声招呼。",
    ],
    choices: [
      {
        label: "等它露头拍一张",
        check: { attr: "linggan", dc: 35 },
        ok: {
          text: [
            "你拍到锦鲤从倒影里游过的一瞬，连湿袖子也不那么碍眼。照片很好看，下午的第一排座位已经没了。",
          ],
          effects: [{ luck: 1 }, { attr: "linggan", add: 2 }, { stress: 2 }],
        },
        fail: {
          text: ["相册多了十几张湖水，没有一张清楚的鱼。你收起手机，带着一圈水印赶去下一堂课。"],
          effects: [{ luck: 1 }, { stress: 4 }],
        },
      },
      {
        label: "收手机回去换衣",
        ok: {
          text: [
            "你没再等传说中的好运，先回寝换干袖子。课前的空档用完了，至少不用湿着半边手臂坐一下午。",
          ],
          effects: [{ stress: -4 }, { attr: "xueshi", add: -1 }],
        },
      },
    ],
  },
  {
    id: "rare_dorm_blackout",
    kind: "scene",
    pool: "rare",
    title: "宿舍断电夜",
    scene: "dorm",
    night: true,
    tags: ["social", "rest"],
    when: { stat: "sem", gte: 2 },
    text: [
      "整栋寝室突然停电，维修通知说至少还要两小时。大家把台灯调到最暗，手机也一个个扣在桌上。没有电脑风扇的声音，屋子反而显得更大。室友从抽屉翻出一副缺了大小王的牌，问你先打两局，还是趁这次意外早点躺下。",
    ],
    choices: [
      {
        label: "围坐玩缺王的牌",
        check: { attr: "renyuan", dc: 36 },
        ok: {
          text: [
            "你们临时改了规则，一局牌聊成半晚旧事。来电时谁都没先开电脑，但今晚的复习确实没再继续。",
          ],
          effects: [{ npc: "roommates", add: 5 }, { stress: -5 }, { attr: "xueshi", add: -1 }],
        },
        fail: {
          text: [
            "新规则谁也说不清，你们争论完干脆各聊各的。灯亮起时牌还没打完，原定任务也还在原处。",
          ],
          effects: [{ npc: "roommates", add: 2 }, { stress: 3 }, { attr: "xueshi", add: -1 }],
        },
      },
      {
        label: "戴耳塞先睡",
        ok: {
          text: [
            "你把闹钟调好，退出那场越聊越偏的牌局。睡意比平时早到，第二天听到的笑话却只剩别人转述。",
          ],
          effects: [{ stress: -7 }, { npc: "roommates", add: -1 }],
        },
      },
    ],
  },
  {
    id: "rare_snow_day",
    kind: "scene",
    pool: "rare",
    title: "大雪停课",
    scene: "playground",
    tags: ["fun", "sport"],
    when: {
      any: [
        { stat: "sem", eq: 1 },
        { stat: "sem", eq: 3 },
        { stat: "sem", eq: 5 },
        { stat: "sem", eq: 7 },
      ],
    },
    text: [
      "你被窗外的欢呼叫醒，群里一张停课通知已经转了六遍。鹿鸣大学难得下这么大的雪，操场只剩几条歪斜脚印。室友在门口喊你快来，手里拿着准备给雪人当鼻子的胡萝卜。你的书桌上摊着今天原定要读完的章节，暖气片也正好热起来。",
    ],
    choices: [
      {
        label: "穿暖和去堆雪人",
        check: { attr: "tipo", dc: 32 },
        ok: {
          text: [
            "你们堆出一个明显头重脚轻的雪人，扶稳后合了影。手套全湿，阅读计划也要等晾干衣服后再补。",
          ],
          effects: [
            { attr: "tipo", add: 2 },
            { npc: "roommates", add: 3 },
            { stress: -4 },
            { attr: "xueshi", add: -1 },
          ],
        },
        fail: {
          text: [
            "雪人刚站稳就往旁边歪，你们扶了一身雪。你及时回屋换衣，照片里只留下四只伸出去抢救的手。",
          ],
          effects: [{ npc: "roommates", add: 2 }, { stress: 3 }, { attr: "xueshi", add: -1 }],
        },
      },
      {
        label: "留屋读完一章",
        ok: {
          text: [
            "你在热乎的屋里读完计划，窗外的脚印越来越密。等你再看手机，那根胡萝卜已经拥有自己的名字。",
          ],
          effects: [{ attr: "xueshi", add: 3 }, { stress: 2 }, { npc: "roommates", add: -1 }],
        },
      },
    ],
  },
  {
    id: "rare_president_coat",
    kind: "scene",
    pool: "rare",
    title: "校长同款外套",
    scene: "gate",
    tags: ["social", "fun"],
    when: { stat: "sem", gte: 1 },
    text: [
      "你在校园开放日穿了一件深色外套，刚走到门口，就被志愿者请去和家长合影。你还没来得及解释，对方已经喊来摄影同学。宣传栏上，校长的照片穿着一件几乎相同的衣服，连胸前那道浅色拼接都一样。你低头看看袖口的线头，忽然很想把拉链拉到顶。",
    ],
    choices: [
      {
        label: "解释后帮忙指路",
        check: { attr: "renyuan", dc: 40 },
        ok: {
          text: [
            "你说明自己只是学生，顺手带家长找到咨询点。误会变成几句闲聊，你原定去食堂的时间彻底错开高峰。",
          ],
          effects: [{ attr: "renyuan", add: 3 }, { attr: "yueli", add: 1 }, { stress: 3 }],
        },
        fail: {
          text: [
            "你越急越说不完整，最后掏出校园卡才解释清楚。摄影同学删掉误拍照片，你还得等脸上的热度散去。",
          ],
          effects: [{ attr: "renyuan", add: 1 }, { stress: 6 }],
        },
      },
      {
        label: "说明误会后离开",
        sayNo: true,
        ok: {
          text: [
            "你亮出校园卡，道歉后从人群边绕开。外套还是那件外套，只是接下来几天你都打算换件颜色。",
          ],
          effects: [{ stress: -2 }, { attr: "renyuan", add: -1 }],
        },
      },
    ],
  },
];

export default events;
