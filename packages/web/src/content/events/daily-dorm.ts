import type { EventDef } from "@/game/types";

const events: EventDef[] = [
  {
    id: "daily_dorm_aircon",
    kind: "scene",
    pool: "daily",
    title: "空调遥控器在谁手里",
    scene: "dorm",
    tags: ["rest", "social"],
    when: { stat: "sem", gte: 0, lte: 3 },
    text: [
      "你刚把薄被盖好，空调又响了一声。{r1}裹着外套喊冷，{r2}拿着扇子喊热，{r3}建议把遥控器锁进抽屉。显示屏上的二十二度像一道抢答题，明早四个人还得一起起床。",
    ],
    choices: [
      {
        label: "定个轮值表",
        check: { attr: "renyuan", dc: 35 },
        ok: {
          text: ["你们约好睡前调温、半夜不动。讨论耗掉半小时，总算不用在被窝里听遥控器响。"],
          effects: [{ stress: 3 }, { npc: "roommates", add: 2 }, { attr: "renyuan", add: 2 }],
        },
        fail: {
          text: ["温度表写了半页，分歧只从度数变成了时段。你先让出遥控器，脑袋仍然热着。"],
          effects: [{ stress: 5 }, { npc: "roommates", add: -1 }],
        },
      },
      {
        label: "买条厚毯子",
        cost: 80,
        ok: {
          text: ["你把毯子铺好，暂时退出温度辩论。床下还在讨论，至少这一侧终于睡得暖和。"],
          effects: [{ stress: -5 }, { npc: "roommates", add: -1 }],
        },
      },
    ],
  },
  {
    id: "daily_dorm_loudspeaker",
    kind: "scene",
    pool: "daily",
    title: "凌晨三点的外放",
    scene: "dorm",
    night: true,
    tags: ["rest"],
    when: { stat: "sem", gte: 0, lte: 5 },
    text: [
      "你被一段重复三遍的短视频配乐叫醒，手机上的时间是三点零七。{r1}的床帘还亮着，{r2}翻了个身，{r3}把枕头扣在脸上。耳机盒就摆在桌角，距离声源只有一只胳膊那么远。",
    ],
    choices: [
      {
        label: "请把耳机戴上",
        sayNo: true,
        check: { attr: "renyuan", dc: 38 },
        ok: {
          text: ["你把话说清楚，声音终于停了。解释花掉一点睡意，明晚的安静倒是有了着落。"],
          effects: [{ stress: 2 }, { npc: "roommates", add: 2 }],
        },
        fail: {
          text: ["床帘里回了一句知道了，音量却只降一格。你又提醒一次，气氛和睡意一起僵住。"],
          effects: [{ stress: 6 }, { npc: "roommates", add: -2 }],
        },
      },
      {
        label: "戴耳塞继续睡",
        cost: 15,
        ok: {
          text: ["泡棉耳塞挡住了配乐，也没挡住心里的嘀咕。你先保住今晚，约定只能改天再谈。"],
          effects: [{ stress: -3 }, { npc: "roommates", add: -1 }],
        },
      },
    ],
  },
  {
    id: "daily_dorm_takeout",
    kind: "scene",
    pool: "daily",
    title: "消失的外卖",
    scene: "dorm",
    tags: ["eat", "social"],
    when: { stat: "sem", gte: 0, lte: 3 },
    text: [
      "你下楼绕了两遍，外卖架上只剩一袋没人认领的香菜。{r1}举着取餐截图，{r2}说刚才见过同款包装，{r3}已经在群里发出询问。你的饭还没找到，晚课的提醒先响了起来。",
    ],
    choices: [
      {
        label: "帮忙查取餐码",
        check: { attr: "yueli", dc: 35 },
        ok: {
          text: ["你对上袋子尾号，发现饭送到了隔壁楼。来回跑得满头汗，带回四份还温着的晚餐。"],
          effects: [{ stress: 4 }, { attr: "yueli", add: 2 }, { npc: "roommates", add: 2 }],
        },
        fail: {
          text: ["取餐照片模糊得像隔着锅气，查完还是没线索。你陪着联系商家，晚课只能赶着跑。"],
          effects: [{ stress: 5 }, { npc: "roommates", add: 1 }],
        },
      },
      {
        label: "先买面包垫肚子",
        cost: 20,
        ok: {
          text: ["你拎回一袋面包放在桌上，先让空肚子有个交代。外卖的退款还得等消息。"],
          effects: [{ stress: -2 }, { npc: "roommates", add: 1 }],
        },
      },
    ],
  },
  {
    id: "daily_dorm_ricecooker",
    kind: "scene",
    pool: "daily",
    title: "电饭锅该放哪",
    scene: "dorm",
    tags: ["rest", "social"],
    when: { stat: "sem", gte: 0, lte: 2 },
    text: [
      "你看到查寝通知时，桌上的小电饭锅刚刚跳到保温。{r1}提议塞进柜子，{r2}抱着还烫的内胆，{r3}正翻宿舍用电规定。楼道里的脚步越来越近，锅里的粥倒是不紧不慢地冒着泡。",
    ],
    choices: [
      {
        label: "断电说明情况",
        check: { attr: "renyuan", dc: 40 },
        ok: {
          text: ["你们拔掉插头，约好送回家。登记和说明占掉整个晚上，至少不用再围着插座提心吊胆。"],
          effects: [{ stress: 4 }, { npc: "roommates", add: 2 }, { attr: "yueli", add: 1 }],
        },
        fail: {
          text: ["你解释到一半，保温灯还亮着。补写检查花去不少时间，四个人重新核对了用电规定。"],
          effects: [{ stress: 8 }, { npc: "roommates", add: -1 }],
        },
      },
      {
        label: "送去寄存点",
        cost: 30,
        ok: {
          text: ["你们把锅擦净送走，粥分在四只碗里。折腾一圈才吃上，晚上的自习计划也泡了汤。"],
          effects: [{ stress: 2 }, { npc: "roommates", add: 2 }],
        },
      },
    ],
  },
  {
    id: "daily_dorm_cleaning",
    kind: "scene",
    pool: "daily",
    title: "卫生检查前夜",
    scene: "dorm",
    tags: ["rest", "social"],
    when: { stat: "sem", gte: 1, lte: 4 },
    text: [
      "你推开门，发现地上多了一条由快递箱组成的走廊。明早卫生检查，{r1}找不到扫把，{r2}坚持纸箱还有用，{r3}举起一只不知属于谁的袜子。门后那张值日表，日期还停在开学第一周。",
    ],
    choices: [
      {
        label: "分区一起收拾",
        check: { attr: "renyuan", dc: 42 },
        ok: {
          text: ["你们按区域动手，连床底都露出了本来的颜色。忙完腰有点酸，值日表也终于换了日期。"],
          effects: [{ stress: 4 }, { attr: "tipo", add: 1 }, { npc: "roommates", add: 3 }],
        },
        fail: {
          text: ["分工很快变成寻找物主大会。你扫完自己的区域，又陪着清到熄灯，书一页没翻。"],
          effects: [{ stress: 7 }, { npc: "roommates", add: 1 }],
        },
      },
      {
        label: "买工具先清门口",
        cost: 45,
        ok: {
          text: ["你拎回垃圾袋和清洁剂，先救出门口。检查大概能过，床底的旧账仍留在值日表上。"],
          effects: [{ stress: -2 }, { npc: "roommates", add: 1 }],
        },
      },
    ],
  },
  {
    id: "daily_dorm_guest",
    kind: "scene",
    pool: "daily",
    title: "室友的对象来了",
    scene: "dorm",
    tags: ["social", "rest"],
    when: { stat: "sem", gte: 2, lte: 6 },
    text: [
      "你穿着睡衣端着脸盆回来，迎面撞上{r1}带来的对象。{r2}把椅子上的衣服抱成一团，{r3}悄悄给你发消息：今晚还自习吗？客人笑着打招呼，桌上已经摆好四杯奶茶，却没人提过要来访。",
    ],
    choices: [
      {
        label: "约定来访时间",
        sayNo: true,
        check: { attr: "renyuan", dc: 48 },
        ok: {
          text: [
            "你招呼完客人，再把提前通知的事说清。开口有点难为情，往后的私人时间总算有了边界。",
          ],
          effects: [{ stress: 3 }, { npc: "roommates", add: 2 }, { attr: "renyuan", add: 2 }],
        },
        fail: {
          text: [
            "话赶在客人落座前说出口，场面有些冷。你又解释一遍，约定留下了，尴尬也没有立刻散。",
          ],
          effects: [{ stress: 6 }, { npc: "roommates", add: -2 }],
        },
      },
      {
        label: "去咖啡店自习",
        cost: 35,
        ok: {
          text: ["你换好衣服抱书出门，买杯咖啡换到安静座位。今晚让出了空间，下次仍得认真谈一次。"],
          effects: [{ stress: -3 }, { attr: "xueshi", add: 1 }, { npc: "roommates", add: -1 }],
        },
      },
    ],
  },
  {
    id: "daily_dorm_groupname",
    kind: "scene",
    pool: "daily",
    title: "宿舍群第七次改名",
    scene: "dorm",
    tags: ["social", "fun"],
    when: { stat: "sem", gte: 0, lte: 2 },
    text: [
      "你正找班群文件，宿舍群又换了头像。{r1}改成早睡互助会，{r2}改成明天一定早睡，{r3}直接上传了四点钟的截图。新消息刷得比课件快，群投票还郑重列了一项：禁止群主继续改名。",
    ],
    choices: [
      {
        label: "画张合照当头像",
        check: { attr: "linggan", dc: 35 },
        ok: {
          text: ["你画出四颗顶着乱发的脑袋，群名终于稳定下来。改图耗去一晚，大家倒是都存了原图。"],
          effects: [{ stress: 3 }, { attr: "linggan", add: 2 }, { npc: "roommates", add: 2 }],
        },
        fail: {
          text: ["你画的头像被认成了四只土豆，群名立刻跟着换了。作业没写多少，笑声倒是传到楼道。"],
          effects: [{ stress: 2 }, { npc: "roommates", add: 1 }, { attr: "xueshi", add: -1 }],
        },
      },
      {
        label: "关提醒赶作业",
        sayNo: true,
        when: { attr: "xueshi", gte: 10 },
        ok: {
          text: ["你把群设成免打扰，写完作业才看见投票。今晚的玩笑少参与一轮，笔记总算补齐。"],
          effects: [{ stress: 2 }, { attr: "xueshi", add: 2 }, { npc: "roommates", add: -1 }],
        },
      },
    ],
  },
  {
    id: "daily_dorm_midnightsnack",
    kind: "scene",
    pool: "daily",
    title: "半夜集体饿了",
    scene: "dorm",
    night: true,
    tags: ["eat", "social"],
    when: { stat: "sem", gte: 1, lte: 7 },
    text: [
      "你刚合上书，{r1}的肚子响了一声。{r2}从床帘里探头，问有没有泡面，{r3}已经开始搜索还在营业的店。四个人对着手机研究配送范围，像在做一道没有标准答案、但越来越饿的地理题。",
    ],
    choices: [
      {
        label: "凑单买点夜宵",
        cost: 45,
        ok: {
          text: ["你们分着吃完一袋热馄饨，又一起擦桌收袋。胃里暖和了，明早的闹钟可不会晚响。"],
          effects: [{ stress: -5 }, { attr: "tipo", add: -1 }, { npc: "roommates", add: 2 }],
        },
      },
      {
        label: "翻箱找存粮",
        check: { attr: "yueli", dc: 40 },
        ok: {
          text: ["你找出还没过期的饼干和燕麦，刚好分成四份。省下配送费，也把明天的早餐提前吃光。"],
          effects: [{ stress: -3 }, { npc: "roommates", add: 2 }, { money: -12 }],
        },
        fail: {
          text: ["存粮只剩一包调料和两根吸管。你们看着空抽屉笑了一阵，最后还是饿着躺回床上。"],
          effects: [{ stress: 3 }, { npc: "roommates", add: 1 }],
        },
      },
    ],
  },
  {
    id: "daily_dorm_sleepwalking",
    kind: "scene",
    pool: "daily",
    title: "半夜有人走来走去",
    scene: "dorm",
    night: true,
    tags: ["rest", "social"],
    when: { stat: "sem", gte: 2, lte: 5 },
    text: [
      "你半夜听见椅子轻响，{r1}闭着眼站在桌边，像在找一本不存在的书。{r2}被动静惊醒，{r3}压低声音说，最近已经有两回了。白天还被当作梦游笑话的事，此刻让你们都没了开玩笑的心思。",
    ],
    choices: [
      {
        label: "陪着预约校医院",
        cost: 30,
        ok: {
          text: ["你们先清开通道，天亮后陪着咨询医生。来回占去休息时间，担忧终于有地方说清楚。"],
          effects: [{ stress: 4 }, { npc: "roommates", add: 3 }, { attr: "yueli", add: 1 }],
        },
      },
      {
        label: "先商量作息调整",
        check: { attr: "renyuan", dc: 48 },
        ok: {
          text: ["你们约好早点熄灯，记下情况再咨询校医院。守着聊到天亮，今天的困意得一起扛。"],
          effects: [{ stress: 5 }, { npc: "roommates", add: 2 }],
        },
        fail: {
          text: ["你说得太急，担心听起来像埋怨。道过歉后大家仍约好咨询，只是这一夜没能再睡踏实。"],
          effects: [{ stress: 7 }, { npc: "roommates", add: -1 }],
        },
      },
    ],
  },
  {
    id: "daily_dorm_offline",
    kind: "scene",
    pool: "daily",
    title: "断网的周末",
    scene: "dorm",
    tags: ["game", "social"],
    when: { stat: "sem", gte: 3, lte: 7 },
    text: [
      "你们刚开好房间，校园网就断了。{r1}盯着重连按钮，{r2}把路由器拔插三次，{r3}从柜顶翻出一副缺了说明书的桌游。窗外下着小雨，离网络维修完成还剩一个写着预计二字的下午。",
    ],
    choices: [
      {
        label: "现编规则玩桌游",
        check: { attr: "linggan", dc: 50 },
        ok: {
          text: ["你们边玩边补规则，谁赢谁负责解释下一条。下午笑得嗓子疼，原定的复习只能往后挪。"],
          effects: [{ stress: -6 }, { attr: "xueshi", add: -1 }, { npc: "roommates", add: 2 }],
        },
        fail: {
          text: ["规则编到第五条就互相打架，牌局变成辩论赛。雨停了也没分出胜负，复习仍然没开始。"],
          effects: [{ stress: 4 }, { npc: "roommates", add: 1 }],
        },
      },
      {
        label: "开热点继续联机",
        cost: 30,
        ok: {
          text: ["你买了流量包，手机烫得像暖手宝。游戏总算连上，延迟和账单都由这一局记住了。"],
          effects: [{ stress: -4 }, { npc: "roommates", add: 1 }],
        },
      },
    ],
  },
  {
    id: "daily_dorm_electricity",
    kind: "scene",
    pool: "daily",
    title: "电费该怎么分",
    scene: "dorm",
    tags: ["social"],
    when: { stat: "sem", gte: 4, lte: 7 },
    text: [
      "你把电费截图发进群，数字比上个月又多了一截。{r1}最近常住实验室，{r2}的电脑几乎没关过，{r3}问空调费算不算公共支出。四个人都打开计算器，屏幕上却没有出现同一个答案。",
    ],
    choices: [
      {
        label: "对账再定分法",
        check: { attr: "yueli", dc: 55 },
        ok: {
          text: ["你们区分公共和额外用电，再把约定记在群里。对账费神，往后至少不必每月重吵一遍。"],
          effects: [
            { stress: 4 },
            { money: -60 },
            { npc: "roommates", add: 2 },
            { attr: "yueli", add: 2 },
          ],
        },
        fail: {
          text: ["插座没装分表，怎么算都差一段。你先交自己的份额，剩下的争议还得找时间接着谈。"],
          effects: [{ stress: 6 }, { money: -60 }, { npc: "roommates", add: -1 }],
        },
      },
      {
        label: "先垫上这次差额",
        cost: 120,
        ok: {
          text: [
            "你把余额充好，宿舍暂时没有停电风险。大家答应下月细算，你也记下这笔不能总垫的账。",
          ],
          effects: [{ stress: -2 }, { npc: "roommates", add: 1 }],
        },
      },
    ],
  },
  {
    id: "daily_dorm_curtains",
    kind: "scene",
    pool: "daily",
    title: "床帘战争",
    scene: "dorm",
    tags: ["rest", "social"],
    when: { stat: "sem", gte: 5, lte: 7 },
    text: [
      "你坐在桌前改材料，{r1}的新床帘把走道挡去一半。{r2}说这样晾衣服不方便，{r3}却觉得有一小块不被打扰的地方挺好。四张床早就住熟了，关于公共空间的边界，今晚又得重新量一次。",
    ],
    choices: [
      {
        label: "一起挪好帘子",
        check: { attr: "renyuan", dc: 58 },
        ok: {
          text: [
            "你们搬开挂钩，留出走道，也保留各自的遮挡。折腾到材料没改完，床边终于不用侧身过。",
          ],
          effects: [{ stress: 4 }, { npc: "roommates", add: 3 }, { attr: "renyuan", add: 1 }],
        },
        fail: {
          text: ["你刚碰挂钩就碰散了一排夹子。收拾完仍没谈拢，只能先画下位置，改天再挪。"],
          effects: [{ stress: 6 }, { npc: "roommates", add: -1 }],
        },
      },
      {
        label: "买个共用晾衣架",
        cost: 85,
        ok: {
          text: ["你把晾衣架放到窗边，先解开衣服与床帘的纠缠。走道宽了一点，桌边却又挤了一点。"],
          effects: [{ stress: -3 }, { npc: "roommates", add: 1 }],
        },
      },
    ],
  },
];

export default events;
