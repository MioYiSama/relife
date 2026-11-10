import type { EventDef } from "@/game/types";

const events: EventDef[] = [
  {
    id: "daily_campus_parcel_queue",
    kind: "scene",
    pool: "daily",
    title: "快递站的队",
    scene: "gate",
    tags: ["social", "work"],
    when: { stat: "sem", lte: 6 },
    text: [
      "快递站的队从货架排到门外，你排了十分钟，前方才移动一个鞋尖。手机上的取件码有四个，室友又发来三个，说顺路帮忙就好。你看着队尾和快要上课的时间，认真思考「顺路」究竟是一种距离，还是一种友情计量单位。",
    ],
    choices: [
      {
        label: "排完顺便代取",
        check: { attr: "tipo", dc: 30 },
        ok: {
          text: [
            "你抱着纸箱一路快走，赶在铃响前到教室。室友领走包裹，你的手臂还保持着抱箱子的形状。",
          ],
          effects: [{ attr: "tipo", add: 2 }, { npc: "roommates", add: 3 }, { stress: 4 }],
        },
        fail: {
          text: [
            "包裹比想象中重，最下面那箱还是洗衣液。你请室友到门口接应，这趟顺路几乎走成搬家。",
          ],
          effects: [{ npc: "roommates", add: 2 }, { stress: 7 }],
        },
      },
      {
        label: "退队改天再取",
        sayNo: true,
        ok: {
          text: ["你把取件码退回群里，先去上课。新买的鞋暂时还在货架，室友也得自己安排一趟顺路。"],
          effects: [{ stress: -4 }, { npc: "roommate_random", add: -2 }],
        },
      },
    ],
  },
  {
    id: "daily_campus_run_checkin",
    kind: "scene",
    pool: "daily",
    title: "校园跑打卡",
    scene: "playground",
    tags: ["sport", "phone"],
    when: { stat: "sem", lte: 4 },
    text: [
      "校园跑软件说你还差一公里，地图却把定位画在人工湖中央。你明明站在岸边，手机坚持认为你正以每小时两公里游泳。距离本周截止还剩半小时，室友建议换个信号好的方向，食堂的灯则在对面温柔地亮着。",
    ],
    choices: [
      {
        label: "绕外圈补跑",
        check: { attr: "tipo", dc: 35 },
        ok: {
          text: ["定位终于回到陆地，你也跑够了里程。提交页面跳出绿色勾时，晚饭只剩最后一锅粥。"],
          effects: [{ attr: "tipo", add: 3 }, { stress: 4 }],
        },
        fail: {
          text: ["你跑到气喘，软件却只认半程。你保存截图准备申诉，今晚不再为了一个点继续加圈。"],
          effects: [{ attr: "tipo", add: 1 }, { stress: 6 }],
        },
      },
      {
        label: "截图申请补录",
        ok: {
          text: [
            "你坐到路边提交截图，错过了截止前的最后几分钟。申诉还在排队，你先去吃了一顿正常晚饭。",
          ],
          effects: [{ attr: "yueli", add: 1 }, { stress: -3 }, { attr: "tipo", add: -1 }],
        },
      },
    ],
  },
  {
    id: "daily_campus_confession_wall",
    kind: "scene",
    pool: "daily",
    title: "表白墙上出现你",
    scene: "phone",
    tags: ["social", "phone"],
    when: { stat: "sem", gte: 1 },
    text: [
      "室友把一张表白墙截图推到你面前：「求问今天帮忙捡散页的蓝外套同学。」照片只有半个背影，但你书包上的掉色挂件实在好认。评论区已经替你安排好见面地点，你还在回忆，那叠散页到底是课程论文还是外卖菜单。",
    ],
    choices: [
      {
        label: "留言确认身份",
        check: { attr: "renyuan", dc: 38 },
        ok: {
          text: [
            "你留下一句是我，对方先认真道谢，再澄清只是寻找失主。室友的起哄持续到你手机没电。",
          ],
          effects: [{ attr: "renyuan", add: 3 }, { stress: 4 }],
        },
        fail: {
          text: ["你发完才发现还有一位蓝外套同学。评论区开始核对挂件，你用整个午休解释一张背影。"],
          effects: [{ attr: "renyuan", add: 1 }, { stress: 6 }],
        },
      },
      {
        label: "请墙主撤照片",
        sayNo: true,
        ok: {
          text: [
            "墙主撤下背影，改成文字寻人。你没参加评论区的热闹，也错过了一次当面说不用谢的机会。",
          ],
          effects: [{ stress: -4 }, { attr: "renyuan", add: -1 }],
        },
      },
    ],
  },
  {
    id: "daily_campus_broken_bikes",
    kind: "scene",
    pool: "daily",
    title: "共享单车全坏了",
    scene: "gate",
    tags: ["sport", "work"],
    when: { stat: "sem", gte: 1 },
    text: [
      "你扫开第一辆车，车链垂着；第二辆的坐垫会自由旋转；第三辆看着完好，轮胎却软得像没睡醒。面试地点在校园另一端，预约时间还剩十五分钟。导航给出的步行时间恰好也是十五分钟，完全没给你留下喘气的预算。",
    ],
    choices: [
      {
        label: "叫车赶过去",
        cost: 18,
        ok: {
          text: [
            "车停在路口，你赶到时领口还算整齐。面试前喝到一口水，钱包也少了原计划的一顿加餐。",
          ],
          effects: [{ stress: -3 }, { attr: "yueli", add: 1 }],
        },
      },
      {
        label: "快走穿近路",
        check: { attr: "tipo", dc: 42 },
        ok: {
          text: [
            "你穿过两栋楼之间的小路，准点抵达。面试官递来纸巾，你先擦汗，再努力让呼吸跟上自我介绍。",
          ],
          effects: [{ attr: "tipo", add: 2 }, { stress: 4 }],
        },
        fail: {
          text: [
            "近路尽头挂着施工牌。你及时打电话说明迟到，赶到后仍需要几分钟，才能完整说出一句话。",
          ],
          effects: [{ attr: "yueli", add: 1 }, { stress: 8 }],
        },
      },
    ],
  },
  {
    id: "daily_campus_ginkgo_photos",
    kind: "scene",
    pool: "daily",
    title: "银杏大道拍照",
    scene: "gate",
    tags: ["fun", "social"],
    when: {
      any: [
        { stat: "sem", eq: 0 },
        { stat: "sem", eq: 2 },
        { stat: "sem", eq: 4 },
        { stat: "sem", eq: 6 },
      ],
    },
    text: [
      "银杏大道终于黄透，路中央每隔三步就有一个蹲着拍照的人。室友让你帮忙抓拍落叶，连扔五次都像在清理桌面。你的下午本来要交一份作业，但这阵风再吹几天，枝头大概就只剩适合拍建筑的背景了。",
    ],
    choices: [
      {
        label: "留下拍完一组",
        check: { attr: "linggan", dc: 33 },
        ok: {
          text: [
            "第六次落叶刚好遮住半张脸，大家反而最喜欢这张。你存下合照，晚上得少看一集剧来补作业。",
          ],
          effects: [{ attr: "linggan", add: 3 }, { npc: "roommates", add: 3 }, { stress: 3 }],
        },
        fail: {
          text: [
            "你拍出十几张闭眼照，最后靠定时器保住一张合影。笑声是真的，作业还空着半页也是真的。",
          ],
          effects: [{ npc: "roommates", add: 3 }, { stress: 5 }],
        },
      },
      {
        label: "拍一张就回去",
        ok: {
          text: [
            "你匆忙留下一张歪斜的树梢，回去接着写作业。群里的新照片不断弹出，你先把消息静了音。",
          ],
          effects: [{ attr: "xueshi", add: 2 }, { stress: 2 }, { attr: "linggan", add: -1 }],
        },
      },
    ],
  },
  {
    id: "daily_campus_dorm_cat",
    kind: "scene",
    pool: "daily",
    title: "宿管阿姨的猫",
    scene: "dorm",
    tags: ["fun", "social"],
    when: { stat: "sem", lte: 5 },
    text: [
      "宿管阿姨的白猫趴在登记本上，尾巴刚好盖住你的名字。你晚归三分钟，阿姨让你先把名字签了，猫却把笔也压住。门口贴着寻玩具启事，照片里是一条蓝布鱼。你在楼梯拐角见过很像的一团，但上楼又得多走一趟。",
    ],
    choices: [
      {
        label: "上楼找布鱼",
        check: { attr: "linggan", dc: 28 },
        ok: {
          text: [
            "你从花盆后捡回布鱼，白猫终于移开爪子。名字顺利签上，你回寝时热水预约也过了时间。",
          ],
          effects: [{ attr: "renyuan", add: 2 }, { stress: -4 }, { attr: "tipo", add: -1 }],
        },
        fail: {
          text: [
            "那团蓝色其实是清洁布。白猫闻了一下就转身，阿姨另找一页登记，你还是多爬了两趟楼。",
          ],
          effects: [{ attr: "yueli", add: 1 }, { stress: 3 }],
        },
      },
      {
        label: "借张便签登记",
        ok: {
          text: ["阿姨给你一张便签，白猫继续守着登记本。你放弃摸猫的机会，回寝把快冷的面拌匀。"],
          effects: [{ stress: -2 }, { attr: "renyuan", add: -1 }],
        },
      },
    ],
  },
  {
    id: "daily_campus_water_notice",
    kind: "scene",
    pool: "daily",
    title: "停水通知",
    scene: "dorm",
    tags: ["work", "social"],
    when: { stat: "sem", gte: 2 },
    text: [
      "停水通知贴在楼门口，恢复时间写着「视维修进度」。你抱着空水壶回寝，发现室友已经把能装水的容器排成一列，连洗干净的饼干盒都在其中。楼下小卖部还有桶装水，但排队的人正迅速增加，你今晚的安排里并没有搬运项目。",
    ],
    choices: [
      {
        label: "凑钱买桶装水",
        cost: 20,
        ok: {
          text: [
            "你们轮流把水搬上楼，分好饮用和洗漱的份额。生活恢复了基本秩序，零食预算暂时归水管使用。",
          ],
          effects: [{ npc: "roommates", add: 3 }, { stress: -3 }],
        },
      },
      {
        label: "跑远楼接水",
        check: { attr: "tipo", dc: 36 },
        ok: {
          text: [
            "你在远处教学楼接满两壶，回来时手指勒出红印。室友让出桌角放水，你今晚少读了二十页。",
          ],
          effects: [{ attr: "tipo", add: 2 }, { npc: "roommates", add: 2 }, { stress: 4 }],
        },
        fail: {
          text: [
            "教学楼也在排队，你只接到半壶。大家先分着喝，洗衣计划后延，回寝路上又走掉一段晚自习。",
          ],
          effects: [{ npc: "roommates", add: 1 }, { stress: 6 }],
        },
      },
    ],
  },
  {
    id: "daily_campus_night_runners",
    kind: "scene",
    pool: "daily",
    title: "操场的夜跑团",
    scene: "playground",
    night: true,
    tags: ["sport", "social"],
    when: { stat: "sem", gte: 3 },
    text: [
      "你路过操场，一群穿反光背心的人正集合。领跑同学说今天只跑轻松五公里，语气像在说下楼取个快递。队伍末尾举着「能聊天的速度」的小牌子，你听见有人聊晚饭，也有人已经只能点头。跑道外的长椅还空着一个位置。",
    ],
    choices: [
      {
        label: "跟着慢跑两圈",
        check: { attr: "tipo", dc: 45 },
        ok: {
          text: [
            "你跟在队尾跑完两圈，认识了常走这条路线的新朋友。回寝得补洗衣服，今晚的游戏先不登录。",
          ],
          effects: [{ attr: "tipo", add: 3 }, { attr: "renyuan", add: 2 }, { stress: 3 }],
        },
        fail: {
          text: [
            "一圈后你就放慢脚步，领跑同学陪你走到出口。你决定先从短距离开始，不再追那块轻松五公里的牌。",
          ],
          effects: [{ attr: "tipo", add: 1 }, { stress: 4 }],
        },
      },
      {
        label: "沿外圈散步",
        ok: {
          text: ["你沿跑道外慢慢走，听队伍一圈圈经过。没有刷出漂亮的配速，但这会儿也不用赶上谁。"],
          effects: [{ stress: -6 }, { attr: "renyuan", add: -1 }],
        },
      },
    ],
  },
];

export default events;
