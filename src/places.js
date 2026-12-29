// Building use is inferred for old maps. An explicit choice wins over a name match.
const BUILDING_CATEGORY_RULES = {
  basketball: {
    label:"篮球场",match:/篮球|basketball/i,rooms:["篮球场","场边长椅","看台"],
    name:"乔乔",role:"校篮球队队长",item:"球衣号码布",hint:"右侧半场",
    detail:"爱投三分。球袋里总装着一支笔，打完球就往战术板上画队友的表情。",greeting:"接住！场地刚空出来，投一个试试？",
    story:"昨天我投了个空心，场边居然有人给我鼓掌。回头一看，是食堂阿姨在拍围裙上的面粉。",
    note:"背面写着「来就有你的位置」。最后还画了一只歪歪扭扭的篮球。"
  },
  badminton: {
    label:"羽毛球场",match:/羽毛球|badminton/i,rooms:["羽毛球场","场边长椅","休息区"],
    name:"小羽",role:"羽球社搭档",item:"双打小抄",hint:"靠门的一片场",
    detail:"包里多带一副球拍，总说单打太累，见谁都想凑个双打。",greeting:"我带了多的拍子。想打远的，还是在网前玩一会儿？",
    story:"刚学打球那会儿，球老是挂在网上。我俩就一人站一边，比赛看谁能把球挂得更稳。",
    note:"小羽画的双打站位。你的位置被他圈起来，旁边写着「放心，后面有我」。"
  },
  tennis: {
    label:"网球场",match:/网球|tennis/i,rooms:["网球场","场边长椅","看台"],
    name:"叶青",role:"网球社球友",item:"网球社徽章",hint:"底线旁",
    detail:"发球前习惯拍两下球，最喜欢放学后球场边那一点凉风。",greeting:"陪我对拉几下？慢慢来，球滚远了我去捡。",
    story:"有个球滚进树丛，一只小狗叼着它跑回来。从那以后我们打球，场边总多一个观众。",
    note:"社团自己做的小徽章，别在包带上就能认出球友。"
  },
  clinic: {
    label:"校医院",match:/校医院|大学医院|卫生所|医务室|校医室|clinic/i,rooms:["候诊大厅","咨询台","休息区"],
    name:"春晓",role:"导诊志愿者",item:"手写便签",hint:"一楼候诊区",
    detail:"随身带着彩色便签，喜欢给第一次来的人画一张小路标。",greeting:"这边可以坐。要找哪栋楼？我帮你看看。",
    story:"有个下雨天，门口剩下一把伞，伞柄贴了张纸，写着请带走。第二天它回来了，旁边又多了两把。",
    note:"纸上画着一把小伞，下面一行字是「下雨了可以来这儿躲躲」。"
  },
  archive: {
    label:"档案馆",match:/档案馆|档案中心|archives/i,rooms:["查阅大厅","档案室","老照片展厅"],
    name:"闻川",role:"档案整理员",item:"纪念校徽",hint:"老照片查阅台",
    detail:"能从合影背后的一扇窗认出哪栋楼，唯独认不出照片里的自己。",greeting:"我在找这张合影是在哪儿拍的。你看，后面那棵树眼熟吗？",
    story:"上次整理老底片，两张相隔十年的合照里，站在正中间的居然是同一棵松树。我们决定也去和它合个影。",
    note:"收在一只薄纸袋里。袋子上留着一行铅笔字，「下一张，轮到你了」。"
  },
  observatory: {
    label:"天文台",match:/天文台|观星台|observatory/i,rooms:["观测台","观测室","研讨室"],
    name:"星野",role:"天文社社员",item:"观星手记",hint:"圆顶下的望远镜",
    detail:"背着一本星图，连多云的晚上也会上楼，看看云缝里漏出来的光。",greeting:"要看看望远镜吗？我夹了一张昨晚画的星图在里面。",
    story:"第一次带大家看流星，等了半晚，一起低头分橘子的时候，天上划过一颗。只有最后一个拿橘子的人看见了。",
    note:"第一页画着北斗七星，第八个小圆圈是那天没分完的橘子。"
  },
  library: {
    label:"图书馆", match:/图书|图情|书院藏书|阅览|藏书|library/i,
    rooms:["阅览室","自习室","借阅处","研讨室","书库","休息区"],
    name:"小林", role:"图书志愿者", item:"书签", hint:"靠窗那一排",
    detail:"值班时爱用落叶做书签，说起书来会忘了时间。",
    greeting:"今天窗边还有空位。你想找本书，还是坐下来歇一会儿？",
    story:"上周有本书里夹着一张手绘地图，终点画在窗边。我顺着一找，原来是看晚霞最好的座位。"
  },
  dormitory: {
    label:"宿舍楼", match:/宿舍|寝室|公寓|宿园|斋舍|知行苑|博学苑|dormitory|residence hall/i,
    rooms:["寝室","自习室","公共客厅","活动室","洗衣房","宿管值班室"],
    name:"阿成", role:"舍友", item:"钥匙扣", hint:"302 寝室",
    detail:"总在熄灯前发起夜宵投票，书桌上有一排多肉。",
    greeting:"回来啦！今天还去吃夜宵吗？",
    story:"有一晚大家关灯聊到天亮。谁先睡着的没记住，倒是全寝都记住了第二天的早八。"
  },
  canteen: {
    label:"食堂", match:/食堂|餐厅|饭堂|餐饮|小吃|美食|咖啡|canteen|cafeteria/i,
    rooms:["食堂窗口","用餐区","小卖部","咖啡角","露台"],
    name:"唐姨", role:"店员", item:"饭票", hint:"二楼面馆",
    detail:"在窗口打了多年饭，记得常客的口味，话里带着烟火气。",
    greeting:"还是老样子？今天有刚出锅的，想吃点什么？",
    story:"有人毕业好几年了，一回来还说要多加一勺辣子。我一听就知道该拿哪个碗。"
  },
  swim: {
    label:"游泳馆", match:/泳馆|游泳|泳池|natatorium/i,
    rooms:["游泳池","看台","训练区","休息区"],
    name:"阿澄",role:"队友",item:"泳镜",hint:"三号泳道",
    detail:"游泳队队员，喜欢靠边的泳道。",greeting:"刚好空出一条泳道，要一起吗？",
    story:"第一次接力赛我紧张到差点忘了出发。后来只要听见看台上的加油声，就不怕了。"
  },
  gym: {
    label:"运动场馆",match:/操场|体育|运动场|球场|球馆|综合馆|训练馆|健身|田径|跑道|stadium|gym/i,
    rooms:["跑道","篮球场","足球场","羽毛球场","网球场","乒乓球场","健身房","看台","台球场","溜冰场"],
    name:"阿远",role:"队友",item:"号码布",hint:"西侧看台",
    detail:"校队短跑选手，喜欢傍晚沿着外圈慢跑。",greeting:"来得正好！跑一圈，还是去看台吹风？",
    story:"那次接力掉了棒，我们还是一起跑完了。最后一棒冲线的照片，比奖牌还招人喜欢。"
  },
  museum: {
    label:"展馆",match:/博物|校史|陈列|纪念馆|展览|展厅|museum/i,
    rooms:["展厅","档案室","放映厅","接待处"],
    name:"安然",role:"讲解员",item:"老校徽",hint:"老照片展厅",
    detail:"校史讲解员，喜欢从老物件里找故事。",greeting:"欢迎来逛逛。你认得老照片里那条路吗？",
    story:"展柜里那枚校徽背面刻了一个小小的‘归’字。捐赠它的人说，回来看看就够了。"
  },
  music: {
    label:"音乐楼",match:/琴房|音乐|歌剧|排练|乐团|music/i,
    rooms:["琴房","排练室","音乐厅","录音室","教室"],
    name:"小夏",role:"社团同学",item:"节目单",hint:"走廊尽头的琴房",
    detail:"负责社团排练，总能听出走廊里谁的脚步声。",greeting:"排练刚散场，想进来坐坐吗？",
    story:"有一次停电，大家围着窗台打拍子。那天没有录音，只有几个路过的同学听到了。"
  },
  hall: {
    label:"礼堂",match:/礼堂|会堂|报告厅|剧场|theatre/i,
    rooms:["观众席","舞台","后台","排练室","休息区"],
    name:"小禾",role:"社团同学",item:"演出票",hint:"第七排中间",
    detail:"演出队的场务，收集每场演出的票根。",greeting:"演出快开始了，你想坐第几排？",
    story:"那年的毕业晚会散场了，舞台边还坐着一排人。谁都舍不得第一个站起来。"
  },
  arts: {
    label:"艺术中心",match:/艺术|创艺园|美术|活动中心|文化中心|画室|人文馆/i,
    rooms:["画室","展厅","排练室","礼堂","社团活动室","后台"],
    name:"阿禾",role:"社团同学",item:"速写本",hint:"三楼画室",
    detail:"经常背着画夹，喜欢画来来往往的同学。",greeting:"我在画校园里的光。你最喜欢哪一处？",
    story:"画展快结束时，有两个人在同一张速写前认出了对方。原来那年他们总坐同一班校车。"
  },
  computing: {
    label:"计算机学院",match:/计算机|计算小楼|软件学院|信智|1号学科楼|电三楼|人工智能|智能计算|信息工程学院/i,
    rooms:["计算机工位","无人机展示区","实验室","研讨室","机房","办公室","休息区"],
    name:"陆鸣",role:"同门",item:"键帽",hint:"靠窗的双屏工位",
    detail:"做视觉研究，桌上有一架小小的四旋翼模型。喜欢给每一台电脑起名字。",
    greeting:"这边还空着一个工位。要不要看看那架小飞机？",
    story:"有天夜里大家都走了，工位上还亮着一排屏幕。我给每台机器画了张小脸贴在边上。第二天，最忙的那台多了顶纸帽子。",
    note:"一枚蓝白相间的回车键。陆鸣说，想好再按，也不迟。"
  },
  lab: {
    label:"实验楼",match:/光源预研|研究楼|调试间|激光综合装置|创新实践|环境与资源楼|单分子科学|研究中心|近代物理|力[一二三四五]楼|电[一二四]楼|实验|科研|研究院|研究所|工程中心|精工园|学科楼|物理楼|理化大楼|物质科学|天文台|生物|生命科学|化学|医学|lab(ora(tory|tories))?/i,
    rooms:["实验室","计算机工位","仪器室","化学实验室","生物实验室","研讨室","办公室","报告厅","休息区"],
    name:"晓宁",role:"同门",item:"实验记录本",hint:"靠门的工位",
    detail:"喜欢把失败的实验也记在本子上，擅长在白板旁讨论问题。",greeting:"刚跑完一组实验。要来看看新结果吗？",
    story:"那块白板擦了无数次，左上角的小太阳一直留着。第一次跑通实验那天，大家一起画的。"
  },
  teaching: {
    label:"教学楼",match:/教学|教室|理科|文科|学院|主楼|讲堂|教楼|明理园|课堂|教研|[一二三四五六七八九]教|classroom/i,
    rooms:["教室","阶梯教室","自习室","研讨室","实验室","办公室","报告厅"],
    name:"周遥",role:"同学",item:"课堂笔记",hint:"阶梯教室 201",
    detail:"喜欢坐在倒数第二排，笔记里总夹着小漫画。",greeting:"好久不见！要不要坐回原来的位置？",
    story:"我翻过一次旧笔记，最厚的一页全是同桌传来的纸条。黑板上的题倒只抄了一半。"
  },
  market: {
    label:"校园商店",match:/USTC1958|超市|商店|商场|书店|便利店|商铺|market/i,
    rooms:["超市","小卖部","文具区","收银台"],
    name:"阿桃",role:"店员",item:"小票",hint:"门口的便利店",
    detail:"一眼就能认出老包装的零食。",greeting:"来看看，找什么呢？",story:"每到考试周，货架上的薄荷糖都要多摆两排。"
  },
  office: {
    label:"办公楼",match:/行政|办公|事务中心|校务|颂恩楼|嘉庚楼|群贤楼|office/i,
    rooms:["办公室","会议室","办事大厅","接待处","档案室"],
    name:"陈老师",role:"老师",item:"便签",hint:"辅导员办公室",
    detail:"常在办公桌上放一盒给学生的糖。",greeting:"进来坐。最近过得怎么样？",story:"抽屉里有一大叠毕业生寄回来的明信片，每年总会再添几张。"
  },
  garden: {
    label:"校园景点",match:/花园|广场|湖畔|湖心|亭|长廊|林荫|草地|公园|garden/i,
    rooms:["休息区","长椅","步道","观景台"],
    name:"小鹿",role:"朋友",item:"银杏叶",hint:"树下长椅",
    detail:"爱好观鸟，喜欢在校园慢慢散步。",greeting:"这边很安静，一起走走吗？",story:"有年秋天，风一吹，长椅上积满了落叶，像摊开的一本书。"
  },
  other: {
    label:"普通建筑",rooms:["大厅","教室","办公室","自习室","活动室","研讨室","休息区"],
    name:"许一",role:"同学",item:"校徽",hint:"一楼大厅",
    detail:"爱在校园里散步，随身带着一本小记事本。",greeting:"你也来这里啦。今天想逛哪儿？",story:"新生报到那天我在这儿绕了三圈，最后带路的同学后来成了我的朋友。"
  }
};
function campusCategory(building, region=getStructureRegionById(building?.id)) {
  const key = building?.category;
  if (key && key!=="other" && Object.hasOwn(BUILDING_CATEGORY_RULES,key)) return key;
  // A fictional computing lab for the Jimei story, not a claim about department addresses.
  if(region?.id?.startsWith("site-jimei-") && region.name==="精工园1号楼")return "computing";
  const title = getBuildingDisplayName(region,building);
  if(/行政楼|行政服务中心|本科生院|学生服务中心|体育教学部|服务楼$/.test(title))return "office";
  if(/明理园中庭|四合院/.test(title))return "garden";
  return Object.keys(BUILDING_CATEGORY_RULES).find(k=>BUILDING_CATEGORY_RULES[k].match?.test(title))
    || ({field:"gym",green:"garden",bridge:"garden"}[region?.type] || "other");
}
const LIBRARY_STORIES={
  lake:{
    name:"阿舟",item:"纸船书签",detail:"常把过期的借书条折成小船，带人去找能看见永怀湖的座位。",
    greeting:"还好你来了。窗边刚空了个座位，能看见湖上的桥。",
    story:"以前有个同学每还一本书，都留一条折成小船的借书条。学期末我在窗边排了好长一支船队。",
    note:"船帆上有两行小字。第一行写着书名，第二行写着窗边，留座。"
  },
  reed:{
    name:"小予",item:"水鸟速写",detail:"爱戴着耳机在也西湖边散步，随身带着一本画满水鸟的便签。",
    greeting:"今天去过湖边吗？我把望远镜带来了。",
    story:"第一次拿望远镜看也西湖，半天都没找到鸟。放下才看见，一只小家伙正踩在我的书包带上。",
    note:"纸上画着一串湿脚印，一直踩到了日期那一行。"
  },
  egret:{
    name:"阿鹭",item:"白鹭书卡",detail:"喜欢到三鉴湖边看白鹭，记得哪间自习室最先晒到太阳。",
    greeting:"我刚从三鉴湖过来。要看我画的白鹭吗？",
    story:"我在湖边画过一只白鹭，它一动不动。最后一笔落下去，它刚好展开翅膀，把我留在了岸上。",
    note:"画纸翻过来，白鹭换了个姿势，正轻轻掠过水面。"
  },
  ginkgo:{
    item:"银杏书签",detail:"每到秋天，小林都会沿眼镜湖挑几片银杏叶，夹进借来的书里。",
    greeting:"你也从湖边来？我刚好在做书签，坐窗边吧。",
    story:"大一那年我在眼镜湖边捡到一片银杏叶，夹进一本借来的书。上个月我又借到了它。叶子还在，旁边多了一片小一点的。",
    note:"两片银杏叶，一大一小。小林把它们压在透明纸里，边角还留着借书卡的红印。"
  },
  sakura:{
    name:"林穗",item:"落樱书签",detail:"老图书馆的志愿者，记得每年第一场樱花雨落在哪一级台阶上。",
    greeting:"上来的台阶有点长吧？窗户开着，正好能看见樱花大道。",
    story:"去年有位学姐回来看花，坐在台阶上给我们讲她读书时的事。她走后我数了数，她坐的那一级正对着一扇开着的窗。",
    note:"纸上压着几瓣浅粉的樱花。背面画了一扇朝向老斋舍的窗。"
  },
  lagoon:{
    name:"小榕",item:"黑天鹅书签",detail:"爱在图书馆窗边画速写。画得最多的是芙蓉湖上的黑天鹅。",
    greeting:"从湖那边过来的？今天有两只黑天鹅一直跟着我走呢。",
    story:"我第一次画芙蓉湖，黑天鹅老是游出画框。后来我就故意把画纸留白一半，等它们自己游回来。",
    note:"一张蓝绿色的速写，黑天鹅刚好游到画纸的另一半。"
  }
};

