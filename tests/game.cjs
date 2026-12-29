// Run with Node + Playwright. No server, browser profile, network or file picker.
const {chromium} = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const root=path.resolve(__dirname,"..");
const output=path.join(root,"output","checks");
fs.mkdirSync(output,{recursive:true});
process.chdir(output);
const origin="http://127.0.0.1:45839/";
const failures=[];

async function setup(browser,mobile=false,legacy=false,edit=false,acceptDownloads=false) {
  const context=await browser.newContext({
    viewport:mobile?{width:390,height:844}:{width:1440,height:900},
    locale:"zh-CN",hasTouch:mobile,isMobile:mobile,serviceWorkers:"block",acceptDownloads
  });
  const page=await context.newPage();
  const state={allow:false,requests:0,dialogs:[]};
  page.setDefaultTimeout(5000);
  page.on("dialog",async d=>{
    state.dialogs.push(d.message());
    if (state.allow) await d.accept(); else await d.dismiss();
  });
  page.on("pageerror",err=>failures.push(err.stack));
  await page.addInitScript(()=>{window.showDirectoryPicker=async()=>{throw Error("No file picker during tests")};});
  let pkg;
  await context.route("**/*",route=>{
    const url=new URL(route.request().url());
    if(url.href===origin+"seed.html")return route.fulfill({contentType:"text/html",body:"<title>Test</title>"});
    if(url.origin+"/"===origin && /^\/(index\.html|src\/[\w-]+\.(?:js|css)|assets\/[\w-]+\.(?:svg|webp)|docs\/game-cover\.webp)$/.test(url.pathname)) {
      return route.fulfill({path:path.join(root,url.pathname)});
    }
    if(url.host==="github.com" && url.pathname.endsWith(".campus-memoir.json")) {
      state.requests++;
      return route.fulfill({json:pkg,headers:{"access-control-allow-origin":"*"}});
    }
    return route.abort();
  });
  await page.goto(origin+"seed.html");
  pkg=await page.evaluate(()=>{
    const canvas=document.createElement("canvas");
    canvas.width=2160;canvas.height=1440;
    const g=canvas.getContext("2d");
    g.fillStyle="#c4deca";g.fillRect(0,0,2160,1440);
    g.fillStyle="#cb9976";g.fillRect(1240,605,240,230);
    return {kind:"campus-memoir-school-package",version:1,
      school:{name:"测试学校",mapImageName:"校区.png",mapMeta:{width:2160,height:1440},structureName:"模拟建筑"},
      mapImage:{name:"校区.png",type:"image/png",data:canvas.toDataURL().split(",")[1]},
      editData:{structureRegions:[{id:"building-a",type:"building",name:"教学楼",walkable:false,areas:[{kind:"rect",x:1240,y:605,width:240,height:230}]}]}};
  });
  if(legacy)await page.evaluate(async pkg=>{
    const id="legacy";
    localStorage.setItem("campus-memoir-schools-v2",JSON.stringify([{...pkg.school,id,mapImageStored:true}]));
    const db=await new Promise((resolve,reject)=>{
      const req=indexedDB.open("campus-memoir-local-db",5);
      req.onupgradeneeded=()=>["mapImages","mapEditData","gameData","extraImages","peopleData","appSettings"].forEach(k=>req.result.createObjectStore(k));
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
    });
    const tx=db.transaction(["mapImages","mapEditData","gameData"],"readwrite");
    tx.objectStore("mapImages").put(pkg.mapImage,id);
    tx.objectStore("mapEditData").put(pkg.editData,id);
    const c=document.createElement("canvas");
    c.width=75;c.height=45;
    const oldPhoto={id:"2019",name:"old.png",resource:{type:"image/png",data:c.toDataURL().split(",")[1]}};
    tx.objectStore("gameData").put({version:1,player:{x:1080,y:720},photoSpots:[
      {id:"library",name:"原来的地点",x:1080,y:720,photos:[oldPhoto]}],buildings:{}},id);
    await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=reject});
    db.close();
  },pkg);
  await page.goto(origin+"index.html?debug"+(edit?"&editor=1":""));
  const wait=async()=>page.waitForFunction(()=>window.__campusMemoirDebug && !state.loadingSchool);
  await wait();
  const ev=(fn,arg)=>page.evaluate(fn,arg);
  const click=s=>mobile?page.tap(s):page.click(s);
  const act=n=>click(`[data-game-action="${n}"]`);
  const snap=async name=>{
    await page.waitForTimeout(name==="cover"?540:160);
    await page.screenshot({path:path.join(output,(mobile?"mobile-":"pc-")+name+".png")});
  };
  const boot=async(selector="[data-campus]")=>{
    if(selector==="[data-campus]")await ev(async data=>{
      const prior=state.schools.find(s=>s.officialId==="virtual-map");
      if(prior)await enterSchool(prior.id);
      else await importSchoolPackageFile(null,{parsedData:data,officialId:"virtual-map"});
    },pkg);
    else if(selector==="#walkIn")await ev(()=>enterGameMap());
    else await click(selector);
    await page.waitForFunction(()=>state.mapImage && !state.loadingSchool && !state.pocketLoading);
    await page.waitForTimeout(150);
  };
  const flush=async()=>assert.equal(await ev(()=>flushProgress()),true);
  const reload=async()=>{await flush();await page.reload();await wait()};
  const photo=async (input="#spotPhotoInput",w=640)=>{
    const data=await ev(w=>{
      const c=document.createElement("canvas");c.width=w;c.height=w/2;
      const g=c.getContext("2d");g.fillStyle="#477a94";g.fillRect(0,0,c.width,c.height);
      g.fillStyle="white";g.font=w/12+"px sans-serif";g.fillText("测试照片 "+w,w/6,w/4);
      return c.toDataURL().split(",")[1];
    },w);
    await page.setInputFiles(input,{name:`virtual-${w}.png`,buffer:Buffer.from(data,"base64"),mimeType:"image/png"});
    await page.waitForFunction(()=>!localSave.importing && !localSave.writing);
  };
  const move=async(x,y)=>{
    const pt=await ev(([x,y])=>{
      const p=imageToScreen({x,y}),r=els.mapCanvas.getBoundingClientRect();return [r.left+p.x,r.top+p.y];
    },[x,y]);
    if(mobile)await page.touchscreen.tap(...pt);else await page.mouse.click(...pt);
    await ev(()=>advanceTime(4000));
  };
  return {page,context,ev,click,act,snap,boot,photo,move,flush,reload,probe:state};
}

