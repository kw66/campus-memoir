// Classic script. All side effects are started by init() in app.js.
// Media is immutable. Live progress and the last checkpoint share its keys.
const MEDIA_STORE = "photoAssets";
const BACKUP_STORE = "checkpoints";
// A page remembers the version it actually loaded. Reading another school's
// statistics or taking a checkpoint must never advance that expected version.
const localVersions=new WeakMap();
const refusedWrites=new WeakMap();
function currentVersion(raw) {
  return raw ? raw._localVersion || "legacy" : "absent";
}
function tagLoaded(game,raw) {
  localVersions.set(game,currentVersion(raw));
  return game;
}
function progressConflict(photos,deleted) {
  const error=new Error("另一个页面已改动这份存档，本页没有覆盖它");
  error.name="ProgressConflict";
  error.photos=photos;
  error.deleted=deleted;
  return error;
}
function guardProgress(tx,id,version){
  const request=tx.objectStore(GAME_DATA_STORE).get(id);
  request.onsuccess=()=>{
    if(currentVersion(request.result)===version)return;
    const error=progressConflict(countPhotos(request.result),!request.result);
    refusedWrites.set(tx,error);
    tx.abort();
  };
}

const checkpointStores = ["mapImages", "mapEditData", "gameData", "peopleData", "extraImages"];
const localSave = {
  revision: 0, pending: Promise.resolve(true), writing: 0, error: "", importing: false,
  savedKeys: new WeakMap(), editorWrite: Promise.resolve(true), editorError: ""
};

function allPhotos(data) {
  const list = [];
  function add(...photos) {
    for (const photo of photos) if (photo?.resource) list.push(photo);
  }
  add(data?.player?.portrait);
  for (const s of data?.photoSpots || []) add(...(s.photos || []));
  for (const b of Object.values(data?.buildings || {})) {
    add(...(b.photos || []));
    for (const r of b.rooms || []) {
      add(...(r.photos || []));
      for (const s of r.spots || []) add(...(s.photos || []));
      for (const i of r.items || []) add(...(i.photos || []));
      for (const p of r.people || []) add(p.photo, p.portrait);
    }
  }
  return list;
}

function countPhotos(data) {
  return new Set(allPhotos(data).map(p => p.id)).size;
}

function writeTransaction(stores, run) {
  return new Promise((resolve, reject) => {
    const tx = state.db.transaction([...new Set(stores)], "readwrite");
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(refusedWrites.get(tx) || tx.error || new Error("写入未完成"));
    try { run(tx); }
    catch (error) {
      tx.abort();
      reject(error);
    }
  });
}

function packLocalGame(id, data) {
  const game = normalizeGameData(data);
  const expected=localVersions.get(data)||"absent";
  const version=createId("rev");
  const sources = new Map(allPhotos(data).map(photo => [photo.id, photo.resource]));
  const assets = new Map();
  const labels = new Map();
  for (const photo of allPhotos(game)) {
    const source = sources.get(photo.id);
    const stored = localSave.savedKeys.get(source);
    let key = stored?.schoolId === id ? stored.key : labels.get(source);
    if (!key) {
      key = createId("asset");
      const blob = resourceRecordToBlob(photo.resource);
      if (!blob?.size) throw new Error("照片数据不完整，已取消写入");
      labels.set(source, key);
      assets.set(key, blob);
    }
    const { data: ignored, buffer, blob, ...meta } = photo.resource;
    photo.resource = { ...meta, assetKey: key };
  }
  return {
    game,expected,
    writeAssets(tx) {
      for (const [key, blob] of assets) tx.objectStore(MEDIA_STORE).add(blob, [id, key]);
    },
    write(tx) {
      this.writeAssets(tx);
      tx.objectStore(GAME_DATA_STORE).put({...game,_localVersion:version},id);
    },
    committed() {
      localVersions.set(data,version);
      for (const [resource, key] of labels) {
        localSave.savedKeys.set(resource, { schoolId: id, key });
        // Keep one immutable Blob handle instead of a second, base64-encoded copy.
        resource.blob = assets.get(key);
        resource.data = "";
        resource.buffer = null;
      }
    }
  };
}