function campusRoleDetails(role,buildingId) {
  const base=BUILDING_CATEGORY_RULES[role];
  const story=role==="library" && LIBRARY_STORIES[(districtForSite(buildingId)||currentDistrict())?.theme||legacyTheme()];
  return story?{...base,...story}:base;
}

function getBuildingRule(building=null,region=getStructureRegionById(building?.id)) {
  const category=campusCategory(building,region);
  const rule=campusRoleDetails(category,region?.id||building?.id);
  const title=getBuildingDisplayName(region,building) || "";
  const refine=(label,rooms,hint,overrides={})=>({...rule,label,rooms,roomTypes:[...rooms,"自定义"],hint,...overrides});
  if(category==="other" && /澡堂|浴室/.test(title))return refine("生活服务",["储物区","等候区"],"靠窗的储物柜");
  if(category==="other" && /学术交流空间/.test(title))return refine("学术交流空间",["湖畔书吧","咖啡角","湖畔露台","研讨室"],"湖边的座位");
  if(category==="other" && /学生交流中心|专家楼/.test(title))return refine("交流中心",["接待大厅","会客厅","研讨室"],"大厅前台");
  if(category==="market" && /USTC1958/i.test(title))return refine("校园咖啡馆",["咖啡吧","窗边小桌","露台"],"窗边两人座",{
    role:"咖啡师",detail:"总会在拿铁上画一片叶子，最喜欢靠窗坐着看人来人往。",
    greeting:"刚烤好的可颂，闻到了吗？要不要来杯拿铁？",story:"有位常客总说冰美式喝不出甜味。有一天，她捧着一张录取通知书进来，说今天的咖啡好甜。"
  });
  if(category==="gym" && /运动场|体育场|田径场|操场/.test(title))return refine("田径场",["跑道","足球场","看台","场边长椅"],"第四跑道");
  if(category==="gym" && /体育馆|综合馆|训练馆/.test(title))return refine("体育馆",["篮球场","羽毛球场","健身房","乒乓球场","看台","休息区"],"馆内主场",{
    detail:"阿远是校田径队的，空下来爱来馆里打球。球包里还装着一根跳绳。",
    greeting:"今天馆里还有块空地。想投几个球，还是去场边坐一会儿？"
  });
  if(category==="office" && /服务|事务/.test(title))return refine("服务中心",["办事大厅","接待处","办公室"],"一楼服务台");
  let primary="";
  if(category==="lab")primary=/生物|医学|生命科学/.test(title)?"生物实验室":/化学/.test(title)?"化学实验室":
    /光学|辐射|物理|仪器/.test(title)?"仪器室":"实验室";
  const rooms=primary?[primary,...rule.rooms.filter(v=>v!==primary)]:rule.rooms;
  return {...rule,rooms,roomTypes:[...rooms,"自定义"]};
}