async function gameplay(browser,mobile){
  const {page:p,context,ev,click,act,snap,boot,photo,move,reload,probe}=await setup(browser,mobile);
  await snap("cover");
  await boot("#walkIn");
  assert.equal(probe.requests,0);
  assert.equal(await ev(()=>getMemoryStructureIds(getSelectedEditData()).length),15);
  await snap("pocket");
  await click("#homeButton");
  await boot();
  await click("#homeButton");
  await boot();
  assert.equal(probe.requests,0);
  assert.equal(await ev(()=>state.schools.length),2);
  await move(1195,720);
  await click("#mapPhotoButton");
  await click("#mapPhotoButton");
  assert.equal(await ev(()=>state.gameData.photoSpots.length),1);
  assert.equal(await ev(()=>getExplorationProgress().litCells),1);
  await click('[data-interaction-key^="structure:"]');
  await move(1350,720);
  await act("linkPhotoSpotEntrance");
  assert.ok(await p.isEnabled('[data-game-action="enterFromPhotoSpot"]'));
  await act("enterFromPhotoSpot");
  assert.equal(await ev(()=>getSelectedBuildingMemory().rooms.length),0);
  assert.equal(await ev(()=>countPhotos(state.gameData)),0);
  await click("#leaveBuilding");
  const before=await ev(()=>getExplorationProgress().litCells);
  await photo();
  assert.equal(await ev(()=>getExplorationProgress().litCells),before);
  await act("enterFromPhotoSpot");
  await p.fill('[data-game-field="newRoomName"]',"302 教室");
  await act("addRoom");
  await click('[data-tab="people"]');
  await p.fill('[data-game-field="newPersonName"]',"测试同学");
  await act("addPerson");
  await p.selectOption('[data-game-field="personType"]',"舍友");
  await photo("#personPhotoInput");
  await act("sayHello");
  assert.equal(await ev(()=>getSelectedPerson().chat.length),2);
  await click('[data-tab="items"]');
  await p.fill('[data-game-field="newItemName"]',"纪念品");
  await act("addItem");
  await photo("#itemPhotoInput",780);
  await act("organize");
  assert.ok(await p.isDisabled('[data-game-action="deleteItemPhoto"]'));
  await click(".photo-tile");
  assert.ok(await p.isEnabled('[data-game-action="deleteItemPhoto"]'));
  await act("organize");
  await click("#mapPhotoButton");
  await Promise.all([p.waitForEvent("filechooser"),act("uploadInteriorSpotPhoto")]);
  await photo("#roomPhotoInput",810);
  await p.selectOption('[data-game-field="interiorSpotKind"]',"人物");
  await act("recordEntity");
  await snap("inside");
  const person=await ev(()=>{
    const r=els.mapCanvas.getBoundingClientRect();
    return [r.left+picks[0].x+12,r.top+picks[0].y+12];
  });
  if (mobile) await p.touchscreen.tap(...person);
  else await p.mouse.click(...person);
  assert.equal(await ev(()=>getSelectedPerson()?.name),"测试同学");
  assert.deepEqual(await ev(async()=>{const s=await getLocalPlayerStats();return [s.photoCount,s.peopleCount,s.activeBuildingCount]}),[4,2,1]);
  await click('[data-tab="room"]');
  await click(".room-options summary");
  await act("deleteRoom");
  assert.match(await p.innerText("#memoryPrompt"),/删除场所.*2 个人物/);
  await snap("confirm");
  await click('#confirmMemory [value="cancel"]');
  await p.waitForFunction(()=>!state.confirming);
  assert.ok(await ev(()=>Boolean(getSelectedRoom())));
  probe.allow=true;
  await act("deleteRoom");
  await click("#memoryProceed");
  await p.waitForFunction(()=>!state.confirming&&!getSelectedRoom());
  await click("#gameInfoButton");
  await click("#checkpoints summary");
  await click("[data-restore]");
  await p.waitForFunction(()=>getSelectedRoom()?.people.length===2&&!state.loadingSchool);
  assert.equal(await ev(()=>countPhotos(state.gameData)),4);
  await snap("after-recovery");
  if (await p.isVisible('[data-interaction-key^="venue:"]')) await click('[data-interaction-key^="venue:"]');
  await click('[data-tab="people"]');
  for(const name of ["另一个班的同学","最后一位同学"]) {
    await act("toggleRecord");
    await p.fill('[data-game-field="newPersonName"]',name);
    await p.keyboard.press("Enter");
  }
  assert.equal(await p.textContent('.record-picker option:checked'),"最后一位同学");
  await p.selectOption('.record-picker select',{index:0});
  assert.equal(await ev(()=>getSelectedPerson().name),"测试同学");
  await p.fill('[data-game-field="personDescription"]',"一起做小组作业。\n也一起整理旧照片。");
  assert.match(await ev(()=>getSelectedPerson().description),/整理旧照片/);
  await click("#leaveBuilding");
  await reload();
  assert.equal(await ev(()=>countPhotos(state.gameData)),4);
  assert.equal(await ev(()=>getSelectedSchoolMemoryStats().activeBuildingCount),1);
  if(mobile){
    await p.setViewportSize({width:844,height:390});
    await snap("landscape");
    assert.ok(await ev(()=>els.gamePanel.getBoundingClientRect().top<innerHeight));
  }
  await context.close();
}
async function photoSafety(browser) {
  const {context,page:p,ev,click,act,photo,snap,reload,move,probe}=await setup(browser,true,true);
  assert.equal(await ev(()=>getActivePhotoSpot().name),"原来的地点");
  assert.equal(await ev(()=>countPhotos(state.gameData)),1);
  await p.setViewportSize({width:360,height:640});
  await click("#mapPhotoButton");
  await p.fill('[data-game-field="photoSpotName"]',"");
  await p.keyboard.insertText("图书");
  await p.waitForTimeout(3100);
  await p.keyboard.insertText("馆门口");
  assert.equal(await ev(()=>getActivePhotoSpot().name),"图书馆门口");
  for(const w of [460,680,770,820,940]) await photo("#spotPhotoInput",w);
  await click(".photo-tile:last-child");
  assert.equal(await p.innerText("#viewerIndex"),"6 / 6");
  await snap("viewer");
  await click("#viewerNext");
  assert.equal(await p.innerText("#viewerIndex"),"1 / 6");
  await click('#viewerStrip [data-index="3"]');
  assert.equal(await p.innerText("#viewerIndex"),"4 / 6");
  await p.keyboard.press("ArrowLeft");
  assert.equal(await p.innerText("#viewerIndex"),"3 / 6");
  await click("#viewerZoom");
  assert.equal(await p.getAttribute("#viewerZoom","aria-pressed"),"true");
  await click("#viewerClose");
  await act("organize");
  await click(".photo-tile:last-child");
  const [y,name]=await ev(()=>[document.querySelector(".photo-tile.selected").getBoundingClientRect().top,getSelectedSpotPhotoForEdit(getActivePhotoSpot()).name]);
  assert.ok(y>=0&&y<640);
  assert.equal(name,"virtual-940.png");
  await act("moveSpotPhotoBackward");
  await act("deletePhotoSpotSelected");
  assert.match(await p.innerText("#memoryPrompt"),/第 5 张照片（virtual-940.png）/);
  await p.keyboard.press("Escape");
  await p.waitForFunction(()=>!state.confirming);
  assert.equal(await ev(()=>countPhotos(state.gameData)),6);
  await move(900,720);
  await p.waitForTimeout(130);
  const pt=await ev(()=>{const b=picks[0],r=els.mapCanvas.getBoundingClientRect();return [b.x+b.w/2+r.left,b.y+b.h/2+r.top]});
  await p.touchscreen.tap(...pt);
  assert.ok(await p.isVisible("#viewer"));
  assert.equal(await ev(()=>state.moveTarget),null);
  await click("#viewerWalk");
  await ev(()=>advanceTime(1800));
  assert.ok(await ev(()=>Boolean(getActivePhotoSpot())));
  await reload();
  assert.equal(await ev(async()=>allPhotos(await portableGame("legacy")).filter(p=>p.resource.data).length),6);
  assert.equal(await ev(async()=>allPhotos(await getStoreValue(GAME_DATA_STORE,"legacy")).filter(p=>p.resource.assetKey).length),6);
  await ev(()=>{
    const put=IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put=function(...args){
      if (this.name==="gameData") throw new DOMException("Simulated full browser storage","QuotaExceededError");
      return put.apply(this,args);
    };
    window.resetQuota=()=>{IDBObjectStore.prototype.put=put};
  });
  await photo();
  assert.equal(await ev(()=>state.gameDirty),true);
  assert.ok(await p.isVisible("#storageWarning"));
  assert.equal(await ev(async()=>countPhotos(await getGameData("legacy"))),6);
  await ev(()=>resetQuota());
  await click("#storageWarning");
  await p.waitForFunction(()=>!state.gameDirty);
  await reload();
  assert.equal(await ev(()=>countPhotos(state.gameData)),7);
  await context.close();
}

