// Isolated world tests. All identities, imported files and network replies are synthetic.
const assert=require("node:assert/strict");
module.exports=(browser,setup)=>{
  async function travel(h,title){
    const reached=await h.ev(name=>{
      const s=readJourney().sites.find(s=>s.title===name);
      if(!s)throw Error(name+" is absent");
      walkToSite(s);
      updateGameMovement(0);
      for(let f=0;f<3000&&state.moveTarget;f++)updateGameMovement(1/60);
      if(!isInsideBuildingView())visitBuilding(s.id);
      return readJourney().here?.title || state.gameNotice;
    },title);
    assert.equal(reached,title);
  }
  async function roadside(){
    const {context,page:p,boot,ev,click,act,snap,reload}=await setup(browser,true);
    await p.emulateMedia({reducedMotion:"reduce"});
    for(const school of ["ustc","jimei"]){
      await boot('[data-story*="'+school+'"]');
      await p.waitForFunction(()=>natureScene?.grid===campusWays() && natureScene?.walkers?.length===3);
      const taps=await ev(()=>{
        const canvas=els.mapCanvas.getBoundingClientRect();
        return picks.filter(k=>wildlifeKinds.some(v=>k.title===v[0])).map(k=>{
          const x=k.x+k.w/2,y=k.y+k.h/2;
          return [canvas.left+x,canvas.top+y,markerUnderPointer({x,y})===k,wildlifeKinds.find(v=>k.title===v[0])[1]];
        }).filter(([x,y,top])=>top && document.elementFromPoint(x,y)===els.mapCanvas);
      });
      assert.ok(taps.length);
      const [x,y,,message]=taps[0];
      await p.touchscreen.tap(x,y);
      assert.equal(await p.textContent("#toast"),message);
      assert.deepEqual(await ev(()=>[state.moveTarget,readJourney().visited.length,countPhotos(state.gameData)]),[null,0,0]);
      await snap("animal-"+school);
      const matches=await ev(()=>{
        const sites=readJourney().sites;
        return natureScene.walkers.map(w=>{
          const target=sites.find(q=>q.region.name===w.name && districtForSite(q.id)===currentDistrict(w.a));
          if(!target || campusCategory(target.building,target.region)!==w.role)return false;
          for(let i=0;i<=40;i++){
            const pt={x:w.a.x+(w.b.x-w.a.x)*i/40,y:w.a.y+(w.b.y-w.a.y)*i/40};
            if(behindCampusRoof(pt,campusFootprints(campusBlueprint()).blocks,8))return false;
          }
          return true;
        });
      });
      assert.deepEqual(matches,[true,true,true]);
      const [px,py]=await ev(()=>{
        const k=picks.find(q=>q.title==="招呼陆鸣"),r=els.mapCanvas.getBoundingClientRect();
        return [r.left+k.x+k.w/2,r.top+k.y+k.h/2];
      });
      await p.touchscreen.tap(px,py);
      assert.equal(await p.innerText("#passerTitle"),"陆鸣");
      const site=await p.innerText("#passerGuide");
      await click("#passerGuide");
      assert.deepEqual(await ev(()=>[campusPeople().length,readJourney().done]),[0,0]);
      await ev(()=>{for(let i=0;i<4000&&state.moveTarget;i++)updateGameMovement(1/60)});
      if(!await ev(()=>isInsideBuildingView()))await act("visitBuilding");
      assert.ok(site.endsWith(await ev(()=>readJourney().here.title)));
      await act("addRoom");await act("meet");
      assert.equal(await p.innerText("#chatName"),"陆鸣");
      assert.match(await p.innerText("#chatLog"),/小飞机/);
      assert.ok(await ev(()=>getSelectedPerson().experiences.some(e=>e.id.startsWith("walk-"))));
      assert.equal(await ev(()=>readJourney().done),2);
      await p.fill("#chatEntry","你还记得我们一起约好去哪儿吗？");
      await click("#chatSend");
      assert.match(await p.innerText("#chatLog"),/约好一起去/);
      await click("#chatClose");
      await reload();
      assert.deepEqual(await ev(()=>[campusPeople().length,readJourney().done,campusPeople()[0].experiences.map(e=>e.id.split("-")[0])]),[1,3,["walk","hello"]]);
      await act("meet");
      await p.fill("#chatEntry","还记得我们约好去哪儿吗？");
      await click("#chatSend");
      assert.ok(await ev(()=>getSelectedPerson().chat.at(-1).text.includes("约好一起去")));
      await click("#chatClose");
      await click("#leaveBuilding");
      await click("#homeButton");
    }
    await context.close();
  }
  async function memorySafety(){
    const h=await setup(browser);
    const {context,page:p,ev,click,act,boot,photo,reload,snap}=h;
    const calls=[];
    let status=200;
    await p.route("https://vision.example.test/**",async route=>{
      const r=route.request();
      const headers={"access-control-allow-origin":"*","access-control-allow-headers":"content-type,authorization","access-control-allow-methods":"POST,OPTIONS"};
      if(r.method()==="OPTIONS")return route.fulfill({status:204,headers});
      const body=r.postDataJSON();
      calls.push(body);
      const code=status;
      if(code===202)await new Promise(resolve=>setTimeout(resolve,300));
      return route.fulfill({status:code,headers,json:{choices:[{message:{content:"周五一起画向日葵。"}}]}}).catch(()=>{});
    });
    await boot('[data-story*="ustc"]');
    await travel(h,"图书教育中心A区");
    await act("addRoom");await act("meet");
    assert.equal(await p.innerText("#chatName"),"阿舟");
    assert.ok(await p.isVisible("#chatLog .greeting"));
    await click("#chatTopics button:nth-child(2)");
    await click("[data-keepsake]");
    await click("#friendBook");
    await p.fill("#friendMemo","私下约好看流星");
    await click("#friendSave");
    await p.fill("#chatEntry","还记得我们一起做过的事吗？");
    await click("#chatSend");
    assert.match(await p.innerText("#chatLog"),/私下约好看流星/);
    await click("#chatOptions");await p.selectOption("#chatProvider","custom");
    await p.fill("#chatEndpoint","https://vision.example.test/v1");
    await p.fill("#chatModel","fiction");
    await p.fill("#chatKey","dummy-vision-secret");
    await click("#chatApply");
    async function send(message){
      await p.fill("#chatEntry",message);await click("#chatSend");
      await p.waitForFunction(()=>!dialogue.conversation?.request);
    }
    await send("你好");
    assert.equal(calls.length,1);
    assert.doesNotMatch(JSON.stringify(calls),/私下约好|dummy-vision-secret|image_url/);
    await click("#friendBook");await click("#importPane summary");
    await p.setInputFiles("#sourceText",{name:"fiction.jsonl",mimeType:"text/plain",buffer:Buffer.from(JSON.stringify({text:"source-only-123"}))});
    await p.waitForFunction(()=>byId("importSource").value.includes("source-only-123"));
    await photo("#sourcePicture",1450);
    await p.waitForFunction(()=>!!friendSession.preview);
    assert.equal(calls.length,1);
    assert.equal(await ev(()=>countPhotos(state.gameData)),0);
    assert.equal(await ev(()=>byId("photoDraft").querySelector("img").naturalWidth),1024);
    status=401;await click("#makeSummary");await p.waitForFunction(()=>!friendSession.controller);
    assert.match(await p.innerText("#importReport"),/密钥/);
    assert.match(await p.inputValue("#importSource"),/source-only-123/);
    status=202;await click("#makeSummary");await click("#cancelSummary");
    await p.waitForTimeout(370);
    assert.ok(await p.isHidden("#summaryDraft"));
    status=200;await click("#makeSummary");await p.waitForSelector("#summaryText");
    const summary=calls.at(-1);
    assert.equal(summary.messages.length,2);
    assert.match(summary.messages[1].content[1].image_url.url,/^data:image\/jpeg;base64,/);
    assert.doesNotMatch(JSON.stringify(summary),/私下约好|纸船|阿舟/);
    assert.equal(await ev(()=>getSelectedPerson().memo),"私下约好看流星");
    await snap("memory-preview");
    await p.fill("#summaryText","一起在桥边画画");
    await p.fill("#friendMemo","");
    await click("#applyDraft");await p.check("#friendShare");await click("#friendSave");
    assert.ok(await ev(()=>!friendSession&&!byId("importSource").value&&!byId("photoDraft").querySelector("img").hasAttribute("src")));
    await send("再来坐坐");
    assert.match(calls.at(-1).messages[0].content,/一起在桥边画画/);
    assert.match(calls.at(-1).messages[0].content,/纸船书签/);
    assert.doesNotMatch(JSON.stringify(calls.at(-1)),/source-only|image_url|base64|私下约好/);
    await click("#chatClose");
    await click('[data-tab="people"]');await act("toggleRecord");await p.fill('[data-game-field="newPersonName"]',"小圆");
    await act("addPerson");await act("talk");
    await send("说句话吧");
    assert.match(calls.at(-1).messages[0].content,/小圆/);
    assert.doesNotMatch(JSON.stringify(calls.at(-1)),/纸船|桥边画画|私下约好|source-only/);
    await click("#chatClose");
    await travel(h,"图书教育中心B区");await act("addRoom");await act("meet");
    assert.ok(await ev(()=>dialogue.conversation.homeRoom?.people.includes(dialogue.conversation.person)));
    await send("换个地方聊");
    assert.match(calls.at(-1).messages[0].content,/图书教育中心B区/);
    await click("#chatClose");await reload();
    assert.deepEqual(await ev(()=>[campusPeople().filter(p=>p.name==="阿舟").length,campusPeople().find(p=>p.name==="阿舟").memo,dialogue.active]),[1,"一起在桥边画画","local"]);
    assert.doesNotMatch(await ev(async()=>JSON.stringify([await portableGame(state.selectedSchoolId),localStorage,sessionStorage])),/source-only|dummy-vision-secret|vision.example.test|data:image\/jpeg;base64/);
    await context.close();
  }
  async function buildingAndClimate(mobile) {
    const h=await setup(browser,mobile);
    const {context,page:p,ev,click,snap,act,reload}=h;
    await p.emulateMedia({reducedMotion:"reduce"});
    await click("#firstLook");
    assert.equal(await p.locator("#lookOptions button").count(),14);
    assert.equal(await ev(()=>playerStyles.some(a=>/cursed-|special-/.test(a.id))),false);
    await click('[data-look="5"]');await click("#lookDone");
    await click('[data-start="gaoxin"]');
    await p.waitForFunction(()=>state.mapImage&&!state.pocketLoading&&!state.loadingSchool);
    assert.equal(await ev(()=>state.gameData.player.look),5);
    assert.equal(await p.isVisible("#editorToggleButton"),false);
    assert.equal(await p.isVisible("#newCampus"),false);
    await ev(()=>setGameNotice(""));
    await p.waitForFunction(()=>natureScene?.list?.length);
    assert.equal(await ev(()=>{
      const allKinds=new Set();
      const grid=campusWays();
      for(const r of natureScene.list) {
        allKinds.add(r.kind);
        for(let f=0;f<60;f++){
          const pt=residentPose(r,f*.54);
          if(r.area?!pointInPolygon(pt,r.area):!grid.cost[grid.at(pt)])return false;
        }
      }
      return allKinds.size===5;
    }),true);
    await snap("new-game");
    await click("#timeButton");await click('[data-season="spring"]');await click('[data-hour="night"]');await click("#timeDone");
    await p.waitForFunction(()=>climateScene?.key.includes("spring|night"));
    await snap("new-night");
    await ev(()=>{state.view.scale=.31;updateZoomReadout();queueDraw()});
    await click("#schoolButton");await snap("new-shuttle");
    const stop=await ev(()=>{
      const layout=campusFootprints(USTC_WORLD),p=layout.districts.find(z=>z.d.key==="east").stop;
      const r=byId("worldPreview").getBoundingClientRect();
      const scale=Math.min(r.width/layout.width,r.height/layout.height);
      return [r.left+r.width/2+(p.x-layout.width/2)*scale,r.top+r.height/2+(p.y-layout.height/2)*scale];
    });
    if(mobile)await p.touchscreen.tap(...stop);else await p.mouse.click(...stop);
    assert.ok(await ev(()=>state.view.scale>=.5 && !byId("shuttleDialog").open));
    assert.equal(await ev(()=>currentDistrict().key),"east");
    await click("#timeButton");await click('[data-hour="day"]');await click("#timeDone");
    await ev(()=>setGameNotice(""));
    await snap("new-east");
    await click("#schoolButton");await click('[data-stop="gaoxin"]');
    await click("#rideButton");await click('[data-ride="bike"]');
    assert.equal(await ev(()=>riding() && state.gameData.player.transport==="bike"),true);
    await click("#journeyButton");await click('[data-page="craft"]');
    await snap("new-make");
    await click('[data-make="florist"]');
    assert.ok(await ev(()=>document.querySelector(".info-panel").inert && document.querySelector(".topbar").inert));
    await p.keyboard.press("Escape");
    assert.ok(await ev(()=>!placing && !document.querySelector(".topbar").inert));
    assert.equal(await ev(()=>state.gameData.life.materials),5);
    await click("#journeyButton");await click('[data-page="craft"]');await click('[data-make="coffee"]');
    await p.waitForFunction(()=>!!placing);
    await snap("new-building");
    const suggestion=await ev(()=>placing.point);
    await ev(()=>aimPlacement({x:0,y:0}));
    assert.equal(await p.isDisabled("#buildSet"),true);
    assert.equal(await ev(()=>state.gameData.life.materials),5);
    await ev(p=>aimPlacement(p),suggestion);await click("#buildSet");
    assert.deepEqual(await ev(()=>[state.gameData.life.items.length,state.gameData.life.materials]),[1,1]);
    await travel(h,"1号学科楼A区");
    assert.equal(await p.inputValue('[data-game-field="newRoomType"]'),"计算机工位");
    await act("addRoom");await ev(()=>setGameNotice(""));await snap("new-computing");
    await act("meet");await click("#chatTopics button:nth-child(2)");await click("#chatClose");
    await click("#leaveBuilding");
    await travel(h,"1号学科楼A区");
    assert.deepEqual(await ev(()=>[state.gameData.life.items[0].visits.length,state.gameData.life.materials]),[1,2]);
    await click("#leaveBuilding");
    await travel(h,"学生公寓3号楼");
    await act("addRoom");await ev(()=>setGameNotice(""));await snap("new-dorm");
    assert.equal(await ev(()=>state.gameData.life.items[0].visits.length),2);
    await click("#journeyButton");await click('[data-page="craft"]');await click("[data-focus]");
    await click('[data-op="serve"]');
    assert.deepEqual(await ev(()=>[state.gameData.life.items[0].orders,state.gameData.life.materials,campusPeople()[0].experiences.some(e=>e.id.startsWith("shop-"))]),[1,5,true]);
    await click('[data-op="grow"]');await snap("new-coffee");
    await click('[data-op="find"]');
    await ev(()=>advanceTime(16000));
    assert.ok(await ev(()=>distance(state.gameData.player,state.gameData.life.items[0])<9));
    await reload();
    assert.deepEqual(await ev(()=>[state.gameData.life.items[0].level,state.gameData.life.season,state.gameData.life.materials,state.gameData.player.look]),[2,"spring",1,5]);
    await click("#journeyButton");await click('[data-page="craft"]');await click("[data-focus]");await click('[data-op="move"]');
    await click("#buildCancel");
    assert.deepEqual(await ev(()=>[state.gameData.life.items[0].x,state.gameData.life.items[0].y]),[suggestion.x,suggestion.y]);
    await click("#journeyButton");await click('[data-page="craft"]');await click("[data-focus]");await click(".recycle summary");await click('[data-op="recycle"]');
    assert.deepEqual(await ev(()=>[state.gameData.life.items.length,state.gameData.life.materials]),[0,9]);
    await click("#journeyDialog [data-exit]");
    await click("#homeButton");await click('[data-story*="jimei"]');
    await p.waitForFunction(()=>!state.loadingSchool&&!state.pocketLoading && currentDistrict()?.key==="jimei");
    assert.deepEqual(await ev(()=>[campusPeople().length,readJourney().done,state.gameData.life.materials]),[0,0,5]);
    await click("#homeButton");await click('[data-start="central"]');
    await p.waitForFunction(()=>!state.loadingSchool&&!state.pocketLoading && currentDistrict()?.key==="central");
    assert.deepEqual(await ev(()=>[state.schools.length,state.gameData.life.materials,campusPeople().length]),[2,9,1]);
    await context.close();
  }
  async function transfer(){
  const h=await setup(browser);
  const {context,page:p,ev,boot,click,photo,probe,reload}=h;
  await boot('[data-story*="ustc"]');
  await click("#mapPhotoButton");await photo();
  await ev(()=>{
    Object.assign(state.gameData.life,{hour:"dusk",season:"winter",items:[{id:"coffeeDemo",kind:"coffee",x:884,y:2223,level:2,visits:[],orders:3,line:""}]});
    state.gameData.player.look=7;
    markGameDirty();
  });
  await h.flush();
  probe.allow=true;
  const checks=await ev(async()=>{
    const school=getSelectedSchool(),map=await getMapImage(school.id);
    const manifest=await buildSchoolLibraryManifest(school,map);
    const data={...manifest,kind:"campus-memoir-school-package",mapImage:await blobToResourceRecord(map,school.mapImageName)};
    const other=await importSchoolPackageFile(null,{parsedData:data});
    state.gameData.life.items[0].orders++;
    markGameDirty();await flushProgress();
    return [other.id!==school.id,other.layoutKey,other.officialId,currentDistrict().key,(await getGameData(school.id)).life.items[0].orders,state.schools.length,countPhotos(state.gameData),countPhotos(await getGameData(school.id))];
  });
  assert.deepEqual(checks,[true,"campus-ustc-v4","","gaoxin",3,2,1,1]);
  await reload();
  assert.deepEqual(await ev(()=>[state.gameData.player.look,state.gameData.life.items[0].orders,state.gameData.life.season,!!campusWays(),!!campusBlueprint(),countPhotos(state.gameData)]),[7,4,"winter",true,true,1]);
  await click("#schoolButton");await click('[data-stop="east"]');assert.equal(await ev(()=>currentDistrict().key),"east");
  await context.close();
  }
  return [["campus copy retains its own map and photos",transfer],["memory review and private imports",memorySafety],
    ["campus living, seasons, construction and wildlife - desktop",()=>buildingAndClimate(false)],
    ["campus living, seasons, construction and wildlife - phone",()=>buildingAndClimate(true)],
    ["greet wildlife and follow the same classmate inside",roadside]];
};
