// Synthetic data only. The parent harness intercepts every resource and creates
// a new browser context for each check. No network key or real library is needed.
const assert=require("node:assert/strict");

module.exports=(browser,setup)=>{
  async function arrive(h) {
    const {page,click,act,ev}=h;
    if (await page.isVisible('[data-game-action="nextGoal"]')) await act("nextGoal");
    else {await click("#journeyButton");await click("#followJourney");}
    await ev(()=>advanceTime(12000));
    if (await ev(()=>state.gameData.location.kind==="campus")) await act("visitBuilding");
    assert.equal(await ev(()=>isInsideBuildingView()),true);
  }

  async function walkWithoutPhotos(mobile) {
    const h=await setup(browser,mobile);
    const {context,page:p,ev,click,act,snap,boot,photo,reload,probe}=h;
    await boot('[data-story="campus-ustc-v4"]');
    assert.equal(await ev(()=>readJourney().done),0);
    await snap("rpg-ustc");
    await click("#rideButton");await click('[data-ride="scooter"]');
    assert.equal(await ev(()=>riding()),true);
    await click("#mapPhotoButton");
    await p.fill('[data-game-field="photoSpotName"]',"永怀湖畔合影");
    await p.locator('[data-game-field="photoSpotName"]').blur();
    assert.equal(await ev(()=>getExplorationProgress().litCells),1);
    await arrive(h);
    assert.equal(await ev(()=>riding()),false);
    assert.equal(await ev(()=>readJourney().here.title),"图书教育中心A区");
    assert.equal(await ev(()=>readJourney().done),1);
    assert.equal(await p.locator('[data-game-field="newRoomType"] option[value="寝室"]').count(),0);
    assert.equal(await p.inputValue('[data-game-field="newRoomType"]'),"阅览室");
    await act("addRoom");
    assert.equal(await ev(()=>readJourney().done),2);
    await ev(()=>{setGameNotice("");queueDraw()});
    await snap("reading");
    const talk=await ev(()=>{const b=picks.find(b=>b.title?.includes("聊天")),r=els.mapCanvas.getBoundingClientRect();
      return b?[b.x+b.w/2+r.left,b.y+b.h/2+r.top]:null;});
    assert.ok(talk);
    if(mobile)await p.touchscreen.tap(...talk);else await p.mouse.click(...talk);
    assert.equal(await p.innerText("#chatName"),"阿舟");
    await click("#chatTopics button:nth-child(2)");
    assert.match(await p.innerText("#chatLog"),/小船/);
    await snap("story");
    await click("[data-keepsake]");
    await click("#chatClose");
    await act("meet");
    assert.equal(await p.locator("[data-keepsake]").count(),0);
    await click("#chatClose");
    assert.deepEqual(await ev(()=>[getSelectedRoom().people.length,getSelectedRoom().items.length,readJourney().done]),[1,1,3]);
    await click('[data-tab="items"]');
    await act("interactItem");
    assert.equal(await p.innerText("#keepsakeTitle"),"纸船书签");
    await snap("souvenir");
    await click("#keepsakeDialog button");
    await click('[data-tab="room"]');
    await click("#mapPhotoButton");
    await click("#leaveBuilding");
    await reload();
    assert.equal(await ev(()=>riding()),true);
    assert.equal(await ev(()=>readJourney().done),3);
    await arrive(h);
    await arrive(h);
    assert.deepEqual(await ev(()=>[readJourney().done,countPhotos(state.gameData)]),[4,0]);
    await click("#journeyButton");
    await p.waitForSelector("#journeyPrint canvas");
    assert.equal(await ev(()=>byId("journeyPrint").firstElementChild.toDataURL().startsWith("data:image/png")),true);
    await snap("postcard-ustc");
    const [saved]=await Promise.all([p.waitForEvent("download"),click("#savePostcard")]);
    assert.match(saved.suggestedFilename(),/中国科学技术大学.*png$/);
    await click('[data-page="places"]');
    const before=await ev(()=>getExplorationProgress().litCells);
    const kinds=await ev(()=>Array.from(new Set(journeyRecords.map(r=>r.context.kind))).sort());
    assert.deepEqual(kinds,["building","interiorSpot","item","person","photoSpot","venue"]);
    await snap("later");
    for(const [i,kind] of kinds.entries()){
      const index=await ev(k=>journeyRecords.findIndex(r=>r.context.kind===k),kind);
      await Promise.all([p.waitForEvent("filechooser"),click('[data-add="'+index+'"]')]);
      await photo("#journeyPhotoInput",601+i);
      await p.waitForFunction(i=>byId("journeyDialog").open && countPhotos(state.gameData)===i+1,i);
      assert.equal(await ev(k=>journeyRecords.some(r=>r.context.kind===k && r.photos.length===1),kind),true);
    }
    await snap("later-full");
    await p.fill("#journeyFilter","永怀湖畔合影");
    assert.equal(await p.locator(".record-row").count(),1);
    await click(".record-show");
    assert.equal(await p.innerText("#viewerTitle"),"永怀湖畔合影");
    await click("#viewerClose");
    await click("#journeyDialog [data-exit]");
    await reload();
    assert.deepEqual(await ev(()=>[readJourney().done,countPhotos(state.gameData),getExplorationProgress().litCells]),[4,6,before]);
    assert.equal(probe.requests,0);
    await context.close();
  }

  async function oldRoomsAndPins() {
    const h=await setup(browser);
    const {context,page:p,ev,click,act,boot,photo,reload,move}=h;
    await boot();
    await move(1195,720);
    await click("#mapPhotoButton");
    await click('[data-interaction-key^="structure:"]');
    await move(1350,720);
    await act("linkPhotoSpotEntrance");
    await act("enterFromPhotoSpot");
    await ev(()=>{
      const b=getSelectedBuildingMemory();
      b.customName="图书馆";
      b.rooms=[normalizeRoom({id:"old-room",type:"寝室",name:"寝室",people:[{id:"old-person",name:"老同学"}]})];
      moveInteriorPlayerToRoom("old-room");
      markGameDirty();
    });
    await reload();
    assert.deepEqual(await ev(()=>[getSelectedRoom().type,getSelectedRoom().people[0].id]),["寝室","old-person"]);
    await click(".room-options summary");
    assert.match(await p.innerText('[data-game-field="roomType"] option:checked'),/旧记录/);
    await p.selectOption('[data-game-field="roomType"]',"阅览室");
    assert.deepEqual(await ev(()=>[getSelectedRoom().type,getSelectedRoom().name,getSelectedRoom().people.length]),["阅览室","阅览室",1]);
    assert.equal(await p.locator('[data-game-field="roomType"] option[value="寝室"]').count(),0);
    await click("#leaveBuilding");
    const before=await ev(()=>getExplorationProgress().litCells);
    if(!await p.isVisible('[data-game-action="enterFromPhotoSpot"]'))await click('[data-interaction-key^="photoSpot:"]');
    await photo();
    await act("organize");await click(".photo-tile");
    await act("deletePhotoSpotSelected");await click("#memoryProceed");
    await p.waitForFunction(()=>!state.confirming&&!localSave.writing);
    await reload();
    assert.deepEqual(await ev(()=>[countPhotos(state.gameData),getExplorationProgress().litCells,state.gameData.photoSpots.length]),[0,before,1]);
    await act("enterFromPhotoSpot");
    assert.equal(await ev(()=>getSelectedRoom().people[0].id),"old-person");
    await context.close();
  }

  async function routes() {
    const {context,ev,click,boot,probe,snap}=await setup(browser);
    let reached=0;
    for(const [index,tag] of ["ustc","jimei","pocket"].entries()){
      await boot(index===2?"#walkIn":'[data-story*="'+tag+'"]');
      await snap("campus-"+tag);
      assert.ok(await ev(()=>getSelectedSchool().mapMeta.size<2*1024*1024));
      const result=await ev(async()=>{
        const home={...state.gameData.player};
        const sites=readJourney().sites;
        const problems=[];
        for (const riding of [false,true]) {
          for (const site of sites) {
            Object.assign(state.gameData.player,home,{riding});updateNearbyGameContext();
            walkToSite(site);
            for(let f=0;f<1300&&state.moveTarget;f++)updateGameMovement(1/30);
            updateNearbyGameContext();
            if(!state.currentNearbyBuildingIds.includes(site.id) && state.gameData.location.buildingId!==site.id) problems.push([site.title,riding,state.gameNotice]);
            if(isInsideBuildingView())exitBuilding();
          }
        }
        return [sites.length*2,problems];
      });
      reached+=result[0];
      assert.deepEqual(result[1],[]);
      await click("#homeButton");
    }
    assert.equal(reached,2*(173+59+15));
    assert.equal(probe.requests,0);
    assert.equal(await ev(()=>state.schools.length),3);
    await context.close();
  }

  async function conversations() {
    const h=await setup(browser);
    const {context,page:p,ev,click,act,boot,reload,snap}=h;
    const seen=[];
    let status=200;
    const handler=async route=>{
      const req=route.request();
      const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"content-type,authorization","Access-Control-Allow-Methods":"POST,OPTIONS"};
      if(req.method()==="OPTIONS")return route.fulfill({status:204,headers});
      seen.push({url:req.url(),payload:req.postDataJSON(),auth:req.headers().authorization});
      if(status===0) return route.abort();
      if(status===202) await new Promise(resolve=>setTimeout(resolve,480));
      const content=status===204?"":"<think>private reasoning</think>你好，<b>同学</b>。";
      await route.fulfill({headers,status:status===204?200:status,json:{choices:[{message:{content}}]}}).catch(()=>{});
    };
    for(const domain of ["https://dialogue.example.test/**","https://api.deepseek.com/**","http://127.0.0.1:11434/**"]) await p.route(domain,handler);
    await boot("#walkIn");await arrive(h);await act("addRoom");await act("meet");
    assert.equal(seen.length,0);
    await click("#chatOptions");
    await p.selectOption("#chatProvider","deepseek");
    await p.fill("#chatKey","synthetic-deepseek-secret");
    await p.selectOption("#chatProvider","custom");
    assert.equal(await p.inputValue("#chatKey"),"");
    await p.fill("#chatEndpoint","http://bad.example.test/v1");
    await p.fill("#chatModel","fixture");
    await click("#chatTest");
    assert.match(await p.innerText("#chatTestResult"),/HTTPS/);
    assert.equal(seen.length,0);
    await p.fill("#chatKey","discard-this-test-key");
    await p.fill("#chatEndpoint","https://dialogue.example.test/v1/");
    assert.equal(await p.inputValue("#chatKey"),"");
    await p.fill("#chatKey","synthetic-test-secret");
    await click("#chatTest");
    await p.waitForFunction(()=>!dialogue.testing);
    assert.equal(seen.length,1);
    assert.equal(seen[0].url,"https://dialogue.example.test/v1/chat/completions");
    assert.equal(seen[0].auth,"Bearer synthetic-test-secret");
    assert.deepEqual(seen[0].payload.messages,[{role:"user",content:"连接测试，请只回复“你好”。"}]);
    await snap("api-settings");
    await click("#chatApply");
    await ev(()=>{
      getSelectedPerson().description="私密印象不应发送";
      for(let i=0;i<6;i++)sayHelloToSelectedPerson();
      getSelectedRoom().items.push(normalizeMemoryItem({name:"无关物品不应发送"}));
    });
    const send=async text=>{
      await p.fill("#chatEntry",text);await click("#chatSend");
      await p.waitForFunction(()=>!dialogue.conversation?.request);
    };
    await send("图书馆关门了吗？");
    assert.equal(seen[1].payload.messages.length,10);
    assert.doesNotMatch(JSON.stringify(seen),/私密印象|无关物品|image_url|base64/);
    assert.equal(await p.locator("#chatLog b").count(),0);
    assert.equal(await ev(()=>getSelectedPerson().chat.at(-1).text),"你好，<b>同学</b>。");
    assert.equal(await ev(()=>getSelectedPerson().chat.at(-1).mode),"api");
    const size=await ev(()=>getSelectedPerson().chat.length);
    for (status of [401,429,204,0]) {
      await send("保留输入");
      assert.equal(await p.inputValue("#chatEntry"),"保留输入");
      assert.match(await p.innerText("#chatError"),/输入已保留/);
      assert.equal(await ev(()=>getSelectedPerson().chat.length),size);
    }
    status=202;
    await click("#chatSend");
    await click("#cancelChat");
    assert.equal(await p.inputValue("#chatEntry"),"保留输入");
    await click("#chatSend");
    await click("#chatClose");
    await p.waitForTimeout(600);
    assert.equal(await ev(()=>getSelectedPerson().chat.length),size);
    await act("meet");await click("#chatOptions");
    await p.selectOption("#chatProvider","ollama");
    await click("#chatApply");status=200;
    await send("本机测试");
    assert.equal(seen.at(-1).auth,undefined);
    assert.equal(seen.at(-1).url,"http://127.0.0.1:11434/v1/chat/completions");
    await click("#chatOptions");await p.selectOption("#chatProvider","deepseek");
    await p.fill("#chatKey","synthetic-deepseek-secret");
    await click("#chatApply");await send("接口测试");
    assert.equal(seen.at(-1).auth,"Bearer synthetic-deepseek-secret");
    assert.equal(seen.at(-1).payload.model,"deepseek-flash");
    await click("#chatClose");
    await reload();
    assert.deepEqual(await ev(()=>[dialogue.active,dialogue.configs.size,getSelectedRoom().people[0].chat.length]),["local",0,size+4]);
    assert.doesNotMatch(await ev(async()=>JSON.stringify([await portableGame(state.selectedSchoolId),localStorage,sessionStorage])),/synthetic-test-secret|synthetic-deepseek-secret|dialogue\.example/);
    await context.close();
  }

  async function appearanceAndMarker() {
    const {context,page:p,ev,click,boot,snap,photo,reload}=await setup(browser,true);
    await boot('[data-story="campus-jimei-v4"]');
    for (const [width,height] of [[320,568],[360,640],[568,320],[390,844]]) {
      await p.setViewportSize({width,height});
      await p.waitForTimeout(120);
      assert.ok(await ev(()=>["#gameInfoButton","#mapPhotoButton",".game-layout","#journeyButton"].every(sel=>{
        const r=document.querySelector(sel).getBoundingClientRect();
        return r.width>0&&r.right<=innerWidth+.5&&r.left>=0;
      })), "clipped controls at "+width);
    }
    const hit=await ev(()=>{const b=actorHit,r=els.mapCanvas.getBoundingClientRect();return [r.left+b.x+b.w/2,r.top+b.y+b.h/2]});
    await p.touchscreen.tap(...hit);
    await click('[data-look="1"]');await snap("looks");
    await photo("#lookPhoto",401);
    await p.waitForSelector("#wearPhoto");
    await click("#lookClose");await click("#rideButton");await click('[data-ride="scooter"]');
    await reload();
    assert.deepEqual(await ev(()=>[state.gameData.player.look,riding(),countPhotos(state.gameData),state.gameData.player.usePortrait]),[1,true,1,true]);
    await click("#gameInfoButton");await click("#openCharacter");await click("#wearPhoto");await click("#lookClose");await click("#gameInfoCloseButton");
    await reload();
    assert.deepEqual(await ev(()=>[state.gameData.player.look,riding(),countPhotos(state.gameData),state.gameData.player.usePortrait]),[1,true,1,false]);
    await click("#mapPhotoButton");
    await photo();
    await p.waitForFunction(()=>picks.some(b=>b.title==="拍照点01" && b.w>=100));
    await snap("checkin-portrait");
    await p.fill('[data-game-field="photoSpotName"]',"银杏树下的毕业合影");
    await p.locator('[data-game-field="photoSpotName"]').blur();
    await p.waitForFunction(()=>picks.some(b=>b.title==="银杏树下的毕业合影"));
    const lines=await ev(()=>{
      const g=els.mapCanvas.getContext("2d");g.save();
      g.font='bold 13px "Microsoft YaHei",sans-serif';
      const result=markerCaption(g,"银杏树下的毕业合影",84);
      g.restore();return result;
    });
    assert.equal(lines.join(""),"银杏树下的毕业合影");
    assert.ok(Math.abs(lines[0].length-lines[1].length)<=2);
    await context.close();
  }

  return [
    ["two worlds, five campuses and legacy pocket routes",routes],
    ["no photo trip & six kinds of later attachments · desktop",()=>walkWithoutPhotos(false)],
    ["no photo trip & six kinds of later attachments · mobile",()=>walkWithoutPhotos(true)],
    ["old room + empty entrance after deleting last image",oldRoomsAndPins],
    ["offline and mocked API isolation, failures and cancellation",conversations],
    ["Q character, stored portrait and readable marker",appearanceAndMarker]
  ];
};
