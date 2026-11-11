import { BALANCE } from "@/game/balance";
import type { EventDef } from "@/game/types";

const events: EventDef[] = [
  {
    id: "ping_ziheng_alarm",
    kind: "ping",
    pool: "ping",
    title: "周自横",
    speaker: "ziheng",
    when: {
      all: [
        { npc: "ziheng", roommate: true },
        { stat: "sem", lte: 2 },
      ],
    },
    text: ["明早五点半要不要一起？", "我只设了一个闹钟。真的。"],
    choices: [
      {
        label: "叫我一声",
        ok: {
          text: ["你答应试一次，睡前又确认了一遍闹钟。"],
          effects: [{ npc: "ziheng", add: 2 }, { stress: 2 }],
        },
      },
      {
        label: "让我睡吧",
        sayNo: true,
        ok: {
          text: ["你把手机倒扣，清晨的约定暂时不归你管。"],
          effects: [{ npc: "ziheng", add: -1 }, { stress: -3 }],
        },
      },
    ],
  },
  {
    id: "ping_ziheng_print",
    kind: "ping",
    pool: "ping",
    title: "周自横",
    speaker: "ziheng",
    when: {
      all: [
        { npc: "ziheng", roommate: true },
        { stat: "sem", gte: 2, lte: 5 },
      ],
    },
    text: ["打印店还开着。", "你那份复习提纲，要不要一起印？"],
    choices: [
      {
        label: "帮我印一份",
        ok: {
          text: ["你转去打印费，桌上很快多了一叠订好的纸。"],
          effects: [{ money: -8 }, { npc: "ziheng", add: 2 }],
        },
      },
      {
        label: "先看电子版",
        ok: { text: ["你省下打印费，盯着小字又揉了揉眼睛。"], effects: [{ stress: 1 }] },
      },
    ],
  },
  {
    id: "ping_ziheng_stopwatch",
    kind: "ping",
    pool: "ping",
    title: "周自横",
    speaker: "ziheng",
    when: {
      all: [
        { npc: "ziheng", roommate: true },
        { stat: "sem", gte: 5 },
      ],
    },
    text: ["计时器停了半小时。", "我还没做完，你要不要叫我下楼走走？"],
    choices: [
      {
        label: "走，买瓶水",
        ok: {
          text: ["你们绕楼走了一圈，计时器终于没再响。"],
          effects: [{ money: -4 }, { npc: "ziheng", add: 3 }, { stress: -2 }],
        },
      },
      {
        label: "给你留盏灯",
        ok: {
          text: ["你留着桌灯先忙自己的，身后仍有翻页声。"],
          effects: [{ npc: "ziheng", add: 1 }, { stress: 1 }],
        },
      },
    ],
  },
  {
    id: "ping_duoduo_queue",
    kind: "ping",
    pool: "ping",
    title: "许多多",
    speaker: "duoduo",
    when: {
      all: [
        { npc: "duoduo", roommate: true },
        { stat: "sem", lte: 2 },
      ],
    },
    text: ["差一个人。", "只打一局，我把退出键给你看。"],
    choices: [
      {
        label: "拉我进队",
        ok: {
          text: ["你加入队伍，一局结束时热水房已经关门。"],
          effects: [{ npc: "duoduo", add: 3 }, { stress: 2 }],
        },
      },
      {
        label: "今晚不打",
        sayNo: true,
        ok: {
          text: ["你赶在关门前洗完澡，错过了那局的欢呼。"],
          effects: [{ npc: "duoduo", add: -1 }, { stress: -3 }],
        },
      },
    ],
  },
  {
    id: "ping_duoduo_breakfast",
    kind: "ping",
    pool: "ping",
    title: "许多多",
    speaker: "duoduo",
    when: {
      all: [
        { npc: "duoduo", roommate: true },
        { stat: "sem", gte: 2, lte: 5 },
      ],
    },
    text: ["我居然醒着。", "食堂现在卖的是早餐还是夜宵？"],
    choices: [
      {
        label: "走，吃包子",
        ok: {
          text: ["你请了一袋包子，听完一段还没剪好的比赛复盘。"],
          effects: [{ money: -10 }, { npc: "duoduo", add: 3 }],
        },
      },
      {
        label: "快回床上睡",
        ok: {
          text: ["你收到一张枕头照片，这顿早餐留到改天。"],
          effects: [{ npc: "duoduo", add: 1 }, { stress: -1 }],
        },
      },
    ],
  },
  {
    id: "ping_duoduo_replay",
    kind: "ping",
    pool: "ping",
    title: "许多多",
    speaker: "duoduo",
    when: {
      all: [
        { npc: "duoduo", roommate: true },
        { stat: "sem", gte: 5 },
      ],
    },
    text: ["以前的比赛录像翻出来了。", "三分钟，你帮我看看还值不值得留。"],
    choices: [
      {
        label: "发来一起看",
        ok: {
          text: ["你看完又倒回一次，把最漂亮的那段留了下来。"],
          effects: [{ npc: "duoduo", add: 4 }, { stress: 1 }],
        },
      },
      {
        label: "等我忙完看",
        ok: {
          text: ["你先收藏链接，聊天框里的光标停了一会儿。"],
          effects: [{ npc: "duoduo", add: -1 }, { stress: -1 }],
        },
      },
    ],
  },
  {
    id: "ping_xiaoman_hotpot",
    kind: "ping",
    pool: "ping",
    title: "白小满",
    speaker: "xiaoman",
    when: {
      all: [
        { npc: "xiaoman", roommate: true },
        { stat: "sem", lte: 2 },
      ],
    },
    text: ["校门口火锅第二份半价。", "我负责点菜，你负责拦着我。"],
    choices: [
      {
        label: "走，平摊饭钱",
        ok: {
          text: ["你守住了点菜单，没守住最后一盘小酥肉。"],
          effects: [{ money: -45 }, { npc: "xiaoman", add: 3 }, { stress: -2 }],
        },
      },
      {
        label: "今天吃食堂",
        sayNo: true,
        ok: {
          text: ["你拍去食堂餐盘，火锅邀约改成了下次。"],
          effects: [{ npc: "xiaoman", add: -1 }, { stress: -1 }],
        },
      },
    ],
  },
  {
    id: "ping_xiaoman_picture",
    kind: "ping",
    pool: "ping",
    title: "白小满",
    speaker: "xiaoman",
    when: {
      all: [
        { npc: "xiaoman", roommate: true },
        { stat: "sem", gte: 2, lte: 5 },
      ],
    },
    text: ["新头像挑不出来。", "九张里有八张是同一个角度，救救。"],
    choices: [
      {
        label: "发原图我挑",
        ok: {
          text: ["你认真圈出一张，随后又收到另外九张。"],
          effects: [{ npc: "xiaoman", add: 3 }, { stress: 1 }],
        },
      },
      {
        label: "用最糊那张",
        ok: {
          text: ["你们笑了好一会儿，正经的选择依旧没做。"],
          effects: [{ npc: "xiaoman", add: 1 }, { stress: -2 }],
        },
      },
    ],
  },
  {
    id: "ping_xiaoman_gift",
    kind: "ping",
    pool: "ping",
    title: "白小满",
    speaker: "xiaoman",
    when: {
      all: [
        { npc: "xiaoman", roommate: true },
        { stat: "sem", gte: 5 },
      ],
    },
    text: ["这次生日别买贵的了。", "能不能陪我挑一张明信片？"],
    choices: [
      {
        label: "陪你慢慢挑",
        ok: {
          text: ["你陪着翻完一整架卡片，晚饭因此迟了些。"],
          effects: [{ npc: "xiaoman", add: 4 }, { stress: 1 }],
        },
      },
      {
        label: "给你写一张",
        ok: {
          text: ["你买下最朴素的一张，留了半面纸写近况。"],
          effects: [{ money: -6 }, { npc: "xiaoman", add: 2 }],
        },
      },
    ],
  },
  {
    id: "ping_yiwei_window",
    kind: "ping",
    pool: "ping",
    title: "江一苇",
    speaker: "yiwei",
    when: {
      all: [
        { npc: "yiwei", roommate: true },
        { stat: "sem", lte: 2 },
      ],
    },
    text: ["窗外那声鸟叫，好像踩准了拍子。", "你听见没？"],
    choices: [
      {
        label: "开窗听听",
        ok: {
          text: ["你听了半天没等到下一声，倒是吹进一阵凉风。"],
          effects: [{ npc: "yiwei", add: 2 }, { stress: -2 }],
        },
      },
      {
        label: "录下来给我",
        ok: {
          text: ["你收到十秒安静，又花了十秒确认没静音。"],
          effects: [{ npc: "yiwei", add: 1 }, { stress: 1 }],
        },
      },
    ],
  },
  {
    id: "ping_yiwei_demo",
    kind: "ping",
    pool: "ping",
    title: "江一苇",
    speaker: "yiwei",
    when: {
      all: [
        { npc: "yiwei", roommate: true },
        { stat: "sem", gte: 2, lte: 5 },
      ],
    },
    text: ["写了十六秒。", "后面还没想好，先给你听这十六秒。"],
    choices: [
      {
        label: "戴耳机听",
        ok: {
          text: ["你循环听了几遍，把一句具体的喜欢发了过去。"],
          effects: [{ npc: "yiwei", add: 3 }, { stress: 1 }],
        },
      },
      {
        label: "留到睡前听",
        ok: {
          text: ["你把音频收好，眼下先不接这段没写完的旋律。"],
          effects: [{ npc: "yiwei", add: 1 }, { stress: -1 }],
        },
      },
    ],
  },
  {
    id: "ping_yiwei_rooftop",
    kind: "ping",
    pool: "ping",
    title: "江一苇",
    speaker: "yiwei",
    when: {
      all: [
        { npc: "yiwei", roommate: true },
        { stat: "sem", gte: 5 },
      ],
    },
    text: ["天台今晚没风。", "带两杯热的上来，还是我下楼？"],
    choices: [
      {
        label: "带热豆浆来",
        ok: {
          text: ["你端着两杯豆浆上楼，站着看完最后一片晚霞。"],
          effects: [{ money: -8 }, { npc: "yiwei", add: 3 }, { stress: -3 }],
        },
      },
      {
        label: "下楼聊两句",
        ok: {
          text: ["你们在楼梯口聊到灯灭，回去还有一页没写完。"],
          effects: [{ npc: "yiwei", add: 2 }, { stress: 1 }],
        },
      },
    ],
  },
  {
    id: "ping_tangguo_stock",
    kind: "ping",
    pool: "ping",
    title: "唐果",
    speaker: "tangguo",
    when: {
      all: [
        { npc: "tangguo", roommate: true },
        { stat: "sem", lte: 2 },
      ],
    },
    text: ["小卖部补货，原味还是香辣？", "别回随便，上次随便剩了整箱。"],
    choices: [
      {
        label: "订两包原味",
        ok: {
          text: ["你提前付了零食钱，抽屉里多出两包夜宵。"],
          effects: [{ money: -6 }, { npc: "tangguo", add: 2 }],
        },
      },
      {
        label: "这次不买了",
        sayNo: true,
        ok: {
          text: ["你关上购物清单，今晚嘴馋只能去接杯水。"],
          effects: [{ stress: 1 }, { npc: "tangguo", add: -1 }],
        },
      },
    ],
  },
  {
    id: "ping_tangguo_coins",
    kind: "ping",
    pool: "ping",
    title: "唐果",
    speaker: "tangguo",
    when: {
      all: [
        { npc: "tangguo", roommate: true },
        { stat: "sem", gte: 2, lte: 5 },
      ],
    },
    text: ["收款多了两块。", "是不是你的？我已经数第三遍了。"],
    choices: [
      {
        label: "退我就行",
        ok: {
          text: ["你收回两块钱，账本里那条红线终于对平。"],
          effects: [{ money: 2 }, { stress: 1 }],
        },
      },
      {
        label: "抵下次零食",
        ok: {
          text: ["你把两块留作预付，账本又多了一条备注。"],
          effects: [{ npc: "tangguo", add: 2 }, { stress: -1 }],
        },
      },
    ],
  },
  {
    id: "ping_tangguo_boxes",
    kind: "ping",
    pool: "ping",
    title: "唐果",
    speaker: "tangguo",
    when: {
      all: [
        { npc: "tangguo", roommate: true },
        { stat: "sem", gte: 5 },
      ],
    },
    text: ["这批货有点重。", "搭把手？请你吃楼下的烤肠。"],
    choices: [
      {
        label: "给我留一箱",
        ok: {
          text: ["你搬完箱子靠墙歇着，烤肠趁热递到手里。"],
          effects: [{ npc: "tangguo", add: 3 }, { stress: 2 }],
        },
      },
      {
        label: "帮你看会儿摊",
        ok: {
          text: ["你守着收款码等人回来，自己的饭点往后挪了。"],
          effects: [{ npc: "tangguo", add: 2 }, { stress: 1 }],
        },
      },
    ],
  },
  {
    id: "ping_shenmo_socket",
    kind: "ping",
    pool: "ping",
    title: "沈默",
    speaker: "shenmo",
    when: {
      all: [
        { npc: "shenmo", roommate: true },
        { stat: "sem", lte: 2 },
      ],
    },
    text: ["插座修好了。", "你的充电线放回桌上了。"],
    choices: [
      {
        label: "请你喝瓶水",
        ok: {
          text: ["你放下一瓶水，收到一个很小的点头。"],
          effects: [{ money: -3 }, { npc: "shenmo", add: 3 }],
        },
      },
      {
        label: "帮你理好线",
        ok: {
          text: ["你蹲着理完那团线，裤脚沾了一圈灰。"],
          effects: [{ npc: "shenmo", add: 2 }, { stress: 1 }],
        },
      },
    ],
  },
  {
    id: "ping_shenmo_rain",
    kind: "ping",
    pool: "ping",
    title: "沈默",
    speaker: "shenmo",
    when: {
      all: [
        { npc: "shenmo", roommate: true },
        { stat: "sem", gte: 2, lte: 5 },
      ],
    },
    text: ["下雨了。", "你衣服收了，在椅背上。袖口还没干。"],
    choices: [
      {
        label: "谢谢，带饭吗",
        ok: {
          text: ["你多拎了一份晚饭，雨水顺着袋子滴到鞋上。"],
          effects: [{ money: -14 }, { npc: "shenmo", add: 3 }],
        },
      },
      {
        label: "回去请你吃糖",
        ok: {
          text: ["你留出最后一颗薄荷糖，自己没了饭后那一口。"],
          effects: [{ npc: "shenmo", add: 1 }, { stress: -1 }],
        },
      },
    ],
  },
  {
    id: "ping_shenmo_draft",
    kind: "ping",
    pool: "ping",
    title: "沈默",
    speaker: "shenmo",
    when: {
      all: [
        { npc: "shenmo", roommate: true },
        { stat: "sem", gte: 5 },
      ],
    },
    text: ["有一段没发出去的话。", "方便看吗？不急着回。"],
    choices: [
      {
        label: "发来，我在",
        ok: {
          text: ["你逐行看完那段话，放下手头的事慢慢回。"],
          effects: [{ npc: "shenmo", add: 4 }, { stress: 2 }],
        },
      },
      {
        label: "等我十分钟",
        ok: {
          text: ["你先把眼前的事收尾，聊天框安静地等着。"],
          effects: [{ npc: "shenmo", add: 1 }, { stress: -1 }],
        },
      },
    ],
  },
  {
    id: "ping_home_dinner",
    kind: "ping",
    pool: "ping",
    title: "妈",
    sticker: "cooking",
    when: { stat: "sem", lte: 1 },
    text: ["吃了吗？", "别又拿饼干当晚饭。"],
    choices: [
      {
        label: "拍饭给你看",
        ok: {
          text: ["你添了碗热汤拍照，屏幕那边终于不再追问。"],
          effects: [{ money: -4 }, { stress: -3 }],
        },
      },
      {
        label: "等会儿就吃",
        ok: { text: ["你先回完消息，桌上的饼干忽然有点咽不下。"], effects: [{ stress: 1 }] },
      },
    ],
  },
  {
    id: "ping_home_weather",
    kind: "ping",
    pool: "ping",
    title: "爸",
    sticker: "umbrella-with-rain-drops",
    when: { stat: "sem", lte: 2 },
    text: ["天气预报说你那边降温。", "厚外套找得到吧？"],
    choices: [
      {
        label: "找到了，放心",
        ok: { text: ["你翻出箱底的外套，也翻乱了刚收好的衣柜。"], effects: [{ stress: -2 }] },
      },
      {
        label: "给我寄一件",
        ok: {
          text: ["你报完地址，接下来得去快递站排一趟队。"],
          effects: [{ stress: 1 }, { money: 20 }],
        },
      },
    ],
  },
  {
    id: "ping_home_photo",
    kind: "ping",
    pool: "ping",
    title: "家庭群",
    sticker: "house-with-garden",
    when: { stat: "sem", gte: 1, lte: 3 },
    text: ["阳台的花终于开了。", "照片发了六张，最后一张才对上焦。"],
    choices: [
      {
        label: "也拍校园发去",
        ok: {
          text: ["你绕路拍下一树花，家里问这是什么品种。"],
          effects: [
            { stress: -2 },
            {
              when: { stat: "sem", lte: BALANCE.callbacks.setupLastSem.home_photo },
              then: [{ flag: "mark_home_photo" }],
            },
          ],
        },
      },
      {
        label: "回个大拇指",
        ok: { text: ["你很快回完表情，花的照片又悄悄刷上来两张。"], effects: [{ stress: 1 }] },
      },
    ],
  },
  {
    id: "ping_home_parcel",
    kind: "ping",
    pool: "ping",
    title: "妈",
    sticker: "package",
    when: { stat: "sem", gte: 2, lte: 4 },
    text: ["寄了点吃的。", "分给室友尝尝，底下那包是你爱吃的。"],
    choices: [
      {
        label: "分完拍照给你",
        ok: {
          text: ["你挨个分好点心，自己那包也被掰走了一半。"],
          effects: [{ npc: "roommates", add: 2 }, { stress: 1 }],
        },
      },
      {
        label: "先留着慢慢吃",
        ok: { text: ["你收好满满一抽屉点心，暂时没叫醒午睡的人。"], effects: [{ stress: -3 }] },
      },
    ],
  },
  {
    id: "ping_home_transfer",
    kind: "ping",
    pool: "ping",
    title: "爸",
    sticker: "money-with-wings",
    when: { stat: "sem", gte: 3, lte: 5 },
    text: ["给你转了五十，吃顿好的。", "不用省这顿，月底账我自己会算。"],
    choices: [
      {
        label: "收下，谢谢爸",
        ok: {
          text: ["你收下转账，还是点开余额看了好几遍。"],
          effects: [{ money: 50 }, { stress: 2 }],
        },
      },
      {
        label: "退回，够花呢",
        sayNo: true,
        ok: { text: ["你把钱退回去，关掉了刚打开的外卖页面。"], effects: [{ stress: -1 }] },
      },
    ],
  },
  {
    id: "ping_home_visit",
    kind: "ping",
    pool: "ping",
    title: "家庭群",
    sticker: "train",
    when: { stat: "sem", gte: 4, lte: 6 },
    text: ["这次放假回来吗？", "冰箱还空着一层，等你说想吃什么。"],
    choices: [
      {
        label: "查查车票先",
        ok: { text: ["你切去看车次，空着的日期终于有了一点盼头。"], effects: [{ stress: -2 }] },
      },
      {
        label: "这回先不回",
        sayNo: true,
        ok: { text: ["你解释完手头的安排，输入框静了一会儿。"], effects: [{ stress: 2 }] },
      },
    ],
  },
  {
    id: "ping_home_future",
    kind: "ping",
    pool: "ping",
    title: "妈",
    sticker: "mobile-phone",
    when: { stat: "sem", gte: 5, lte: 7 },
    text: ["以后去哪儿，慢慢想。", "我本来想多问两句，又怕你嫌烦。"],
    choices: [
      {
        label: "想听你说说",
        ok: { text: ["你听到一些旧事，也多背上了一点家里的牵挂。"], effects: [{ stress: 2 }] },
      },
      {
        label: "先聊今天吧",
        ok: { text: ["你们改聊晚饭，关于去向的话留在下一次。"], effects: [{ stress: -3 }] },
      },
    ],
  },
  {
    id: "ping_home_boxes",
    kind: "ping",
    pool: "ping",
    title: "爸",
    sticker: "package",
    when: { stat: "sem", gte: 6 },
    text: ["毕业行李多不多？", "拿不下就寄回来，屋里有地方。"],
    choices: [
      {
        label: "先寄一小箱",
        ok: {
          text: ["你封好一箱旧书，桌边空出来的位置有点陌生。"],
          effects: [{ money: -18 }, { stress: -3 }],
        },
      },
      {
        label: "留到最后再收",
        ok: { text: ["你把纸箱折回床底，今晚还像平常一样过。"], effects: [{ stress: 1 }] },
      },
    ],
  },
  {
    id: "ping_class_roster",
    kind: "ping",
    pool: "ping",
    title: "班级群",
    sticker: "speech-balloon",
    when: { stat: "sem", eq: 0 },
    text: ["请把群名片改成姓名。", "目前还有三位叫文件传输助手。"],
    choices: [
      {
        label: "改好回个收到",
        ok: { text: ["你改好名片，接下来被提醒再填一张登记表。"], effects: [{ stress: 1 }] },
      },
      {
        label: "顺手提醒室友",
        ok: {
          text: ["你敲了敲床栏，解释清楚自己不是在催作业。"],
          effects: [{ npc: "roommates", add: 1 }, { stress: 2 }],
        },
      },
    ],
  },
  {
    id: "ping_class_photo",
    kind: "ping",
    pool: "ping",
    title: "班级群",
    sticker: "camera",
    when: { stat: "sem", eq: 1 },
    text: ["班级合照原图发群里了。", "闭眼的同学可以申请重拍头像，合照不行。"],
    choices: [
      {
        label: "存一张原图",
        ok: { text: ["你腾出手机空间存下照片，发现自己只露了半张脸。"], effects: [{ stress: -1 }] },
      },
      {
        label: "帮忙转到宿舍",
        ok: {
          text: ["你转发原图后，收到了三份找脸的请求。"],
          effects: [{ npc: "roommates", add: 1 }, { stress: 1 }],
        },
      },
    ],
  },
  {
    id: "ping_class_receipt",
    kind: "ping",
    pool: "ping",
    title: "班级群",
    sticker: "receipt",
    when: { stat: "sem", eq: 2 },
    text: ["班费账单已上传。", "上次没来的奶茶，每杯退六块。"],
    choices: [
      {
        label: "核对后领退款",
        ok: {
          text: ["你对着长表格找到自己的名字，领回六块钱。"],
          effects: [{ money: 6 }, { stress: 1 }],
        },
      },
      {
        label: "留作下次班费",
        ok: { text: ["你省下核对的工夫，也暂时放弃了这笔退款。"], effects: [{ stress: -1 }] },
      },
    ],
  },
  {
    id: "ping_class_volunteer",
    kind: "ping",
    pool: "ping",
    title: "班级群",
    sticker: "clipboard",
    when: { stat: "sem", eq: 3 },
    text: ["搬班级展板还缺两位。", "不远，主要是板子比电梯门宽。"],
    choices: [
      {
        label: "算我一个",
        ok: {
          text: ["你侧着身扶住展板，一路没敢松开手。"],
          effects: [{ npc: "roommate_random", add: 2 }, { stress: 3 }],
        },
      },
      {
        label: "这次不方便",
        sayNo: true,
        ok: { text: ["你留在座位收尾，没赶上搬完展板后的闲聊。"], effects: [{ stress: -2 }] },
      },
    ],
  },
  {
    id: "ping_class_forms",
    kind: "ping",
    pool: "ping",
    title: "班级群",
    sticker: "memo",
    when: { stat: "sem", eq: 4 },
    text: ["发展意向表今晚截止。", "没想好的先填待定，别复制上一行。"],
    choices: [
      {
        label: "填好现在交",
        ok: { text: ["你把空格逐项填满，待定两个字还是有些扎眼。"], effects: [{ stress: 2 }] },
      },
      {
        label: "问问室友怎么填",
        ok: {
          text: ["你们交换了一轮打算，自己的表仍然摊在桌上。"],
          effects: [{ npc: "roommates", add: 1 }, { stress: 1 }],
        },
      },
    ],
  },
  {
    id: "ping_class_suit",
    kind: "ping",
    pool: "ping",
    title: "班级群",
    sticker: "necktie",
    when: { stat: "sem", eq: 5 },
    text: ["谁有领带可以借一下？", "明天拍证件照，只需要上半身。"],
    choices: [
      {
        label: "帮你问隔壁",
        ok: {
          text: ["你连问两个宿舍，总算借到一条不带花的。"],
          effects: [{ npc: "roommate_random", add: 1 }, { stress: 2 }],
        },
      },
      {
        label: "发租借店地址",
        ok: { text: ["你翻出旧链接发过去，没再跟着等回复。"], effects: [{ stress: -1 }] },
      },
    ],
  },
  {
    id: "ping_class_used_books",
    kind: "ping",
    pool: "ping",
    title: "班级群",
    sticker: "books",
    when: { stat: "sem", eq: 6 },
    text: ["出一摞旧教材，二十全拿走。", "附赠书里忘了夹在哪页的饭卡套。"],
    choices: [
      {
        label: "收来补缺的书",
        ok: {
          text: ["你抱回一摞书，书架终于齐了，桌面却没位置了。"],
          effects: [{ money: -20 }, { stress: -2 }],
        },
      },
      {
        label: "转给需要的人",
        ok: { text: ["你转完链接，错过了里面那本一直想找的旧版。"], effects: [{ stress: 1 }] },
      },
    ],
  },
  {
    id: "ping_class_backup",
    kind: "ping",
    pool: "ping",
    title: "班级群",
    sticker: "floppy-disk",
    when: { stat: "sem", eq: 7 },
    text: ["班级相册快到期了，记得备份。", "群先不解散，以后换号说一声。"],
    choices: [
      {
        label: "下载整个相册",
        ok: { text: ["你守着进度条，旧照片让今晚的打包慢了下来。"], effects: [{ stress: 2 }] },
      },
      {
        label: "先留一张合照",
        ok: { text: ["你只留了最早那张，剩下的照片暂时不敢点开。"], effects: [{ stress: -2 }] },
      },
    ],
  },
  {
    id: "ping_xinghe_page",
    kind: "ping",
    pool: "ping",
    title: "顾星河",
    speaker: "xinghe",
    when: {
      all: [
        { npc: "xinghe", met: true },
        { stat: "sem", lte: 2 },
      ],
    },
    text: ["你问的那句话在第七十三页。", "我也找了好久。"],
    choices: [
      {
        label: "拍给我看看",
        ok: {
          text: ["你看着照片抄下那句话，忘了刚才要查的题。"],
          effects: [{ npc: "xinghe", add: 3 }, { stress: 1 }],
        },
      },
      {
        label: "明天自己去翻",
        ok: {
          text: ["你记好页码，没再延长今晚这几句对话。"],
          effects: [{ npc: "xinghe", add: 1 }, { stress: -1 }],
        },
      },
    ],
  },
  {
    id: "ping_xinghe_scarf",
    kind: "ping",
    pool: "ping",
    title: "顾星河",
    speaker: "xinghe",
    when: {
      all: [
        { npc: "xinghe", met: true },
        { stat: "sem", gte: 2, lte: 5 },
      ],
    },
    text: ["出门才发现风很大。", "你的围巾是不是还在图书馆椅背上？"],
    choices: [
      {
        label: "我去拿，等我",
        ok: {
          text: ["你折回图书馆，门口多站着一个替你挡风的人。"],
          effects: [{ npc: "xinghe", add: 3 }, { stress: 1 }],
        },
      },
      {
        label: "帮我先收着",
        ok: {
          text: ["你少跑了一趟，围巾的归还又留下一次见面的理由。"],
          effects: [{ npc: "xinghe", add: 1 }, { stress: -1 }],
        },
      },
    ],
  },
  {
    id: "ping_xinghe_last_page",
    kind: "ping",
    pool: "ping",
    title: "顾星河",
    speaker: "xinghe",
    when: {
      all: [
        { npc: "xinghe", met: true },
        { stat: "sem", gte: 5 },
      ],
    },
    text: ["那本书看完了。", "结尾有点舍不得，想找你说两句。"],
    choices: [
      {
        label: "我打给你吧",
        ok: {
          text: ["你们从结尾聊回第一页，桌上的待办少做了一项。"],
          effects: [{ npc: "xinghe", add: 4 }, { stress: 2 }],
        },
      },
      {
        label: "留着见面说",
        ok: {
          text: ["你把话留到下次见面，今晚先各自合上书。"],
          effects: [{ npc: "xinghe", add: 2 }, { stress: -1 }],
        },
      },
    ],
  },
  {
    id: "ping_xiazhi_tape",
    kind: "ping",
    pool: "ping",
    title: "夏栀",
    speaker: "xiazhi",
    when: {
      all: [
        { npc: "xiazhi", met: true },
        { stat: "sem", lte: 2 },
      ],
    },
    text: ["活动室胶带又失踪了。", "你经过文具店吗？带一卷，报销！"],
    choices: [
      {
        label: "带两卷过去",
        ok: {
          text: ["你多买一卷留下备用，到了又顺手帮忙贴好海报。"],
          effects: [{ money: -4 }, { npc: "xiazhi", add: 3 }],
        },
      },
      {
        label: "发你店铺位置",
        ok: {
          text: ["你标好最近的店，守住了原本留给自己的下午。"],
          effects: [{ npc: "xiazhi", add: -1 }, { stress: -2 }],
        },
      },
    ],
  },
  {
    id: "ping_xiazhi_lights",
    kind: "ping",
    pool: "ping",
    title: "夏栀",
    speaker: "xiazhi",
    when: {
      all: [
        { npc: "xiazhi", met: true },
        { stat: "sem", gte: 2, lte: 5 },
      ],
    },
    text: ["散场了，灯还没关。", "我在等最后一个人走，忽然有点饿。"],
    choices: [
      {
        label: "带份关东煮来",
        ok: {
          text: ["你提着热汤赶到门口，最后一盏灯也终于关了。"],
          effects: [{ money: -16 }, { npc: "xiazhi", add: 4 }, { stress: -1 }],
        },
      },
      {
        label: "陪你聊到关灯",
        ok: {
          text: ["你隔着手机陪着数灯，自己的晚饭也凉了一点。"],
          effects: [{ npc: "xiazhi", add: 2 }, { stress: 1 }],
        },
      },
    ],
  },
  {
    id: "ping_xiazhi_calendar",
    kind: "ping",
    pool: "ping",
    title: "夏栀",
    speaker: "xiazhi",
    when: {
      all: [
        { npc: "xiazhi", met: true },
        { stat: "sem", gte: 5 },
      ],
    },
    text: ["难得有个没画满的周末。", "想留半天给你，有空吗？"],
    choices: [
      {
        label: "有空，去走走",
        ok: {
          text: ["你划掉半天安排，开始认真盼着这个周末。"],
          effects: [{ npc: "xiazhi", add: 4 }, { stress: 2 }],
        },
      },
      {
        label: "改天约，我记着",
        ok: {
          text: ["你保留原本的安排，也把那半天郑重记进日历。"],
          effects: [{ npc: "xiazhi", add: -1 }, { stress: -2 }],
        },
      },
    ],
  },
  {
    id: "ping_promise_sport",
    kind: "ping",
    pool: "ping",
    title: "周自横",
    speaker: "ziheng",
    sticker: "running-shoe",
    tags: ["sport"],
    when: {
      all: [
        { stat: "turn", lte: 1 },
        { not: { flag: "promise_active" } },
        { npc: "ziheng", roommate: true },
      ],
    },
    text: [
      "你收到周自横发来的跑道照片，镜头边上露出半只鞋，鞋带还没系好。",
      "消息接着弹出来：“下周一起动一动？不测配速，也不算圈数。你肯来，我就把那个一直报成绩的手表留在宿舍。”",
    ],
    choices: [
      {
        label: "约好下周运动",
        when: { all: [{ stat: "turn", lte: 1 }, { not: { flag: "promise_active" } }] },
        ok: {
          text: ["你回了一个好字，把运动鞋从床底拖出来。下周的课表还没排，这件事先记下。"],
          effects: [{ promise: "sport", npc: "ziheng" }],
        },
      },
      {
        label: "留着自己安排",
        sayNo: true,
        ok: {
          text: ["你说下周想自己安排，周自横收回了组队邀请。那张跑道照片仍留在聊天里。"],
          effects: [],
        },
      },
    ],
  },
  {
    id: "ping_promise_eat",
    kind: "ping",
    pool: "ping",
    title: "白小满",
    speaker: "xiaoman",
    sticker: "cooked-rice",
    tags: ["eat"],
    when: {
      all: [
        { stat: "turn", lte: 1 },
        { not: { flag: "promise_active" } },
        { npc: "xiaoman", roommate: true },
      ],
    },
    text: [
      "你正准备关掉手机，白小满发来一张食堂菜单，三号窗口被圈了两遍。",
      "消息里说新来的师傅终于不把土豆炒成薯片，下周想找你一起吃顿饭。你放大照片，看见菜单底下还写着“售完不补”。",
    ],
    choices: [
      {
        label: "约好下周吃饭",
        when: { all: [{ stat: "turn", lte: 1 }, { not: { flag: "promise_active" } }] },
        ok: {
          text: ["你答应下周一起吃饭，顺手存下菜单。白小满回了个空餐盘，说已经开始等了。"],
          effects: [{ promise: "eat", npc: "xiaoman" }],
        },
      },
      {
        label: "先别替我占座",
        sayNo: true,
        ok: {
          text: ["你说先别替自己占座，下周的饭点还没定。白小满把圈好的菜单留给你参考。"],
          effects: [],
        },
      },
    ],
  },
  {
    id: "ping_promise_study",
    kind: "ping",
    pool: "ping",
    title: "周自横",
    speaker: "ziheng",
    sticker: "books",
    tags: ["study"],
    when: {
      all: [
        { stat: "turn", lte: 1 },
        { not: { flag: "promise_active" } },
        { npc: "ziheng", roommate: true },
      ],
    },
    text: [
      "你收到周自横拍来的复习提纲，第一页只有标题，第二页已经写满。消息说下周想约你一起自习，谁先看懂就给对方讲一遍。",
      "你往后翻了翻，发现最后还留着一整页空白，页眉写着“不会的”。",
    ],
    choices: [
      {
        label: "约好下周自习",
        when: { all: [{ stat: "turn", lte: 1 }, { not: { flag: "promise_active" } }] },
        ok: {
          text: ["你答应一起看书，把提纲存进学习文件夹。那一页不会的题，下周再慢慢填。"],
          effects: [{ promise: "study", npc: "ziheng" }],
        },
      },
      {
        label: "按自己的进度来",
        sayNo: true,
        ok: {
          text: ["你说想先按自己的进度复习，周自横把空白提纲也发过来。下周各自找座位。"],
          effects: [],
        },
      },
    ],
  },
  {
    id: "ping_promise_game",
    kind: "ping",
    pool: "ping",
    title: "许多多",
    speaker: "duoduo",
    sticker: "video-game",
    tags: ["game"],
    when: {
      all: [
        { stat: "turn", lte: 1 },
        { not: { flag: "promise_active" } },
        { npc: "duoduo", roommate: true },
      ],
    },
    text: [
      "你点开许多多的消息，先看见一张灰掉的组队界面。今晚已经散场，许多多想把下一局放到下周，还特地补了一句不用打排位。",
      "你盯着截图，发现队伍备注已经从“必胜”改成了“来个人就行”。",
    ],
    choices: [
      {
        label: "约好下周开黑",
        when: { all: [{ stat: "turn", lte: 1 }, { not: { flag: "promise_active" } }] },
        ok: {
          text: ["你答应下周一起玩，许多多给你留了个队伍位置。今晚的电脑先不用打开。"],
          effects: [{ promise: "game", npc: "duoduo" }],
        },
      },
      {
        label: "留出别的安排",
        sayNo: true,
        ok: {
          text: ["你说下周先不组队，许多多把位置重新开放。你关掉截图，课表上仍留着空格。"],
          effects: [],
        },
      },
    ],
  },
  {
    id: "ping_promise_social",
    kind: "ping",
    pool: "ping",
    title: "白小满",
    speaker: "xiaoman",
    sticker: "shopping-bags",
    tags: ["social"],
    when: {
      all: [
        { stat: "turn", lte: 1 },
        { not: { flag: "promise_active" } },
        { npc: "xiaoman", roommate: true },
      ],
    },
    text: [
      "你收到白小满发来的问号，后面跟着一张空白行程表。下周想约你一起出去逛逛，不赶打卡，也不用帮忙凑饭局。",
      "你正想问去哪，下一条消息已经到：“地点可以慢慢挑，先问你愿不愿意来。”",
    ],
    choices: [
      {
        label: "约好下周碰面",
        when: { all: [{ stat: "turn", lte: 1 }, { not: { flag: "promise_active" } }] },
        ok: {
          text: ["你答应下周见面，地点暂时还空着。白小满在行程表上先写下了你的名字。"],
          effects: [{ promise: "social", npc: "xiaoman" }],
        },
      },
      {
        label: "这次先不约",
        sayNo: true,
        ok: {
          text: ["你说这次先不约，白小满把行程表收起来。下周想见谁、想去哪，你再自己决定。"],
          effects: [],
        },
      },
    ],
  },
  {
    id: "ping_promise_fun",
    kind: "ping",
    pool: "ping",
    title: "江一苇",
    speaker: "yiwei",
    sticker: "shopping-bags",
    tags: ["fun"],
    when: {
      all: [
        { stat: "turn", lte: 1 },
        { not: { flag: "promise_active" } },
        { npc: "yiwei", roommate: true },
      ],
    },
    text: [
      "你收到江一苇拍来的街边橱窗，玻璃上映着一截琴包。下周想找你出去逛一会儿，不排练，也不讨论演出。",
      "你把照片往旁边划，第二张是隔壁店的打折牌，才明白这趟出门大概也不会空着手回来。",
    ],
    choices: [
      {
        label: "约好下周逛逛",
        when: { all: [{ stat: "turn", lte: 1 }, { not: { flag: "promise_active" } }] },
        ok: {
          text: ["你答应下周一起出去逛，先把店铺照片存好。江一苇说琴包这回就留在宿舍。"],
          effects: [{ promise: "fun", npc: "yiwei" }],
        },
      },
      {
        label: "留在学校忙别的",
        sayNo: true,
        ok: {
          text: ["你说下周想留在学校，江一苇把店铺地址发来。逛街这件事，暂时不算进安排。"],
          effects: [],
        },
      },
    ],
  },
  {
    id: "ping_promise_rest",
    kind: "ping",
    pool: "ping",
    title: "沈默",
    speaker: "shenmo",
    sticker: "bed",
    tags: ["rest"],
    when: {
      all: [
        { stat: "turn", lte: 1 },
        { not: { flag: "promise_active" } },
        { npc: "shenmo", roommate: true },
      ],
    },
    text: [
      "你收到沈默发来的一张枕头照片，边上压着摊开的笔记。消息只有几行：下周找个空当一起歇歇，不带题，也不比谁先睡着。",
      "你把照片放大，发现笔记角上贴着便签，提醒沈默记得把闹钟关掉。",
    ],
    choices: [
      {
        label: "约好下周休息",
        when: { all: [{ stat: "turn", lte: 1 }, { not: { flag: "promise_active" } }] },
        ok: {
          text: ["你答应下周留点时间休息，把消息标成未读。空下来的那段时间，不必急着填满。"],
          effects: [{ promise: "rest", npc: "shenmo" }],
        },
      },
      {
        label: "先按自己的节奏",
        sayNo: true,
        ok: {
          text: ["你说想先按自己的节奏来，沈默回了一个点头。下周的闹钟，还是由你自己决定。"],
          effects: [],
        },
      },
    ],
  },
];

export default events;