async function readLocalGame(id) {
  const data = await getStoreValue(GAME_DATA_STORE, id);
  if (!data) return tagLoaded(createEmptyGameData(),null);
  // Legacy v5 saves contain inline data. Only externalize them on the next save.
  const refs = new Map();
  for (const photo of allPhotos(data)) {
    if (photo.resource.assetKey) refs.set(photo.id, photo.resource.assetKey);
  }
  if (!refs.size) return tagLoaded(normalizeGameData(data),data);
  const blobs = new Map();
  const tx = state.db.transaction(MEDIA_STORE);
  await Promise.all([...new Set(refs.values())].map(key => new Promise((resolve, reject) => {
    const request = tx.objectStore(MEDIA_STORE).get([id, key]);
    request.onsuccess = () => {
      if (!request.result?.size) return reject(new Error("本机照片缺失，已停止覆盖存档"));
      blobs.set(key, request.result);
      resolve();
    };
    request.onerror = () => reject(request.error);
  })));
  for (const photo of allPhotos(data)) {
    const key = refs.get(photo.id);
    if (key) photo.resource.blob = blobs.get(key);
  }
  const game = normalizeGameData(data);
  for (const p of allPhotos(game)) {
    if (refs.has(p.id)) localSave.savedKeys.set(p.resource, { schoolId: id, key: refs.get(p.id) });
  }
  return tagLoaded(game,data);
}

async function portableGame(id) {
  const game = await getGameData(id);
  for (const photo of allPhotos(game)) {
    const resource = photo.resource;
    if (!resource.data) resource.data = await blobToBase64(resourceRecordToBlob(resource));
    delete resource.blob;
    delete resource.buffer;
  }
  return game;
}

function showLocalSaveState() {
  const button = document.getElementById("saveState");
  if (!button) return;
  const error = localSave.error || localSave.editorError || localSave.indexError;
  const busy = state.gameDirty || localSave.writing || localSave.importing;
  if(localSave.conflict){
    button.dataset.state="error";
    button.textContent="选择进度";
    button.title=localSave.error;
    const warn=byId("storageWarning");warn.hidden=false;
    warn.textContent=localSave.conflict.deleted?"另一页已移除学校 · 点此保留本页":"另一页已更新 · 本页暂停保存，点此处理";
    return;
  }
  button.dataset.state = error ? "error" : busy ? "busy" : "ok";
  button.textContent = error ? "未保存 · 重试" : busy ? "保存中…" : "已存本机";
  button.title = error || (busy ? "正在写入浏览器" : "进度保存在当前浏览器。点击查看备份。");
  const warn = document.getElementById("storageWarning");
  warn.hidden = !error;
  warn.textContent = error ? error + "。请勿关闭页面，点此重试" : "";
}

function saveErrorMessage(error) {
  if (error?.name === "QuotaExceededError") return "本机存储空间不足，修改尚未保存";
  return "本机保存失败" + (error?.message ? " · " + error.message.slice(0, 90) : "");
}

function queueGameSave() {
  if(localSave.conflict)return Promise.resolve(false);
  const id = state.selectedSchoolId;
  if (!id || !state.gameDirty) return localSave.pending;
  clearTimeout(state.gameSaveTimer);
  const rev = localSave.revision;
  const data = state.gameData;
  localSave.writing++;
  showLocalSaveState();
  localSave.pending = localSave.pending.then(async () => {
    try {
      if(localSave.conflict)return false;
      if (!state.db) throw new Error("浏览器存储不可用");
      if (data !== state.gameData || id !== state.selectedSchoolId) return false;
      await putGameData(id, data);
      if (rev === localSave.revision) state.gameDirty = false;
      localSave.error = "";
      return true;
    } catch (error) {
      state.gameDirty = true;
      if(error.name==="ProgressConflict")reportConflict(id,data,error);
      else localSave.error = saveErrorMessage(error);
      return false;
    } finally {
      localSave.writing--;
      showLocalSaveState();
    }
  });
  return localSave.pending;
}

async function flushProgress() {
  if(localSave.conflict){openSaveChoice();return false;}
  if (localSave.importing) return false;
  if (localSave.indexError) {
    localSave.indexError = "";
    await finishSchoolJournal();
    showLocalSaveState();
    if (localSave.indexError) return false;
  }
  if (localSave.editorError) persistEditData();
  if (!await localSave.editorWrite) return false;
  if (state.gameDirty && !localSave.writing) queueGameSave();
  if (!await localSave.pending) return false;
  if (state.gameDirty) return queueGameSave();
  return true;
}