async function testLibrary(browser) {
  const {context,ev,click,boot,photo,probe}=await setup(browser);
  await boot();
  await click("#mapPhotoButton");
  await photo("#spotPhotoInput",2048);
  await ev(async()=>{
    const files=window.files=new Map();
    class Directory {
      constructor(path){this.name=path.split("/").pop();this.path=path}
      async queryPermission(){return "granted"}
      async requestPermission(){return "granted"}
      async getDirectoryHandle(name){return new Directory(this.path+"/"+name)}
      async getFileHandle(name,options={}){
        const key=this.path+"/"+name;
        if(!files.has(key)) {
          if(!options.create) throw new DOMException("Missing","NotFoundError");
          files.set(key,new File([],name));
        }
        return {
          getFile:async()=>files.get(key),
          createWritable:async()=>{
            let result;
            return {write:async blob=>{result=blob},close:async()=>files.set(key,new File([result],name,{type:result.type}))};
          }
        };
      }
    }
    await __campusMemoirDebug.setAlbumHandleForTest(new Directory("virtual"));
    await syncLibraryFromBrowser({manual:true});
    window.key=[...files.keys()].find(k=>k.endsWith("/school.json"));
    window.backup=async()=>JSON.parse(await files.get(key).text());
  });
  assert.equal(await ev(async()=>countPhotos((await backup()).gameData)),1);
  await photo("#spotPhotoInput",2400);
  probe.allow=true;
  await ev(()=>syncLibraryFromBrowser({manual:true}));
  assert.deepEqual(await ev(async()=>allPhotos((await backup()).gameData).map(p=>[p.width,!!p.original])),[[2048,false],[1600,true]]);
  await ev(async()=>{
    state.album.enabled=false;
    state.gameData.photoSpots[0].photos.pop();
    await putGameData(state.selectedSchoolId,state.gameData);
    await reconnectAlbumFolder();
    await syncLibraryFromBrowser({reason:"auto"});
  });
  assert.equal(await ev(async()=>countPhotos((await backup()).gameData)),2);
  probe.allow=false;
  await ev(()=>syncLibraryFromBrowser({manual:true}));
  assert.equal(await ev(async()=>countPhotos((await backup()).gameData)),2);
  assert.equal(await ev(()=>restoreSchoolsFromLibrary({confirm:true})),0);
  assert.equal(await ev(()=>countPhotos(state.gameData)),1);
  probe.allow=true;
  assert.equal(await ev(()=>restoreSchoolsFromLibrary({confirm:true})),1);
  assert.equal(await ev(()=>countPhotos(state.gameData)),2);
  await ev(()=>{for(const k of files.keys()) if(k.includes("/originals/"))files.delete(k)});
  assert.equal(await ev(()=>restoreSchoolsFromLibrary({confirm:true})),0);
  assert.match(await ev(()=>state.album.syncMessage),/原图缺失/);
  await ev(()=>files.delete(key));
  assert.equal(await ev(()=>restoreSchoolsFromLibrary({confirm:true})),0);
  assert.match(await ev(()=>state.album.syncMessage),/清单不完整/);
  await context.close();
}

