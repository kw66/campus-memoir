// Same-origin tabs, new browser storage per test. Virtual images only.
const assert=require("node:assert/strict");
module.exports=(browser,setup)=>{
  async function pair(mobile,withPhoto=false) {
    const h=await setup(browser,mobile,false,true);
    await h.boot('[data-start="gaoxin"]');
    await h.click("#mapPhotoButton");
    if(withPhoto)await h.photo();
    await h.flush();
    const id=await h.ev(()=>state.selectedSchoolId);
    const other=await h.context.newPage();
    other.setDefaultTimeout(7000);
    const errors=[];
    other.on("pageerror",err=>errors.push(err.message));
    other.on("dialog",d=>d.accept());
    await other.addInitScript(()=>{window.showDirectoryPicker=async()=>{throw Error("No file access")};});
    await other.goto(h.page.url());
    await other.waitForFunction(()=>window.__campusMemoirDebug && state.mapImage && !state.loadingSchool);
    assert.equal(await other.evaluate(()=>state.selectedSchoolId),id);
    const close=async()=>{await h.context.close();assert.deepEqual(errors,[]);};
    return {h,id,other,close};
  }
  const settled=page=>page.waitForFunction(()=>!localSave.importing && !localSave.conflict && !state.loadingSchool && !localSave.writing);
  async function conflictingPhotos(){
    const {h,id,other,close}=await pair(true);
    await h.photo();await h.flush();
    const bytes=await other.evaluate(()=>{
      const c=document.createElement("canvas");c.width=256;c.height=180;
      const g=c.getContext("2d");g.fillStyle="#a15d34";g.fillRect(0,0,256,180);
      return c.toDataURL().split(",")[1];
    });
    await other.setInputFiles("#spotPhotoInput",{name:"second-256.png",buffer:Buffer.from(bytes,"base64"),mimeType:"image/png"});
    await other.waitForSelector("#saveChoice[open]");
    assert.deepEqual(await other.evaluate(async id=>[allPhotos(state.gameData)[0].name,allPhotos(await getGameData(id))[0].name,state.album.autoReady],id),
      ["second-256.png","virtual-640.png",false]);
    await other.click("#saveChoiceClose");
    await other.click("#storageWarning");
    await other.evaluate(()=>{
      const original=IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put=function(...args){
        if(this.name===GAME_DATA_STORE){
          IDBObjectStore.prototype.put=original;
          throw new DOMException("test storage full","QuotaExceededError");
        }
        return original.apply(this,args);
      };
    });
    await other.click("#forkSave");await other.waitForFunction(()=>!clearingConflict);
    assert.match(await other.innerText("#saveChoiceStatus"),/空间不足/);
    assert.deepEqual(await other.evaluate(()=>[!!localSave.conflict,countPhotos(state.gameData),loadSchools().length]),[true,1,1]);
    await other.screenshot({path:"mobile-retain-photo.png"});
    await other.click("#forkSave");await settled(other);
    await other.reload();await other.waitForFunction(()=>state.mapImage && !state.loadingSchool);
    assert.deepEqual(await other.evaluate(async id=>[
      state.selectedSchoolId!==id,!!campusWays(),allPhotos(state.gameData)[0].name,
      allPhotos(await getGameData(id))[0].name,loadSchools().length,
      "_localVersion" in await portableGame(state.selectedSchoolId)
    ],id),[true,true,"second-256.png","virtual-640.png",2,false]);
    await h.page.waitForFunction(()=>state.schools.length===2);
    await h.reload();
    assert.deepEqual(await h.ev(()=>[state.selectedSchoolId,allPhotos(state.gameData)[0].name]),[id,"virtual-640.png"]);
    await h.click("#homeButton");await h.boot('[data-story*="jimei"]');await h.flush();
    await other.waitForFunction(()=>state.schools.length===3);
    assert.equal(await other.evaluate(()=>allPhotos(state.gameData)[0].name),"second-256.png");
    await close();
  }
  async function rideAndReload(){
    const {h,id,other,close}=await pair(false);
    await h.photo();await h.flush();
    await other.click("#rideButton");await other.click("[data-ride=bike]");
    assert.equal(await other.evaluate(()=>flushProgress()),false);
    await other.waitForSelector("#saveChoice[open]");
    await other.screenshot({path:"pc-save-choice.png"});
    assert.equal(await h.ev(async id=>countPhotos(await getGameData(id)),id),1);
    await other.click("#saveChoice details summary");await other.click("#loadOtherSave");
    await settled(other);
    assert.deepEqual(await other.evaluate(()=>[countPhotos(state.gameData),state.gameData.player.riding,localSave.error]),[1,false,""]);
    await close();
  }
  async function staleDeletion(){
    const {h,id,other,close}=await pair(false,true);
    const manage=async()=>{
      await other.click("#homeButton");await other.click("#manageCampus");
      await other.check('[data-resource="school"]');
    };
    await manage();
    await h.photo("#spotPhotoInput",800);await h.flush();
    await other.click("#bulkDeleteButton");await other.waitForSelector("#saveChoice[open]");
    assert.deepEqual(await other.evaluate(async id=>[countPhotos(await getGameData(id)),countPhotos(state.gameData),localSave.conflict.photos],id),[2,1,2]);
    await other.click("#saveChoice details summary");await other.click("#loadOtherSave");await settled(other);
    await manage();await other.click("#bulkDeleteButton");
    await other.waitForFunction(()=>!state.schools.length&&!state.loadingSchool);
    await h.page.waitForSelector("#saveChoice[open]");
    assert.deepEqual(await h.ev(()=>[localSave.conflict.deleted,countPhotos(state.gameData),loadSchools().length]),[true,2,0]);
    await h.click("#forkSave");await settled(h.page);
    assert.deepEqual(await h.ev(async id=>[state.selectedSchoolId!==id,!!campusWays(),!!await getStoreValue(BACKUP_STORE,id),loadSchools().length],id),[true,true,true,1]);
    await other.evaluate(id=>restoreCheckpoint(id),id);
    await h.page.waitForFunction(()=>state.schools.length===2);
    assert.deepEqual(await h.ev(async id=>[countPhotos(await getGameData(id)),countPhotos(state.gameData),loadSchools().length],id),[2,2,2]);
    await close();
  }
  return [
    ["conflicting photo imports, quota retry and separate copy",conflictingPhotos],
    ["stale vehicle change cannot drop a photo",rideAndReload],
    ["stale school deletion and checkpoint recovery",staleDeletion]
  ];
};