function rememberEditorWrite(job) {
  localSave.editorWrite = job.then(() => {
    localSave.editorError = "";
    return true;
  }, error => {
    localSave.editorError = saveErrorMessage(error);
    return false;
  }).finally(showLocalSaveState);
}

function forgetMapUrls(id) {
  const old = state.mapImageUrls.get(id);
  if (old) {
    URL.revokeObjectURL(old);
    state.objectUrls.delete(old);
  }
  state.mapImageUrls.delete(id);
  state.editCache.delete(id);
  state.gameCache.delete(id);
}

function releaseThumbnails() {
  for (const url of state.photoUrlCache.values()) {
    URL.revokeObjectURL(url);
    state.objectUrls.delete(url);
  }
  state.photoUrlCache.clear();
  state.photoImageCache.clear();
}

function checkpointMetaKey(id) {
  return ["checkpoint", id];
}

// Only include a map when the operation actually replaces or deletes it.
async function captureCheckpoint(id, reason, include = []) {
  const school = state.schools.find(s => s.id === id);
  if (!school) return null;
  const game = await getGameData(id);
  // A destructive action must refer to the data the player is looking at.
  // Re-reading the game for a backup must not grant a stale page write access.
  const shown=state.selectedSchoolId===id && localVersions.get(state.gameData);
  if(shown && shown!==localVersions.get(game)){
    const error=progressConflict(countPhotos(game),localVersions.get(game)==="absent");
    reportConflict(id,state.gameData,error);
    throw error;
  }
  const packed = packLocalGame(id, game);
  const content = { [GAME_DATA_STORE]: packed.game, [EDIT_DATA_STORE]: await getEditData(id) };
  for (const store of include) {
    if (store === MAP_IMAGE_STORE) content[store] = await getMapImage(id);
    else if (!(store in content)) content[store] = await getStoreValue(store, id);
  }
  const summary = { id, name: school.name, reason, at: Date.now(), photos: countPhotos(game) };
  return { summary, content, school: { ...school }, packed };
}

function writeCheckpoint(tx, copy) {
  const { summary, content, school, packed } = copy;
  // The checkpoint holds its own structured data. Persist only newly
  // externalised legacy media, without rewriting live progress.
  guardProgress(tx,summary.id,packed.expected);
  packed.writeAssets(tx);
  tx.objectStore(BACKUP_STORE).put({ content, school }, summary.id);
  tx.objectStore(APP_SETTINGS_STORE).put(summary, checkpointMetaKey(summary.id));
}

async function protectProgress(id, reason, include = []) {
  try {
    if (!await flushProgress()) return false;
    const copy = await captureCheckpoint(id, reason, include);
    if (!copy) return false;
    await writeTransaction([BACKUP_STORE, APP_SETTINGS_STORE, GAME_DATA_STORE, MEDIA_STORE], tx => writeCheckpoint(tx, copy));
    await refreshCheckpoints();
    void pruneMedia(id).catch(console.warn);
    return true;
  } catch (error) {
    setGameNotice("未能保留恢复点，操作已取消。" + describeLibraryError(error));
    return false;
  }
}

async function refreshCheckpoints() {
  const host = document.getElementById("checkpoints");
  if (!host || !state.db) return;
  const request = state.db.transaction(APP_SETTINGS_STORE).objectStore(APP_SETTINGS_STORE)
    .getAll(IDBKeyRange.bound(["checkpoint"], ["checkpoint", []]));
  request.onsuccess = () => {
    host.hidden = !request.result.length;
    host.innerHTML = '<summary>本机恢复点 · 每个校区保留最近一次</summary>' +
      request.result.sort((a,b) => b.at-a.at).map(r =>
        '<button type="button" class="restore-copy" data-restore="' + escapeAttr(r.id) + '"><b>' +
        escapeHtml(r.name) + ' · ' + r.photos + ' 张</b><span>' + escapeHtml(r.reason) + '前 · ' +
        new Date(r.at).toLocaleString() + '</span></button>').join("");
  };
}

