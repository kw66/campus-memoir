// Uses the parent harness's isolated browser, generated photos and test storage only.
const assert=require("node:assert/strict");
const fs=require("node:fs");
module.exports=(browser,setup)=>{
  const bootHigh=h=>h.boot('[data-start="gaoxin"]');
  const finish=h=>h.ev(()=>advanceTime(43000));
  async function visit(h,title){
    await h.ev(name=>{
      const s=readJourney().sites.find(q=>q.title===name);
      if(!s)throw Error("Missing test site "+name);
      walkToSite(s);
      advanceTime(43000);
    },title);
    if(!await h.ev(()=>isInsideBuildingView()))await h.act("visitBuilding");
    assert.equal(await h.ev(()=>readJourney().here?.title),title);
  }
  async function shuttle(h,key){
    await h.click("#schoolButton");await h.click('[data-stop="'+key+'"]');
    assert.equal(await h.ev(()=>currentDistrict().key),key);
  }
  async function journal(h,tab){
    await h.click("#journeyButton");await h.click('[data-page="'+tab+'"]');
  }
  async function history(){
    const h=await setup(browser,true);
    const {context,page:p,click,act,ev,photo,snap,reload}=h;
    await bootHigh(h);
    await visit(h,"图书教育中心A区");
    await click("#leaveBuilding");await shuttle(h,"east");
    assert.equal(await ev(()=>readJourney().label),"去东区图书馆");
    await act("nextGoal");await finish(h);
    assert.equal(await ev(()=>currentDistrict().key),"east");
    await visit(h,"图书教育中心A区");await act("addRoom");await act("meet");
    await click("#chatTopics button:nth-child(2)");await click("[data-keepsake]");await click("#chatClose");
    await click("#mapPhotoButton");await click("#leaveBuilding");
    await visit(h,"学生公寓3号楼");await click("#leaveBuilding");
    await visit(h,"1号学科楼A区");await click("#leaveBuilding");await shuttle(h,"east");
    await click("#journeyButton");
    const print=await p.waitForSelector("#journeyPrint canvas");
    assert.match(await print.getAttribute("aria-label"),/高新校区.*图书教育中心A区/);
    await click('[data-page="places"]');await snap("return-everywhere");
    for(const kind of ["interiorSpot","item","venue","person"]){
      const back=async verb=>'[data-'+verb+'="'+await ev(k=>journeyRecords.findIndex(r=>r.context.kind===k),kind)+'"]';
      if(kind==="interiorSpot"){
        await Promise.all([p.waitForEvent("filechooser"),click(await back("add"))]);
        await photo("#journeyPhotoInput");
        await p.waitForFunction(()=>byId("journeyDialog").open && countPhotos(state.gameData)===1);
        await click(await back("show"));await click("#viewerWalk");
      }else await click(await back("back"));
      await finish(h);
      assert.equal(await ev(()=>getSelectedRoom()?.name),"阅览室");
      if(kind==="interiorSpot")assert.equal(await ev(()=>getSelectedInteriorInteractionTarget()?.kind),kind);
      if(kind==="item") {
        assert.equal(await ev(()=>getSelectedItem().name),"纸船书签");
        assert.equal(await p.locator(".item-name .gift-art").count(),1);
      }
      if(kind==="person")break;
      await click("#leaveBuilding");await shuttle(h,"east");await journal(h,"places");
    }
    assert.deepEqual(await ev(()=>[memoryUI.roomTab,getSelectedPerson().name,readJourney().done]),["people","阿舟",4]);
    await snap("return-contact");
    await click(".profile-tools summary");await act("deletePerson");await click("#memoryProceed");
    await p.waitForFunction(()=>!state.confirming && !localSave.writing && !campusPeople().length);
    await reload();
    assert.deepEqual(await ev(()=>[readJourney().done,campusPeople().length,countPhotos(state.gameData)]),[4,0,1]);
    await click('[data-tab="room"]');await click(".room-options summary");await act("deleteRoom");await click("#memoryProceed");
    await p.waitForFunction(()=>!state.confirming&&!localSave.writing&&!getSelectedRoom());
    await reload();
    assert.deepEqual(await ev(()=>[readJourney().done,countPhotos(state.gameData)]),[4,0]);
    await context.close();
  }
  async function pickScene(h,zone){
    const button='[data-encounter="'+zone+'"]';
    await h.click(button);
    if(await h.page.isVisible("#journeyDialog"))await h.click("#journeyContent .field-invite + .main");
    await finish(h);await h.page.waitForSelector("#finderScene");
    assert.equal(await h.ev(()=>currentDistrict().key),zone);
  }
  async function roll(mobile){
    const h=await setup(browser,mobile,false,false,true);
    const {context,click,act,page:p,ev,snap,reload}=h;
    await bootHigh(h);
    await p.waitForFunction(()=>natureScene?.grid===campusWays());
    await ev(()=>setGameNotice(""));await snap("camera-start");
    await click(".scene-bookmark");
    await snap("invitation");
    await pickScene(h,"gaoxin");
    await snap("focus");
    await click("#fieldPlus");
    await p.focus("#finderScene");
    await p.keyboard.press("ArrowLeft");
    await click("#fieldShutter");
    await p.fill("#fieldNote","只给自己的那句话");
    await click("#fieldKeep");
    await snap("printed-shot");
    assert.deepEqual(await ev(()=>[state.gameData.life.materials,countPhotos(state.gameData),readJourney().done]),[6,0,0]);
    const saved=await ev(()=>({...episodeFrame(currentScene())}));
    assert.ok(saved.x>.64 && saved.zoom>1.08);
    const [file]=await Promise.all([p.waitForEvent("download"),click("#fieldKeep")]);
    const png=fs.readFileSync(await file.path());
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1080,1400]);
    await click("#fieldRetake");await click("#fieldAuto");
    await p.fill("#fieldNote","没有保存的内容");await click("#fieldClose");
    await reload();
    assert.deepEqual(await ev(()=>episodeFrame(currentScene())),saved);
    await visit(h,"图书教育中心A区");await act("addRoom");await act("meet");
    assert.ok(await ev(()=>getSelectedPerson().experiences.some(q=>q.id==="field-gaoxin")));
    await p.fill("#chatEntry","还记得那张画片吗？");await click("#chatSend");
    assert.match(await p.innerText("#chatLog"),/领航|侧脸/);
    assert.doesNotMatch(await ev(()=>JSON.stringify(conversationMessages(dialogue.conversation,{},"你好"))),/只给自己的/);
    await click("#chatClose");await click("#leaveBuilding");
    await journal(h,"frames");await click('[data-encounter="gaoxin"]');
    await click("#fieldRetake");await click("#fieldAuto");await click("#fieldKeep");
    assert.equal(await ev(()=>state.gameData.life.materials),7);
    await click("#fieldAlbum");
    for(const zone of ["east","west","central"]){
      await pickScene(h,zone);await click("#fieldAuto");await click("#fieldKeep");await click("#fieldAlbum");
    }
    assert.deepEqual(await ev(()=>[state.gameData.life.frames.length,state.gameData.life.materials,countPhotos(state.gameData)]),[4,10,0]);
    await snap("fieldbook");await click("#journeyDialog [data-exit]");
    await click("#homeButton");await h.boot('[data-story*="jimei"]');
    await journal(h,"frames");
    assert.equal(await p.locator("[data-encounter]").count(),1);
    await pickScene(h,"jimei");await click("#fieldAuto");await click("#fieldKeep");
    await click("#fieldClose");await reload();
    assert.deepEqual(await ev(()=>[state.gameData.life.frames.map(f=>f.zone),countPhotos(state.gameData),readJourney().done]),[["jimei"],0,0]);
    await context.close();
  }

  async function furnished(mobile) {
    const h=await setup(browser,mobile);
    const {context,page:p,click,act,ev,reload,snap}=h;
    await bootHigh(h);
    await journal(h,"frames");
    await pickScene(h,"gaoxin");await click("#fieldAuto");await click("#fieldKeep");await click("#fieldClose");
    async function object(id){
      await p.waitForFunction(()=>visibleFloor()?.room===getSelectedRoom());
      const [x,y]=await ev(id=>{
        const q=visibleFloor().fixtures.find(t=>t.id===id);
        const a=interiorToScreen({x:q.x+q.w*.5,y:q.y+q.h*.5});
        const r=els.mapCanvas.getBoundingClientRect();
        return [r.left+a.x,r.top+a.y];
      },id);
      if(mobile)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
      const clear=await ev(()=>{
        for(let i=0;i<800&&state.moveTarget;i++){
          updateGameMovement(1/60);
          const {grid}=visibleFloor();
          if(!grid.cost[grid.at(getInteriorPlayer())])return false;
        }
        return true;
      });
      assert.equal(clear,true);
      await p.waitForSelector("#fixtureDialog[open]");
    }
    await visit(h,"学生公寓3号楼");await act("addRoom");
    await object(0);await snap("desk-choice");
    await click('[data-fixture="favorite"]');
    await object(2);await click('[data-fixture="gaoxin"]');
    await ev(()=>setGameNotice(""));await snap("magnet");
    await act("toggleRoom");await p.selectOption('[data-game-field=newRoomType]',"自习室");await act("addRoom");
    assert.equal(await ev(()=>focusCell()?.room.name),"自习室");
    await click("#floorMode");assert.equal(await ev(()=>focusCell()),null);
    await click("#floorMode");await click("#leaveBuilding");
    await visit(h,"1号学科楼A区");await act("addRoom");
    await object(6);assert.equal(await p.locator("#droneShot").count(),1);await snap("aerial");
    await click("[data-fixture=close]");await reload();
    await journal(h,"places");
    assert.match(await p.innerText(".record-row:first-child"),/常用座位/);
    await click('[data-back="0"]');await finish(h);
    await p.waitForFunction(()=>!!visibleFloor());
    await finish(h);
    assert.deepEqual(await ev(()=>{
      const f=visibleFloor(),q=f.fixtures.find(t=>t.key===myPlace(f.room));
      return [getSelectedRoom().name,getSelectedRoom().magnet,distance(getInteriorPlayer(),footOfProp(f,q))<6];
    }),["寝室","gaoxin",true]);
    await snap("back-at-desk");
    await context.close();
  }
  async function travel(){
    const h=await setup(browser);
    const {context,page:p,ev,click,boot,snap}=h;
    await p.emulateMedia({reducedMotion:"reduce"});
    await boot('[data-start="east"]');
    const target=await ev(()=>{
      const s=readJourney().sites.find(r=>r.title==="西区图书馆");
      walkToSite(s);return state.moveTarget;
    });
    await click("#rideButton");await click('[data-ride="scooter"]');
    await p.waitForFunction(()=>guidedPath?.walked>20);
    await p.mouse.move(350,240);await p.mouse.wheel(0,74);await p.waitForFunction(()=>state.freeView);
    assert.deepEqual(await ev(()=>state.moveTarget),target);
    await click("#pathFollow");await snap("shuttle-route");await click("#pathEnd");
    assert.deepEqual(await ev(()=>[state.moveTarget,guidedPath,state.freeView]),[null,null,false]);
    await shuttle(h,"gaoxin");
    await p.waitForFunction(()=>picks.some(k=>k.title==="招呼陆鸣"));
    await click("#rideButton");
    const pt=await ev(()=>{const b=picks.find(k=>k.title==="招呼陆鸣"),r=els.mapCanvas.getBoundingClientRect();return [r.left+b.x+b.w/2,r.top+b.y+b.h/2];});
    await p.mouse.click(...pt);await click("#passerGuide");
    assert.ok(await ev(()=>guidedPath.guide.trail.every((q,i,v)=>i===0||campusWays().clear(v[i-1],q))));
    await ev(()=>advanceTime(920));await snap("classmate");
    await finish(h);assert.equal(await ev(()=>waitingGuide?.label),"陆鸣");
    await context.close();
  }
  async function resumeTrip(){
    const h=await setup(browser,true);
    const {context,page:p,click,act,ev,snap,boot}=h;
    await p.setViewportSize({width:568,height:320});
    const fits=selectors=>ev(list=>list.every(q=>{
      const element=document.querySelector(q),r=element.getBoundingClientRect();
      return r.width>0 && r.height>0 && r.top>=0 && r.left>=0 && r.right<=innerWidth+.5 && r.bottom<=innerHeight+.5;
    }),selectors);
    const menu=["#firstLook","[data-start=gaoxin]","[data-story*=jimei]","#homeInfo","#manageCampus"];
    assert.equal(await fits(menu),true);
    await snap("compact-cover");
    await p.setViewportSize({width:390,height:844});
    await click("#firstLook");await click('[data-look="5"]');await click("#lookDone");
    await bootHigh(h);
    for(const place of ["学生公寓3号楼","1号学科楼A区"]){await visit(h,place);await click("#leaveBuilding");}
    await visit(h,"图书教育中心A区");await act("addRoom");await act("meet");
    await click("#chatTopics button:nth-child(2)");await click(".chat-post");
    await p.waitForSelector("#journeyPrint canvas");
    for(const [width,height] of [[320,568],[568,320],[390,844]]){
      await p.setViewportSize({width,height});await p.waitForTimeout(200);
      assert.ok(await fits(["#journeyPrint canvas","#followJourney","#savePostcard"]));
    }
    await click("#journeyDialog [data-exit]");await h.flush();
    const welcome=async()=>{
      const link=new URL(p.url());link.searchParams.set("cover","1");
      await p.goto(link.href);await p.waitForSelector("[data-resume]");
    };
    await welcome();
    assert.match(await p.innerText("[data-resume]"),/高新校区.*阅览室/);
    assert.match(await p.innerText("#firstLook"),/厦门理工初始形象[\s\S]*天选之人/);
    await snap("welcome-back");
    await p.setViewportSize({width:568,height:320});
    assert.equal(await fits([...menu,"[data-resume]"]),true);
    await snap("compact-return");
    await p.setViewportSize({width:390,height:844});
    await click("#firstLook");await click('[data-look="3"]');await click("#lookDone");
    await boot('[data-story*="jimei"]');
    assert.deepEqual(await ev(()=>[state.gameData.player.look,readJourney().done]),[3,0]);
    await click("#homeButton");await boot('[data-story*="ustc"]');
    assert.deepEqual(await ev(()=>[state.gameData.player.look,getSelectedRoom().name,readJourney().done]),[5,"阅览室",4]);
    await context.close();
  }
  async function roomAnchors(){
    const h=await setup(browser,true);
    const {context,page:p,click,act,ev,photo,reload,snap}=h;
    await bootHigh(h);
    await visit(h,"学生公寓3号楼");
    for(let i=0;i<6;i++){
      if(i)await act("toggleRoom");
      await act("addRoom");
    }
    await click("#mapPhotoButton");
    await ev(()=>{state.activeGameFileTarget="interiorSpot";});
    await photo("#roomPhotoInput");
    const info=()=>ev(()=>{
      const building=getSelectedBuildingMemory(),room=building.rooms.at(-1);
      const pin=room.spots[0],player=getInteriorPlayer();
      return [getSelectedRoom()===room,getInteriorCellForPoint(pin)?.room===room,
        getInteriorCellForPoint(player)?.room===room,room.spots[0].photos[0].name,
        getInteriorSpotDateValue(pin)===getLocalDateKey(),getPhotoDateLabel(pin.photos[0])===pictureDate()];
    });
    const valid=[true,true,true,"virtual-640.png",true,true];
    await h.flush();assert.deepEqual(await info(),valid);
    await p.setViewportSize({width:844,height:390});await p.waitForTimeout(320);
    assert.deepEqual(await info(),valid);
    await reload();assert.deepEqual(await info(),valid);await snap("sixth-room");
    await click("#leaveBuilding");await journal(h,"places");
    const spot=await ev(()=>journeyRecords.findIndex(q=>q.context.kind==="interiorSpot"));
    await click('[data-back="'+spot+'"]');await finish(h);
    assert.deepEqual(await info(),valid);
    // A legacy sixth room laid out with four columns should retain its own
    // coordinates, including on a three-column screen.
    assert.deepEqual(await ev(()=>{
      const game=normalizeGameData(state.gameData),id=game.location.buildingId;
      const old=game.buildings[id];delete old.floorColumns;
      const q={x:373.75,y:752.5};
      Object.assign(old.rooms[5].spots[0],q);Object.assign(old.interiorPlayer,q);
      const b=normalizeGameData(game).buildings[id],s=b.rooms[5].spots[0];
      return [b.floorColumns,s.x,s.y,getInteriorCellForPoint(s,b).room===b.rooms[5],
        getIsoDateInputValue(dateInputValueToIso("2020-05-17")),
        getIsoDateInputValue("2020-05-17T23:16:05.870Z")===getLocalDateKey(new Date("2020-05-17T23:16:05.870Z"))];
    }),[4,373.75,752.5,true,"2020-05-17",true]);
    await context.close();
  }
  async function market(){
    const h=await setup(browser,true);
    const {context,page:p,click,act,ev,snap,reload}=h;
    await bootHigh(h);
    await visit(h,"图书教育中心A区");
    await act("addRoom");await act("meet");
    await click("#chatTopics button:nth-child(2)");await click("[data-keepsake]");
    await click("#chatClose");await click("#leaveBuilding");
    const build=async kind=>{
      await journal(h,"craft");
      await click('[data-make="'+kind+'"]');await click("#buildSet");
    };
    const tour=async()=>{
      for(const place of ["学生公寓3号楼","1号学科楼A区"]){
        await visit(h,place);await click("#leaveBuilding");
      }
    };
    const cash=()=>ev(()=>state.gameData.life.materials);
    await build("coffee");
    await tour();
    assert.equal(await ev(()=>readJourney().task),"serve");
    await click("#journeyButton");await click("#followJourney");
    assert.match(await p.innerText(".counter-order"),/阿舟/);
    await snap("cafe-ask");
    await click('[data-pick="1"]');
    assert.match(await p.innerText('[data-op="serve"]'),/冰美式/);
    const stock=await cash();
    await click('[data-op="serve"]');
    assert.equal(await cash(),stock+1); // A cold drink for a guest who asked for warmth still pays the base price.
    assert.match(await p.innerText(".counter-letter"),/冰块/);
    await snap("cafe-thanks");
    await click("#journeyDialog [data-exit]");
    await build("florist");await reload();
    await tour();
    assert.deepEqual(await ev(()=>state.gameData.life.items.map(s=>s.visits.length)),[0,2]);
    await journal(h,"craft");await click("[data-focus]");
    await snap("florist-ask");
    assert.match(await p.innerText('[data-op="serve"]'),/小雏菊/);
    await click('[data-op="serve"]');await snap("florist-thanks");
    await reload();
    assert.deepEqual(await ev(()=>state.gameData.life.items.map(s=>[s.orders,s.lastPick])),[[1,1],[1,0]]);
    assert.match(await ev(()=>campusPeople()[0].experiences.map(q=>q.text).join("")),/冰美式.*小雏菊/);
    assert.equal(await ev(()=>countPhotos(state.gameData)),0);
    // Repeated visits to the same building must not fill multiple queues.
    assert.deepEqual(await ev(()=>{
      const life=state.gameData.life;
      const [a,b]=readJourney().sites;
      return [a,a,b,a,b].map(site=>{
        workshopVisit(site,false);
        return life.items.map(s=>s.visits.length);
      });
    }),[[1,0],[1,0],[2,0],[2,1],[2,2]]);
    await context.close();
  }
  return [
    ["permanent stamps, cross-district itinerary and indoor photo return",history],
    ["field notes and personal caption privacy - desktop",()=>roll(false)],
    ["field notes and personal caption privacy - phone",()=>roll(true)],
    ["furniture, magnet and saved seat - desktop",()=>furnished(false)],
    ["furniture, magnet and saved seat - phone",()=>furnished(true)],
    ["vehicle and camera continuity on a guided walk",travel],
    ["two counters, visitor choices and shared memories",market],
    ["six-room pins across rotation, old grids and local dates",roomAnchors],
    ["compact cover, last stamp in chat and independent player looks",resumeTrip]
  ];
};