function buildingPurposeField(building) {
  const choices = Object.entries(BUILDING_CATEGORY_RULES).map(([id,rule])=>
    `<option value="${id}" ${id===building.category?"selected":""}>${id==="other"?"自动识别":rule.label}</option>`);
  return `<label class="mem-field"><span>建筑用途</span><select class="game-input" data-game-field="buildingCategory">${choices.join("")}</select></label>`;
}

function roomTypeField(room,types) {
  const legacy = !types.includes(room.type);
  const saved = legacy ? `<option selected disabled value="${escapeAttr(room.type)}">${escapeHtml(room.type)}（旧记录）</option>` : "";
  return `<label class="mem-field"><span>场所类型</span><select class="game-input" data-game-field="roomType">
    ${saved}${renderOptions(types,room.type)}</select></label>`;
}

function visitBuilding(regionId) {
  if (state.gameData.location.kind!=="campus") return;
  const near=state.currentNearbyInteractionTargets.find(t=>t.kind==="structure" && t.id===regionId);
  if (!near || !canStructureUseEntrance(near.region.type)) return setGameNotice("再往门口走几步。");
  openCampusBuilding(near.region,getOrCreateBuildingMemory(regionId));
}

function openCampusBuilding(region,building) {
  stopWalking();
  state.floorOverview=false;
  waitingGuide=null;
  indoorStage=null;
  state.freeView=false;
  const first = !building.visitedAt;
  building.visitedAt ||= new Date().toISOString();
  const reward=workshopVisit(building,first);
  building.interiorPlayer=normalizeInteriorPlayer(building.interiorPlayer);
  const roomId=getInteriorCellForPoint(building.interiorPlayer,building)?.room?.id || building.rooms[0]?.id || "";
  Object.assign(state.gameData,{
    location:{kind:"building",buildingId:region.id,roomId},
    selectedBuildingId:region.id,selectedRoomId:roomId,selectedPhotoSpotId:"",selectedItemId:"",selectedPersonId:""
  });
  updateNearbyGameContext();
  // Returning to a room should surface its host even if a camera pin is
  // directly beneath the player's previous position.
  if(roomId){
    state.selectedInteriorInteractionKey="venue:"+roomId;
    state.gameData.location.focus="venue";
  }
  markGameDirty();
  setSheet("half");
  renderGamePanel({force:true});
  if(campusBlueprint() && !building.rooms.length)enterPreview(building);
  queueDraw();
  const journey=readJourney();
  if(first && journey.step<0 && journey.visited.length===Math.min(journey.sites.length,3))newPostcardNotice();
  else setGameNotice([first?"到访了"+getBuildingDisplayName(region,building):"",reward].filter(Boolean).join(" · "));
}
function placeEmblem(rule) {
  const styles = {图书馆:3,教学楼:1,宿舍楼:0,实验楼:2,艺术中心:2,食堂:0};
  return campusStamp(styles[rule.label] ?? 1);
}