async function restoreCheckpoint(id) {
  if (state.editorEnabled || state.album.syncRunning || localSave.importing) {
    setGameNotice("请先退出编辑或等保存完成"); return;
  }
  const snapshot = await getStoreValue(BACKUP_STORE, id);
  if (!snapshot || !window.confirm("恢复「" + snapshot.school.name + "」到这次操作之前？当前进度会保留为新的恢复点。")) return;
  if (!await flushProgress()) return;
  const stores = Object.keys(snapshot.content);
  const previous = await captureCheckpoint(id, "回退", stores);
  const next = [...state.schools];
  const index = next.findIndex(s => s.id===id);
  if (index < 0) next.push(snapshot.school);
  else next[index]=snapshot.school;
  clearLibrarySyncQueue();
  state.album.autoReady = false;
  await writeTransaction([...stores, MEDIA_STORE, BACKUP_STORE, APP_SETTINGS_STORE], tx => {
    if (previous) writeCheckpoint(tx, previous);
    else {
      guardProgress(tx,id,"absent");
      tx.objectStore(BACKUP_STORE).delete(id);
      tx.objectStore(APP_SETTINGS_STORE).delete(checkpointMetaKey(id));
    }
    for (const store of stores) {
      const raw=snapshot.content[store];
      const value=store===GAME_DATA_STORE && raw ? {...raw,_localVersion:createId("rev")}:raw;
      if (value == null) tx.objectStore(store).delete(id);
      else tx.objectStore(store).put(value, id);
    }
    journalSchoolChanges(tx,[snapshot.school]);
  });
  state.schools=next;
  forgetMapUrls(id);
  await finishSchoolJournal();
  toggleGameInfoPanel(false);
  await refreshCheckpoints();
  await enterSchool(id);
  setGameNotice("已恢复本机进度，资料库未改动");
}

function bindStorageSafety() {
  window.addEventListener("storage", event=>{
    if(!state.db || event.key!==STORAGE_KEY || event.storageArea!==localStorage || !event.newValue)return;
    receiveSchoolIndex(loadSchools());
    void refreshCheckpoints();
  });
  document.getElementById("checkpoints").addEventListener("click", event => {
    const row = event.target.closest("[data-restore]");
    if (row) restoreCheckpoint(row.dataset.restore).catch(error => setGameNotice(describeLibraryError(error)));
  });
  const retry = () => {
    if (!state.db) return setGameNotice("浏览器存储不可用，请检查浏览器设置");
    if(localSave.conflict)return openSaveChoice();
    if (localSave.error || localSave.editorError || localSave.indexError) void flushProgress();
    else { setGameInfoTab("info"); toggleGameInfoPanel(true); }
  };
  document.getElementById("saveState").addEventListener("click", retry);
  document.getElementById("storageWarning").addEventListener("click", retry);
  window.addEventListener("beforeunload", event => {
    if (state.gameDirty || localSave.conflict || localSave.writing || localSave.editorError || localSave.indexError || state.confirming || localSave.importing || state.album.syncRunning || hasEditorDraft()) {
      event.preventDefault(); event.returnValue = true;
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state.gameDirty) void queueGameSave();
  });
  window.addEventListener("pagehide", () => { if (state.gameDirty) void queueGameSave(); });
}
// Reclaim detached photo payloads only after a new checkpoint replaces the
// preceding one. The read and the deletes share a transaction with live data.
async function pruneMedia(id) {
  await writeTransaction([BACKUP_STORE, GAME_DATA_STORE, MEDIA_STORE], tx => {
    const backup = tx.objectStore(BACKUP_STORE).get(id);
    const current = tx.objectStore(GAME_DATA_STORE).get(id);
    const media = tx.objectStore(MEDIA_STORE);
    const keys = media.getAllKeys(IDBKeyRange.bound([id],[id,[]]));
    keys.onsuccess = () => {
      const retained = new Set();
      for (const game of [current.result,backup.result?.content?.[GAME_DATA_STORE]]) {
        for (const photo of allPhotos(game)) retained.add(photo.resource.assetKey);
      }
      for (const key of keys.result) if (!retained.has(key[1])) media.delete(key);
    };
  });
}