async function testEditor(browser) {
  const {context,page:p,click,ev,boot,photo,reload,snap,probe}=await setup(browser,true,false,true);
  await boot();
  const cdp=await context.newCDPSession(p);
  async function drag(){
    const send=(type,x)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x,y:286,id:1}]});
    await send("touchStart",126);
    for(let i=1;i<=7;i++)await send("touchMove",126+i*17);
    await send("touchEnd");
    await p.waitForTimeout(150);
  }
  const x=await ev(()=>state.view.x);
  await drag();
  assert.ok(await ev(()=>state.view.x)>x);
  await click("#locateButton");
  await click("#gameInfoButton");
  await p.keyboard.down("ArrowLeft");
  await p.waitForTimeout(260);
  await p.keyboard.up("ArrowLeft");
  assert.equal(await ev(()=>state.gameData.player.x),1080);
  await click("#gameInfoCloseButton");
  await click("#mapPhotoButton");
  await photo();
  await click("#editorToggleButton");
  await click('[data-tool="crop"]');
  for (const xy of [[110,220],[210,258],[123,300]]) await p.touchscreen.tap(...xy);
  assert.equal(await ev(()=>state.draftPolygon.length),3);
  await click('[data-editor-mode="base"]');
  await click('[data-tool="paint"]');
  await drag();
  assert.equal(await ev(()=>state.baseDraftActions.length),1);
  await click("#editorToggleButton");
  assert.match(probe.dialogs.at(-1),/草稿/);
  assert.equal(await ev(()=>state.editorEnabled),true);
  await click("#sheetToggle");
  await snap("editor");
  await click("#saveBaseButton");
  await p.waitForFunction(()=>!state.confirming && !state.baseDraftActions.length);
  await click('[data-editor-mode="rotate"]');
  await click("#rotateRightButton");
  await click("#saveRotateButton");
  await p.waitForFunction(()=>!state.confirming && state.mapNaturalSize.width===1440);
  await click("#editorToggleButton");
  await reload();
  assert.deepEqual(await ev(()=>[state.gameData.photoSpots[0].x,state.gameData.photoSpots[0].y]),[720,1080]);
  assert.equal(await ev(()=>countPhotos(state.gameData)),1);
  await ev(()=>{
    els.mapCanvas.width=els.mapCanvas.width;
    els.mapCanvas.dispatchEvent(new Event("contextrestored"));
  });
  await p.waitForTimeout(200);
  assert.equal(await ev(()=>els.mapCanvas.getContext("2d").getImageData(100,100,1,1).data[3]),255);
  await context.close();
}

