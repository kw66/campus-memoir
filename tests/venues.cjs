// Regression coverage for actual inputs, no real account, camera, file picker
// or library. Each run uses the intercepted origin provided by game.cjs.
const assert=require("node:assert/strict");
module.exports=(browser,setup)=>{
  async function play(mobile,body,zone="gaoxin"){
    const h=await setup(browser,mobile);
    try{
      await h.boot('[data-start="'+zone+'"]');
      await h.page.emulateMedia({reducedMotion:"reduce"});
      await body(h);
      assert.equal(h.probe.requests,0);
    }finally{await h.context.close();}
  }
  async function visit(h,title,zone="gaoxin"){
    const arrived=await h.ev(([title,zone])=>{
      const site=readJourney().sites.find(q=>q.title===title&&districtForSite(q.id)?.key===zone);
      if(!site)return "";
      walkToSite(site);advanceTime(53000);
      return site.id;
    },[title,zone]);
    assert.ok(arrived,title);
    if(!await h.ev(()=>isInsideBuildingView()))await h.act("visitBuilding");
    assert.equal(await h.ev(()=>state.gameData.location.buildingId),arrived);
    await h.ev(()=>setGameNotice(""));
  }
  async function press(h,point){
    if(await h.ev(()=>navigator.maxTouchPoints>0))await h.page.touchscreen.tap(...point);
    else await h.page.mouse.click(...point);
  }
  async function prop(h,id){
    await h.page.waitForFunction(id=>visibleFloor()?.fixtures.some(v=>v.id===id),id);
    const point=await h.ev(id=>{
      const f=visibleFloor().fixtures.find(v=>v.id===id);
      const p=interiorToScreen({x:f.x+f.w*.5,y:f.y+f.h*.55}),r=els.mapCanvas.getBoundingClientRect();
      return [p.x+r.left,p.y+r.top];
    },id);
    await press(h,point);
    await h.ev(()=>advanceTime(9000));
  }
  async function seatAndAlbum(h){
    const {page:p,ev,photo,act,click,snap,reload}=h;
    await visit(h,"学生公寓3号楼");
    assert.equal(await ev(()=>readJourney().done),1);
    await prop(h,0);
    await p.waitForSelector("#fixtureDialog[open]");
    await click('[data-fixture="favorite"]');
    assert.equal(await ev(()=>readJourney().done),2);
    const position=()=>ev(()=>{
      const s=visibleFloor(),seat=s?.fixtures.find(v=>v.key===myPlace(s.room));
      return [s?.room?.name,s?.fixtures.length,!!seat&&distance(getInteriorPlayer(),footOfProp(s,seat))<7];
    });
    assert.deepEqual(await position(),["寝室",6,true]);
    await Promise.all([p.waitForEvent("filechooser"),act("uploadRoomPhoto")]);
    await photo("#roomPhotoInput",674);
    await p.waitForSelector("#floorPhotos:not([hidden])");
    assert.deepEqual(await position(),["寝室",6,true]);
    await click("#floorPhotos");
    assert.match(await p.innerText("#viewerTitle"),/高新校区.*寝室/);
    await click("#viewerClose");
    await click("#leaveBuilding");
    let unlock;
    const release=new Promise(resolve=>{unlock=resolve;});
    p.once("close",()=>unlock());
    const delay=async route=>{await release;return route.fallback().catch(()=>{});};
    await p.route("**/campus-rooms.webp",delay);
    await reload();
    await click("#journeyButton");await click('[data-page="places"]');
    assert.match(await p.innerText(".record-row:first-child"),/常用座位 · 高新校区/);
    // A favourite may be requested before the furniture sheet finishes decoding.
    await click('[data-back="0"]');
    await ev(()=>advanceTime(48000));
    await p.waitForFunction(()=>visibleFloor()?.fixtures.some(v=>v.key===myPlace(visibleFloor().room)));
    await ev(()=>advanceTime(6000));
    assert.deepEqual(await position(),["寝室",6,true]);
    assert.equal(await ev(()=>spriteBook.get("./assets/campus-rooms.webp")?.naturalWidth),0);
    unlock();
    await p.waitForFunction(()=>spriteBook.get("./assets/campus-rooms.webp")?.naturalWidth>0);
    await p.unroute("**/campus-rooms.webp",delay);
    assert.deepEqual(await position(),["寝室",6,true]);
    await snap("room-with-photo");
    await click("#leaveBuilding");
    await p.waitForFunction(()=>picks.some(m=>m.title==="学生公寓3号楼"));
    const marker=await ev(()=>{
      const r=els.mapCanvas.getBoundingClientRect(),m=picks.find(m=>m.title==="学生公寓3号楼");
      return [m.x+m.w/2+r.left,m.y+m.h/2+r.top];
    });
    await press(h,marker);await click("#viewerWalk");
    await ev(()=>advanceTime(43000));
    await p.waitForFunction(()=>!!visibleFloor());
    await ev(()=>advanceTime(7000));
    assert.deepEqual(await position(),["寝室",6,true]);
    await click("#leaveBuilding");
    await visit(h,"图书教育中心A区");
    const host=await ev(()=>{
      const r=els.mapCanvas.getBoundingClientRect(),m=picks.find(m=>m.title?.includes("聊天"));
      return m&&[m.x+m.w/2+r.left,m.y+m.h/2+r.top];
    });
    assert.ok(host);await press(h,host);
    await click("#chatTopics button:nth-child(3)");
    assert.equal(await ev(()=>getSelectedPerson().chat.at(-1).text.includes(readJourney().site.title)),true);
    await click("#chatClose");await click("#leaveBuilding");
    assert.equal(await ev(()=>countPhotos(state.gameData)),1);
  }
  async function places(h){
    const {page:p,click,ev,act,snap,reload}=h;
    await click("#journeyButton");await click('[data-page="routes"]');
    assert.equal(await p.inputValue("#routeZone"),"");
    for(const q of ["东区图书馆","东校区 图书馆","东区 篮球场","高新 篮球场"]){
      await p.fill("#routeFilter",q);
      assert.ok(await p.locator("[data-walk]").count(),q);
    }
    await p.fill("#routeFilter","东区 篮球场");
    await p.selectOption("#routeZone","gaoxin");
    assert.equal(await p.locator("[data-walk]").count(),0);
    await p.selectOption("#routeZone","");
    await click("#journeyDialog [data-exit]");
    for(const zone of ["gaoxin","east"]){
      await visit(h,"篮球场",zone);
      assert.equal(await p.inputValue('[data-game-field="newRoomType"]'),"篮球场");
      assert.equal(await p.locator('[data-game-field="newRoomType"] option[value="跑道"]').count(),0);
      await act("addRoom");await click("#leaveBuilding");
    }
    await click("#journeyButton");await click('[data-page="places"]');
    await p.fill("#journeyFilter","篮球场");
    assert.equal(await p.locator(".record-row").count(),4);
    assert.equal(new Set(await p.locator(".record-show").allTextContents()).size,4);
    await snap("court-return");
    await p.fill("#journeyFilter","东区 篮球场");
    assert.equal(await p.locator(".record-row").count(),2);
    await click("#journeyDialog [data-exit]");
    for(const [zone,name] of [["east","第一教学楼"],["west","第三教学楼 C 楼"]]){
      await visit(h,name,zone);await act("addRoom");await act("meet");
      await click("#chatTopics button:nth-child(2)");
      if(zone==="west"){
        assert.match(await p.innerText("#chatWhere"),/发消息.*东校区.*第一教学楼/);
        const [log,spec]=await ev(()=>{
          const c=dialogue.conversation;
          return [c.person.experiences.map(q=>q.text).join(" "),conversationMessages(c,{},"在吗")[0].content];
        });
        assert.match(log,/消息/);assert.doesNotMatch(log,/第三教学楼/);
        assert.match(spec,/异地消息/);assert.match(spec,/西校区.*第三教学楼 C 楼.*东校区.*第一教学楼/);
        const replies=await p.locator("#chatLog .word.person:not(.greeting) span").allTextContents();
        assert.equal(replies.length,2);assert.notEqual(replies[0],replies[1]);
        assert.ok(await p.isVisible("#chatPortrait .campus-face"));
        await snap("remote-message");
      }
      await click("#chatClose");await click("#leaveBuilding");
    }
    await reload();
    assert.equal(await ev(()=>campusPeople().filter(p=>p.campusRole==="teaching").length),1);
    assert.equal(await ev(()=>countPhotos(state.gameData)),0);
  }
  async function practice(h) {
    const {page:p,ev,click,snap,reload}=h;
    for(const [name,zone,gameId,unit,px] of [
      ["篮球场","gaoxin","basketball",23,423],["羽毛球场 3","gaoxin","badminton",24,428],
      ["网球场","east","tennis",33,428],["天文学系天文台","east","observatory",26,0]
    ]){
      await visit(h,name,zone);
      await p.waitForFunction(id=>visibleFloor()?.fixtures.some(f=>f.id===id),unit);
      assert.equal(await ev(()=>getSelectedRoom()),null);
      if(unit===23)await prop(h,unit);
      else await click("#roomPlay");
      await p.waitForSelector("#recess[open]");
      assert.equal(await ev(()=>Object.values(state.gameData.buildings).flatMap(b=>b.rooms).length>0),true);
      if(px){
        await click("#recess [data-play]");
        await p.waitForFunction(()=>!byId("recess").querySelector("[data-play]").disabled);
        assert.match(await p.innerText(".recess-feedback"),/命中 0 \/ 1/);
        const rect=await p.locator("#recess canvas").boundingBox();
        await press(h,[rect.x+rect.width*px/560,rect.y+rect.height*.45]);
        await snap("practice-"+gameId);
        await click("#recess [data-play]");
      }else{
        await click('.sky-buttons button:nth-child(3)');
        assert.match(await p.innerText(".recess-feedback"),/0 \/ 7/);
        for(let i=1;i<=7;i++)await click('.sky-buttons button:nth-child('+i+')');
        assert.match(await p.innerText(".recess-feedback"),/7 \/ 7/);
        await snap("practice-stars");
      }
      await click("#recess [data-share]");
      assert.equal(await ev(id=>getSelectedPerson().experiences.filter(e=>e.id==="recess-"+id).length,gameId),1);
      await click("#chatTopics button:nth-child(1)");await click("#chatClose");
      await click("#leaveBuilding");
    }
    await reload();
    assert.deepEqual(await ev(()=>campusPeople().flatMap(p=>p.experiences.map(e=>e.id)).filter(id=>id.startsWith("recess-")).sort()),
      ["recess-badminton","recess-basketball","recess-observatory","recess-tennis"]);
    assert.equal(await ev(()=>countPhotos(state.gameData)),0);
  }
  async function variants(h) {
    const {page:p,ev,click,boot}=h;
    let courts=0,sites=0;
    for(const key of ["ustc","jimei"]){
      if(key==="jimei"){await click("#homeButton");await boot('[data-story*="jimei"]');}
      const report=await ev(()=>{
        const sites=readJourney().sites,errors=[],court=/^(篮球|羽毛球|网球)(馆|场)/;
        for(const s of sites){
          const rule=getBuildingRule(s.building,s.region);
          if(court.test(s.title)){
            const role=s.title.match(court)[1]+"场";
            if(rule.rooms[0]!==role||rule.rooms.includes("跑道"))errors.push(s.title);
          }
          if(/图书/.test(s.title) && rule.rooms.includes("寝室"))errors.push(s.title);
          if(/行政楼$/.test(s.title)&&rule.rooms.includes("化学实验室"))errors.push(s.title);
          if(/浴室|澡堂/.test(s.title)&&rule.rooms[0]!=="储物区")errors.push(s.title);
          if(/大学医院/.test(s.title)&&rule.rooms[0]!=="候诊大厅")errors.push(s.title);
        }
        return [sites.length,sites.filter(s=>court.test(s.title)).length,errors];
      });
      sites+=report[0];courts+=report[1];assert.deepEqual(report[2],[]);
    }
    assert.equal(courts,18);
    assert.equal(sites,232);
    assert.equal(await p.locator('#editorToggleButton:visible').count(),0);
  }
  async function compatibility(h) {
    const {ev,act,page:p,click}=h;
    await visit(h,"篮球场");await act("addRoom");
    const [raw,title,theme,manual]=await ev(()=>{
      const r=getSelectedRoom();
      r.name=r.type="跑道";
      const title=getRoomDisplayName(r),theme=roomTheme(r);
      r.name="放学后的球场";
      return [r.type,title,theme,getRoomDisplayName(r)];
    });
    assert.deepEqual([raw,title,theme,manual],["跑道","篮球场","basketball","放学后的球场"]);
    await click("#leaveBuilding");
    assert.deepEqual(await ev(async()=>{
      const school=getSelectedSchool(),base=await getMapImage(school.id);
      const fresh=!timeScene();school.artEdition=0;
      const old=!!timeScene();
      school.editedBase=true;const edited=!!timeScene();
      school.editedBase=false;school.mapImageName="personal.webp";const custom=!!timeScene();
      const stored=await getMapImage(school.id);
      const first=new Uint8Array(await base.arrayBuffer()),last=new Uint8Array(await stored.arrayBuffer());
      return [fresh,old,edited,custom,first.length===last.length&&first.every((b,i)=>b===last[i])];
    }),[true,true,false,false,true]);
    assert.ok(await p.isVisible("#explorationProgress"));
  }
  async function prices(h){
    assert.deepEqual(await h.ev(()=>{
      const item={kind:"coffee",level:1,visits:["A","B"],orders:1,lastRoute:["B","A"]};
      const cold=shopOrder(item,1),hot=shopOrder(item,0);
      item.visits=["C","B"];const detour=shopOrder(item,1);
      item.level=2;item.orders=2;
      const upgraded=shopOrder(item,2);
      const saved=normalizeLife({items:[{...item,id:"sample",x:12,y:5,lastPick:2,lastWish:2}]}).items[0];
      return [cold.pay,hot.pay,detour.pay,upgraded.pay,upgraded.wish,saved.lastWish,saved.lastRoute,thanksNote(saved).includes("树下")];
    }),[2,1,3,4,2,2,["B","A"],true]);
  }
  async function mapCoverage({ev,page,click,boot,snap}){
    for(const which of ["ustc","jimei"]){
      if(which==="jimei"){await click("#homeButton");await boot('[data-story*="jimei"]');}
      const result=await ev(()=>{
        // Choose one point on the walkable network in every usable grid
        // square. Use the real route planner and step through actual movement.
        const grid=campusWays(),world=campusBlueprint();
        const {cells,columns,gridSize}=getExplorationProgress();
        const islands=world===USTC_WORLD?CAMPUS_PLANS.filter(d=>d.key!=="jimei"):[world];
        const connected=new Set(islands.map(d=>grid.region[grid.near(districtStop(d))]));
        const targets=new Map();
        for(let i=0;i<grid.cost.length;i++){
          if(!grid.cost[i]||!grid.cost[i-1]||!grid.cost[i+1]||!connected.has(grid.region[i]))continue;
          const point=grid.xy(i),x=Math.floor(point.x/gridSize),y=Math.floor(point.y/gridSize);
          const cell=x+y*columns;
          if(!cells[cell]?.valid)continue;
          const score=Math.hypot(point.x-(x+.5)*gridSize,point.y-(y+.5)*gridSize)+(grid.cost[i]===10?0:95);
          if(!targets.has(cell)||targets.get(cell).score>score)targets.set(cell,{point,score});
        }
        for(const [i,{point}] of [...targets].sort(([a],[b])=>a-b)){
          if(getExplorationProgress().cells[i].lit)continue;
          setMoveTargetFromClick(point,null,true);
          for(let tick=0;tick<2800&&state.moveTarget;tick++)updateGameMovement(1/30);
        }
        setGameNotice("");queueDraw();
        const final=getExplorationProgress();
        return [final.totalCells,final.percent,countPhotos(state.gameData),readJourney().visited.length];
      });
      assert.deepEqual(result,[which==="ustc"?55:19,100,0,0]);
      await page.waitForFunction(()=>actorHit && !state.moveTarget);
      await snap("all-cells-"+which);
      assert.equal(await ev(()=>{
        const top=els.mapActions.getBoundingClientRect().top-els.mapCanvas.getBoundingClientRect().top;
        return actorHit.y+actorHit.h+5<top && actorHit.y>=0;
      }),true);
    }
  }
  async function allLayouts({ev}){
    // Lay out one example of each theme against the live collision solver
    // across phone, landscape and desktop canvas proportions.
    await ev(async()=>{
      for(const src of ["./assets/study.webp","./assets/venue-objects.webp","./assets/campus-rooms.webp"]){
        actorArt(src);
        await spriteBook.get(src).decode();
      }
    });
    const {count,issues}=await ev(()=>{
      const issues=[],examples=new Map(),game=state.gameData;
      const canvas=document.createElement("canvas");
      canvas.width=canvas.height=4;
      const ctx=canvas.getContext("2d");
      for(const site of readJourney().sites){
        const b=getOrCreateBuildingMemory(site.id);
        game.selectedBuildingId=b.id;
        game.location={kind:"building",buildingId:b.id};
        for(const type of getBuildingRule(b).rooms){
          const room=normalizeRoom({type,name:type}),theme=roomTheme(room);
          if(!examples.has(theme))examples.set(theme,[b,room]);
        }
      }
      const sizes=[[390,473],[1051,836],[320,284],[320,195],[360,666],[920,355],[580,240],[970,224]];
      for(const [theme,[b,room]] of examples) {
        b.rooms=[room];
        game.selectedBuildingId=b.id;
        game.selectedRoomId=room.id;
        game.location={kind:"building",buildingId:b.id,roomId:room.id};
        const cell={x:0,y:0,width:1000,height:1000,room};
        for(const [w,h] of sizes){
          const art=drawInteriorFloorPattern(ctx,0,0,w,h,0,room);
          setupIndoorFloor(b,cell,art);
          const stage=visibleFloor();
          const issue=m=>issues.push([theme,w,h,m]);
          if(!stage){issue("no floor");continue;}
          const {fixtures,component,grid}=stage;
          const a=roomArrival(room),spawn={x:1000*a.x,y:1000*a.y};
          if(grid.region[grid.at(spawn)]!==component)issue("cannot spawn");
          if(theme==="swim" && grid.cost[grid.at({x:500,y:315})])issue("can walk on water");
          for(const f of fixtures){
            if(!footOfProp(stage,f))issue("no path "+f.key);
            if(f.x< -25||f.y< -25||f.x+f.w>1025||f.y+f.h>1025)issue("offscreen "+f.key);
            if(!(indoorObjects[f.id]||venueObjects[f.id-15]))issue("missing "+f.id);
          }
          const x=theme==="bedroom"?680:690,y=theme==="bedroom"?595:640;
          if(fixtures.some(f=>x>=f.x&&x<f.x+f.w&&y>=f.y&&y<f.y+f.h))issue("host overlap");
        }
      }
      return {count:examples.size,issues};
    });
    assert.ok(count>=33);
    assert.deepEqual(issues,[]);
  }
  return [
    ["full exploration on foot with a clear camera at map edges",()=>play(true,mapCoverage)],
    ["indoor interactions and walkable starts at 8 aspect ratios",()=>play(true,allLayouts)],
    ["232 landmarks, 18 named courts and compatible rooms",()=>play(false,variants)],
    ["photo, room marker, seat and unified guide on mobile",()=>play(true,seatAndAlbum)],
    ["same-name districts and remote conversation history",()=>play(true,places)],
    ["court practice and observatory - touch",()=>play(true,practice)],
    ["court practice and observatory - mouse",()=>play(false,practice)],
    ["prior map artwork, explicit bases and old room names",()=>play(false,compatibility)],
    ["order matching, route variety and saved expanded menu",()=>play(false,prices)]
  ];
};