// The map, transformed points and collision data must advance together. Do not
// change the selected school or accept other edits while encoding the canvas.
async function applyEditorSave(save) {
  if (state.confirming || !state.mapImage || !state.editorEnabled) return;
  const id = state.selectedSchoolId;
  if (save===saveCropDraft && state.cropDraft.length>=3) {
    const outside=state.gameData.photoSpots.filter(p=>!pointInPolygon(p,state.cropDraft));
    if (outside.length && !confirm("有 "+outside.length+" 个拍照点在裁剪范围外。裁剪后将无法在地图上访问它们。仍要继续？")) return;
  }
  const shell = document.querySelector(".app-shell");
  state.confirming=true;
  shell.inert=true;
  const keys=["cropDraft","rotationDraft","rotationDraftSteps","draftPolygon","draftShape","baseDraftActions","structureDraftActions"];
  const drafts=Object.fromEntries(keys.map(k=>[k,state[k]]));
  const original=getSelectedEditData();
  const coordinates=[state.gameData.player,...state.gameData.photoSpots].map(p=>[p,p.x,p.y]);
  try {
    if (!await flushProgress()) return;
    if (save!==saveBaseDraft) state.editCache.set(id,structuredClone(original));
    await save();
    setGameNotice("地图已保存，可在设置中恢复上一步");
  } catch(error) {
    Object.assign(state,drafts);
    state.editCache.set(id,original);
    for (const [point,x,y] of coordinates) Object.assign(point,{x,y});
    markStructureLayerDirty();
    renderEditorState();
    queueDraw();
    setGameNotice("地图保存未完成，已保留草稿。"+describeLibraryError(error));
  } finally {
    state.confirming=false;
    shell.inert=false;
  }
}

// A combined map and its pins must change coordinate systems together.
// Limit this to the stock v4 inset. A custom base or edited collision layer
// must continue using its own image and coordinates.
async function upgradeCampusInset(school,edit,game) {
  const id=school.id,meta=school.mapMeta;
  if((school.officialId||school.layoutKey)!==USTC_WORLD.id || school.editedBase ||
    !school.mapImageStored || ![USTC_WORLD.id+".webp",USTC_WORLD.id+".png"].includes(school.mapImageName) ||
    meta?.width!==4446 || meta.height!==2701 || edit.structureSelections.length)return false;
  // Two tabs may start up against the same inset. Only adopt the other's
  // result for a completed stock-map upgrade, never a general save conflict.
  const resume=async()=>{
    const list=await getStoreValue(APP_SETTINGS_STORE,"restoreJournal")||loadSchools();
    const next=list.find(s=>s.id===id);
    if(!next||next.editedBase||(next.officialId||next.layoutKey)!==USTC_WORLD.id)return false;
    const world=campusFootprints(USTC_WORLD);
    if(next.mapMeta?.width!==world.width||next.mapMeta.height!==world.height ||
      !matchesCampusLayout(world,await getEditData(id)))return false;
    forgetMapUrls(id);
    Object.assign(school,next);
    await refreshCheckpoints();
    return true;
  };
  const upgrade=async()=>{
    if(await resume())return true;
    try{return await writeCampusInsetUpgrade(school,edit,game) || resume();}
    catch(error){
      if(error.name==="ProgressConflict" && await resume())return true;
      throw error;
    }
  };
  return navigator.locks ? navigator.locks.request("campus-inset-"+id,upgrade) : upgrade();
}