async function testRouteAndSchools(browser){
  const {page:p,ev,click,boot,act,photo,probe,reload,context,snap}=await setup(browser,false,false,true);
  await boot();
  const route=await ev(async()=>{
    setMoveTargetFromClick({x:1550,y:720});
    const steps=state.moveTargetPath.length;
    await advanceTime(4000);
    return [steps,state.moveTarget,distance(state.gameData.player,{x:1550,y:720})];
  });
  assert.ok(route[0]>1 && !route[1] && route[2]<=6);
  const blocked=await ev(async()=>{
    const edit=getSelectedEditData();
    edit.structureRegions[0].areas=[{kind:"rect",x:1240,y:0,width:240,height:1440}];
    markStructureLayerDirty();
    clearStructureBoundsCache();
    setMoveTargetFromClick({x:1050,y:720});
    await advanceTime(14000);
    return [state.moveTarget,state.gameNotice,state.gameData.player.x];
  });
  assert.ok(!blocked[0] && blocked[1].includes("落脚点") && blocked[2]>=1480);
  await reload();
  await click("#mapPhotoButton");
  await photo();
  await click("#schoolButton");
  assert.equal(await p.isVisible("#bulkDeleteButton"),false);
  await click("#quickManage");
  await p.check('[data-resource="school"]');
  probe.allow=true;
  await click("#bulkDeleteButton");
  await p.waitForFunction(()=>state.schools.length===0 && !state.loadingSchool);
  await click("#closeDialogButton");
  await click("#homeInfo");
  await click("#checkpoints summary");
  await click("[data-restore]");
  await p.waitForFunction(()=>state.mapImage && !state.loadingSchool);
  await reload();
  assert.equal(await ev(()=>countPhotos(state.gameData)),1);
  await click("#homeButton");
  await click("#newCampus");
  await p.fill("#schoolNameInput","自己的学校");
  const data = await ev(()=>{const c=document.createElement("canvas");c.width=820;c.height=620;const g=c.getContext("2d");g.fillStyle="#abc";g.fillRect(0,0,820,620);return c.toDataURL().split(",")[1]});
  await p.setInputFiles("#resourceImportInput",{name:"模拟.png",mimeType:"image/png",buffer:Buffer.from(data,"base64")});
  await p.waitForFunction(()=>state.formDraft.mapFile && !els.createSchoolButton.disabled);
  await click("#createSchoolButton");
  await p.waitForFunction(()=>getSelectedSchool()?.name==="自己的学校" && state.mapNaturalSize.width===820);
  await click("#mapPhotoButton");
  await photo();
  await reload();
  assert.equal(await ev(()=>countPhotos(state.gameData)),1);
  assert.equal(await ev(()=>state.schools.length),2);
  await snap("custom");
  await context.close();
}