// Drawn portraits keep the fictional cast distinct from personal photo records.
function campusFace(role,id=campusFigure(role)){
  return `<span class="campus-face${id>=18?" crew neighbors":id>=12?" crew":""}" aria-hidden="true"><i style="background-position:${id%3*50}% ${Math.floor((id%(id>=12?6:12))/3)*(id>=12?100:100/3)}%"></i></span>`;
}

function roomGuide(building) {
  const role=campusCategory(building);
  const rule=getBuildingRule(building);
  const art=campusFigure(role,building);
  const local=building.rooms.find(r=>r.people.some(p=>p.campusRole===role));
  let owner=building,room=local;
  if(!room && campusBlueprint()) {
    for(const b of Object.values(state.gameData.buildings)) {
      if(b===building || campusFigure(role,b)!==art)continue;
      room=b.rooms.find(r=>r.people.some(p=>p.campusRole===role));
      if(room){owner=b;break;}
    }
  }
  const person=room?.people.find(p=>p.campusRole===role);
  return {role,rule,room,person,owner,art,remote:owner!==building,name:person?.name || rule.name};
}

function roomEncounter(building,room) {
  const guide=roomGuide(building);
  const elsewhere=guide.room && guide.room!==room;
  const met=!!guide.person?.chat.length;
  const intro=guide.remote ? guide.name+"常在"+(districtForSite(guide.owner.id)?.area||"")+getBuildingDisplayName(getStructureRegionById(guide.owner.id),guide.owner)+"，可以发消息聊聊。" :
    elsewhere ? `${guide.name}在${getRoomDisplayName(guide.room)}` :
    met ? friendlyOpening(guide.person,room) : guide.person?.description || guide.rule.detail;
  const next=met ? journeyShortcut() : "";
  return `<div class="encounter">
    ${campusFace(guide.role,guide.art)}
    <div><strong>${escapeHtml(guide.name)}</strong><small>${escapeHtml(guide.person?.type || guide.rule.role)} · 校园角色</small>
    <p>${escapeHtml(intro)}</p></div></div>
    ${next}${action("meet",guide.remote?"联系"+guide.name:elsewhere?"去找"+guide.name:met?"继续聊天":"和"+guide.name+"聊聊","chat",next?"text":"main wide")}`;
}

function meetSomeone() {
  const building=getSelectedBuildingMemory();
  const current=getSelectedRoom();
  if (!building || !current || !isInsideBuildingView()) return;
  const {role,rule,room,person,remote,owner}=roomGuide(building);
  if(remote)return openPersonChat(person,{homeRoom:room,homeBuilding:owner});
  if (room && room!==current) selectRoom(room.id);
  const host=room || current;
  if (getSelectedInteriorInteractionTarget()?.kind!=="venue") selectInteriorInteraction("venue:"+host.id);
  let who=person;
  if (!who) {
    who=normalizePerson({id:createId("person"),name:rule.name,type:rule.role,description:rule.detail,campusRole:role});
    const invites=state.gameData.life.invites;
    const site=invites[role] && getStructureRegionById(invites[role]);
    if(site)rememberMeeting(who,"walk-"+site.id,"在路上相遇，约好一起去"+site.name+"。");
    delete invites[role];
    host.people.push(who);
    meetAfterPicture(who);
    rememberRecess(who,host);
    host.updatedAt=who.createdAt;
  }
  state.gameData.selectedPersonId=who.id;
  memoryUI.addRoom=false;
  setRoomTab("room");
  markGameDirty();
  queueDraw();
  openPersonChat(who);
}