async function writeCampusInsetUpgrade(school,edit,game){
  const id=school.id;
  const old=makeUnitedCampus(USTC_WORLD,INSET_OFFSETS);
  if(!matchesCampusLayout(old,edit))return false;
  const base=await getMapImage(id);
  if(!base?.size)return false;
  const size=await readImageNaturalSize(base);
  if(size.width!==old.width||size.height!==old.height)return false;
  const world=campusFootprints(USTC_WORLD);
  const packed=packLocalGame(id,game);
  rebaseInsetProgress(packed.game,old,world);
  const labels=new Map(edit.structureRegions.map(r=>[r.id,r]));
  const nextEdit=normalizeEditData({structureRegions:world.regions.map(r=>{
    const previous=labels.get(r.id);
    return previous?{...r,name:previous.name,color:previous.color,createdAt:previous.createdAt}:r;
  })});
  await readyLandscape();
  const canvas=campusRaster(USTC_WORLD);
  const blob=await canvasToBlob(canvas,"image/webp",.93);
  canvas.width=1;
  const name=USTC_WORLD.id+(blob.type==="image/webp"?".webp":".png");
  const mapMeta=await createMapMetaFromFile(new File([blob],name,{type:blob.type}));
  if(mapMeta.width!==world.width||mapMeta.height!==world.height)throw new Error("新版校园图未能生成");
  const next={...school,mapImageName:name,mapMeta,artEdition:CAMPUS_ART_EDITION};
  await writeTransaction([MAP_IMAGE_STORE,EDIT_DATA_STORE,GAME_DATA_STORE,MEDIA_STORE,BACKUP_STORE,APP_SETTINGS_STORE],tx=>{
    guardProgress(tx,id,packed.expected);
    const raw=tx.objectStore(GAME_DATA_STORE).get(id);
    const geometry=tx.objectStore(EDIT_DATA_STORE).get(id);
    const backups=tx.objectStore(BACKUP_STORE);
    const saved=backups.get(id);
    saved.onsuccess=()=>{
      // A concurrent editor can change only the structure layer.
      if(JSON.stringify(normalizeEditData(geometry.result))!==JSON.stringify(edit)){
        refusedWrites.set(tx,new Error("地图已在另一页修改，请重新进入"));tx.abort();return;
      }
      if(saved.result){
        // An existing undo point can omit the unchanged map. Keep its original
        // progress and pin it to the old image before replacing that image.
        if(!(MAP_IMAGE_STORE in saved.result.content)){
          saved.result.content[MAP_IMAGE_STORE]=base;
          backups.put(saved.result,id);
        }
      }else{
        backups.put({school,content:{[MAP_IMAGE_STORE]:base,[EDIT_DATA_STORE]:edit,[GAME_DATA_STORE]:raw.result}},id);
        tx.objectStore(APP_SETTINGS_STORE).put({id,name:school.name,reason:"更新校区道路",at:Date.now(),
          photos:countPhotos(game)},checkpointMetaKey(id));
      }
    };
    tx.objectStore(MAP_IMAGE_STORE).put(blob,id);
    tx.objectStore(EDIT_DATA_STORE).put(nextEdit,id);
    packed.write(tx);
    journalSchoolChanges(tx,[next]);
  });
  forgetMapUrls(id);
  Object.assign(school,next);
  await finishSchoolJournal();
  await refreshCheckpoints();
  return true;
}

async function storeEditedMap(school,file) {
  const mapMeta=await createMapMetaFromFile(file);
  if (!mapMeta.width || !mapMeta.height) throw new Error("无法读取地图");
  const backup=await captureCheckpoint(school.id,"修改底图",[MAP_IMAGE_STORE]);
  const packed=packLocalGame(school.id,state.gameData);
  const next={...school,mapMeta,mapImageName:file.name,mapImageStored:true,editedBase:true};
  await writeTransaction([MAP_IMAGE_STORE,EDIT_DATA_STORE,GAME_DATA_STORE,MEDIA_STORE,BACKUP_STORE,APP_SETTINGS_STORE], tx => {
    guardProgress(tx,school.id,packed.expected);
    writeCheckpoint(tx,backup);
    tx.objectStore(MAP_IMAGE_STORE).put(file,school.id);
    tx.objectStore(EDIT_DATA_STORE).put(normalizeEditData(getSelectedEditData()),school.id);
    packed.write(tx);
    journalSchoolChanges(tx,[next]);
  });
  packed.committed();
  Object.assign(school,next);
  await finishSchoolJournal();
  await refreshCheckpoints();
  void pruneMedia(school.id).catch(console.warn);
}

// All roster additions and removals are serialised with the affected game
// records. A tab adding a campus must not drop a fork created in another tab.
// The journal stays an array, so older interrupted updates are still readable.
function journalSchoolChanges(tx,upserts,removed=[]) {
  const store=tx.objectStore(APP_SETTINGS_STORE);
  const request=store.get("restoreJournal");
  request.onsuccess=()=>{
    const rows=new Map((request.result || loadSchools()).map(s=>[s.id,s]));
    for(const id of removed)rows.delete(id);
    for(const school of upserts)rows.set(school.id,school);
    store.put([...rows.values()],"restoreJournal");
  };
}

function receiveSchoolIndex(list) {
  const active=getSelectedSchool();
  const prior=new Map(state.schools.map(s=>[s.id,s]));
  const schools=normalizeSchools(list).map(item=>{
    const previous=prior.get(item.id);
    prior.delete(item.id);
    if(!previous)return item;
    if(previous===active){
      // Keep the map metadata that matches the currently displayed image.
      // An externally edited base will be reloaded after conflict resolution.
      if(previous.mapMeta?.updatedAt!==item.mapMeta?.updatedAt)return previous;
    }else if(previous.mapMeta?.updatedAt!==item.mapMeta?.updatedAt)forgetMapUrls(item.id);
    return Object.assign(previous,item);
  });
  if(active && prior.has(active.id)){
    // The other tab removed our school. Keep its in-memory map accessible
    // until the player has chosen whether to save a separate copy.
    prior.delete(active.id);
    schools.push(active);
    reportConflict(active.id,state.gameData,progressConflict(0,true));
  }
  for(const id of prior.keys())forgetMapUrls(id);
  state.schools=schools;
  if(els.schoolDialog.open)renderSchoolList();
  if(state.homeOpen && !state.pocketLoading && !state.loadingSchool)refreshHome();
}