async function testJournal(browser) {
  const {page:p,context,ev,click,act,snap,boot,photo,probe}=await setup(browser,true);
  const fits = async selector=>assert.ok(await ev(selector=>{
    const b=document.querySelector(selector)?.getBoundingClientRect();
    return b && b.width>0 && b.height>0 && b.left>=0 && b.right<=innerWidth && b.top>=0 && b.bottom<=innerHeight;
  },selector),selector+" is clipped");
  await boot("#walkIn");
  for (const [width,height] of [[320,568],[360,640],[390,844],[768,1024],[568,320],[844,390]]) {
    await p.setViewportSize({width,height});
    await p.waitForTimeout(95);
    await fits(".walk-guide");
    await fits("#mapPhotoButton");
    assert.ok(await ev(()=>els.gamePanel.scrollWidth<=els.gamePanel.clientWidth));
  }
  await p.setViewportSize({width:390,height:844});
  await click(".walk-guide");
  assert.ok(await p.isVisible("#gameInfoPageHelp"));
  await p.focus("#gameInfoTabHelp");
  await p.keyboard.press("ArrowRight");
  assert.ok(await p.isVisible("#gameInfoPageStats"));
  await p.keyboard.press("Home");
  assert.equal(await p.locator(".album-actions button:visible").count(),1);
  await snap("saves");
  await p.keyboard.press("Escape");
  await click("#sheetToggle");
  await snap("notebook");
  assert.equal(await ev(()=>document.body.dataset.sheet),"full");
  await click("#sheetToggle");
  assert.equal(await ev(()=>document.body.dataset.sheet),"half");
  await click("#sheetCollapse");
  assert.equal(await ev(()=>document.body.dataset.sheet),"mini");
  await click("#sheetToggle");
  await click("#mapPhotoButton");
  await p.waitForSelector(".empty-shot img");
  assert.ok(await ev(async()=>{await document.querySelector(".empty-shot img").decode();return true}));
  await snap("shutter");
  for (const [width,height] of [[320,568],[390,844],[568,320],[844,390]]) {
    await p.setViewportSize({width,height});
    await p.waitForTimeout(90);
    await fits('[data-game-action="uploadSpotPhoto"]');
    await fits('[data-game-action="captureSpotPhoto"]');
  }
  await p.setViewportSize({width:390,height:844});
  await p.fill('[data-game-field="photoSpotName"]',"树下的长椅");
  await p.fill('[data-game-field="photoSpotDate"]',"2020-05-17");
  assert.equal(await p.inputValue('[data-game-field="photoSpotDate"]'),"2020-05-17");
  assert.equal(await ev(()=>getActivePhotoSpot().capturedAt.slice(0,10)),"2020-05-17");
  await p.locator('[data-game-field="photoSpotDate"]').blur();
  assert.equal(await p.innerText(".date-picker time"),"2020.05.17");
  for(let i=0;i<9;i++) await photo("#spotPhotoInput",300+11*i);
  await click(".photo-tile");
  assert.equal(await p.innerText("#viewerTitle"),"树下的长椅");
  assert.equal(await p.locator("#viewerStrip button").count(),7);
  await click("#viewerPrev");
  assert.equal(await p.getAttribute('#viewerStrip [aria-current="true"]',"data-index"),"8");
  await click("#viewerNext");
  assert.equal(await p.getAttribute('#viewerStrip [aria-current="true"]',"data-index"),"0");
  await click("#viewerClose");
  await p.waitForFunction(()=>!memoryUI.viewer);
  assert.equal(await p.locator("#viewerStrip img").count(),0);
  await click("#schoolButton");
  await snap("schools");
  await click("#schoolList [data-school-id]");
  assert.ok(await p.isHidden("#schoolDialog"));
  assert.equal(probe.requests,0);
  await click("#homeButton");
  await boot();
  await click("#schoolButton");
  await click("#schoolList [data-school-id]:not(.active)");
  await p.waitForFunction(()=>getSelectedSchool()?.officialId==="pocket-v1" && !state.loadingSchool);
  assert.equal(await ev(()=>countPhotos(state.gameData)),9);
  await context.close();
}

async function main() {
  const browser=await chromium.launch({executablePath:process.env.CHROMETEST || undefined,args:["--disable-background-networking"]});
  try {
    const checks=[["desktop",()=>gameplay(browser,false)],["mobile",()=>gameplay(browser,true)],["v5 photos & quota",()=>photoSafety(browser)],["backup",()=>testLibrary(browser)],["editing",()=>testEditor(browser)],["routes and school recovery",()=>testRouteAndSchools(browser)],["journal UI",()=>testJournal(browser)]];
    checks.push(...require("./adventure.cjs")(browser,setup),...require("./world.cjs")(browser,setup),...require("./fieldnotes.cjs")(browser,setup),...require("./saves.cjs")(browser,setup),...require("./venues.cjs")(browser,setup));
    checks.push(...require("./connections.cjs")(browser,setup));
    for(const [name,run] of checks) {
      try {await run();console.log("PASS",name)}
      catch(error) {failures.push(name+" "+error.stack);console.error("FAIL",name)}
    }
    if(failures.length) throw Error(failures.join("\n"));
  } finally {await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1});