// Metadata-only changes may reorder or rename schools, never add or remove
// an id. Pull in unseen additions even if the storage event is still pending.
function saveSchoolMetadata() {
  const current=new Map(normalizeSchools(loadSchools()).map(s=>[s.id,s]));
  const rows=[];
  for(const school of state.schools){
    const saved=current.get(school.id);
    if(!saved)continue;
    rows.push(school);
    current.delete(school.id);
  }
  rows.push(...current.values());
  localStorage.setItem(STORAGE_KEY,JSON.stringify(rows));
}

async function finishSchoolJournal() {
  try {
    let index=null,writeError=null;
    await writeTransaction([APP_SETTINGS_STORE],tx=>{
      const store=tx.objectStore(APP_SETTINGS_STORE);
      const read=store.get("restoreJournal");
      read.onsuccess=()=>{
        if(!read.result)return;
        try {
          index=read.result;
          localStorage.setItem(STORAGE_KEY,JSON.stringify(index));
          store.delete("restoreJournal");
        }catch(error){writeError=error;}
      };
    });
    if(writeError)throw writeError;
    if(!index && localSave.metadataRetry)saveSchoolMetadata();
    localSave.metadataRetry=false;
    receiveSchoolIndex(loadSchools());
    scheduleLibrarySync();
    return true;
  } catch (error) {
    localSave.indexError="校区索引保存失败，重试后再切换";
    showLocalSaveState();
    return false;
  }
}
async function insertSchool(school, map, edit, game, people, extras, index=state.schools) {
  const packed=packLocalGame(school.id,normalizeGameData(game));
  const next=[...index,school];
  await writeTransaction([...checkpointStores, APP_SETTINGS_STORE, MEDIA_STORE], tx => {
    guardProgress(tx,school.id,"absent");
    if (map) tx.objectStore(MAP_IMAGE_STORE).add(map,school.id);
    tx.objectStore(EDIT_DATA_STORE).add(normalizeEditData(edit),school.id);
    packed.write(tx);
    tx.objectStore(PEOPLE_DATA_STORE).add(people || null,school.id);
    tx.objectStore(EXTRA_IMAGES_STORE).add(Array.isArray(extras)?extras:[],school.id);
    journalSchoolChanges(tx,[school]);
  });
  state.schools=next;
  await finishSchoolJournal();
}
// The only recovery writes allowed from a stale tab are to a brand-new ID.
// Nothing in this path talks to an external directory or a chat provider.
function reportConflict(id,data,error){
  if(data!==state.gameData || id!==state.selectedSchoolId || localSave.conflict)return;
  localSave.conflict={id,data,photos:error.photos,deleted:!!error.deleted};
  localSave.error="另一个页面已更新存档，本页修改仍在这里";
  stopWalking();
  pauseLibrary();
  setTimeout(()=>{if(localSave.conflict && !document.hidden)openSaveChoice();},0);
}
function openSaveChoice(){
  const c=localSave.conflict;
  if(!c || c.data!==state.gameData || c.id!==state.selectedSchoolId)return;
  stopWalking();
  let d=byId("saveChoice");
  if(!d){
    d=document.createElement("dialog");
    d.id="saveChoice";d.className="field-dialog";d.setAttribute("aria-labelledby","saveChoiceTitle");
    document.body.append(d);
    d.oncancel=e=>{if(clearingConflict)e.preventDefault();};
  }
  if(d.open)return;
  d.innerHTML=`<div class="field-head"><div><small>${escapeHtml(getSelectedSchool().name)}</small>
    <h2 id="saveChoiceTitle">有两份不同的进度</h2></div>
    <button type="button" class="bare modal-x" id="saveChoiceClose" aria-label="暂时保留本页">${ink("close")}</button></div>
    <div class="config-body"><p>${c.deleted?"另一页已经移除了这所学校。":"另一页已保存新进度。"}本页已暂停保存，资料库自动同步也已暂停。</p>
      <div class="version-sizes"><span>本页待保存 <strong>${countPhotos(c.data)} 张照片</strong></span>
      <span>本机另一页 <strong>${c.deleted?"已移除":c.photos+" 张照片"}</strong></span></div>
      <button class="mem-button main wide" id="forkSave" type="button">${ink("save")}把本页另存为副本</button>
      <p>副本保留本页的地图、照片和手记。原存档不变，副本可从「导入与管理」找到。</p>
      <details><summary>${c.deleted?"接受移除，离开这所学校":"只使用另一页的进度"}</summary>
        <p>这会丢弃本页尚未保存的修改，包括刚添加的照片。想保留两份，请选上面的另存为副本。</p>
        <button class="mem-button danger wide" id="loadOtherSave" type="button">放弃本页修改，重新载入</button>
      </details>
      <p role="status" id="saveChoiceStatus"></p>
    </div>`;
  byId("saveChoiceClose").onclick=()=>d.close();
  byId("forkSave").onclick=()=>void resolveSaveChoice(c,true);
  byId("loadOtherSave").onclick=()=>void resolveSaveChoice(c,false);
  d.showModal();
}
let clearingConflict=false;
async function resolveSaveChoice(c,keep){
  if(c!==localSave.conflict||clearingConflict||state.selectedSchoolId!==c.id||state.gameData!==c.data)return;
  const dialog=byId("saveChoice"),status=byId("saveChoiceStatus");
  if(localSave.importing||state.confirming||state.album.syncRunning||localSave.writing||state.loadingSchool){
    status.textContent="请等当前操作完成后再试。";return;
  }
  clearingConflict=true;
  localSave.importing=true;
  const buttons=[...dialog.querySelectorAll("button")];
  buttons.forEach(b=>b.disabled=true);
  status.textContent=keep?"正在本机保留副本…":"正在读取本机进度…";
  clearTimeout(state.gameSaveTimer);
  try{
    const source=getSelectedSchool();
    const savedIndex=normalizeSchools(await getStoreValue(APP_SETTINGS_STORE,"restoreJournal")||loadSchools());
    let id=c.id;
    if(keep){
      const url=state.mapImageUrls.get(source.id);
      const map=url?.startsWith("blob:")?await (await fetch(url)).blob():await getMapImage(source.id);
      if(source.mapImageStored&&!map?.size)throw new Error("未找到本页的底图，已停止另存");
      const people=await getPeopleData(source.id);
      const extra=await getExtraImages(source.id);
      const edit=getSelectedEditData();
      id=createId("school");
      let name=source.name+"（本页副本）";
      for(let i=2;savedIndex.some(s=>s.name===name);i++)name=source.name+"（本页副本 "+i+"）";
      const school={...source,id,officialId:"",layoutKey:source.officialId||source.layoutKey||"",
        name,createdAt:new Date().toISOString(),libraryUpdatedAt:""};
      await insertSchool(school,map,edit,c.data,people,extra,savedIndex);
    }else{
      if(!savedIndex.some(s=>s.id===id))id=savedIndex[0]?.id||null;
      const next=savedIndex.find(s=>s.id===id);
      if(next){
        // Check the other version before discarding this page's unsaved data.
        await getGameData(id);
        if(next.mapImageStored && !(await getMapImage(id))?.size)
          throw new Error("另一份进度缺少地图，已保留本页");
      }
      state.schools=savedIndex;
    }
    localSave.error="";
    localSave.conflict=null;
    localSave.pending=Promise.resolve(true);
    state.gameDirty=false;
    state.editorEnabled=false;
    resetTransientDrafts();
    state.selectedSchoolId=id;
    saveCurrentSchoolId(id);
    forgetMapUrls(c.id);
    for(const modal of document.querySelectorAll("dialog[open]"))modal.close();
    toggleGameInfoPanel(false);
    await renderAll({fit:true});
    if(state.mapImage)setGameNotice(keep?"已另存本页副本，原存档仍保留":"已载入本机最新进度");
  }catch(err){
    status.textContent=saveErrorMessage(err)+"。请保留本页。";
  }finally{
    buttons.forEach(b=>b.disabled=false);
    clearingConflict=false;
    localSave.importing=false;
    showLocalSaveState();
  }
}
