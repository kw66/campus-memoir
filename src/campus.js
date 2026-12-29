// The cover and the map share one school registry and one coordinate system.
const canEditCampus=new URLSearchParams(location.search).get("editor")==="1";
const byId = id => document.getElementById(id);
const lineArt = {
  scooter:"M8 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0m14 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0M5 17h8l3-7 3 7m-3-7-1-5h-3M3 9h6m-2 0 4 8m5-11h3v3h-3",
  book: "M3 4h4c3 0 5 2 5 2s2-2 5-2h4v15h-4c-3 0-5 2-5 2s-2-2-5-2H3z M12 6v15 M6 8h2m-2 4h2m8-4h2",
  plus: "M5 12h14M12 5v14", minus: "M5 12h14", down: "M6 9l6 6 6-6", up: "M6 15l6-6 6 6",
  next: "M4 12h16m-7-7 7 7-7 7", back: "M20 12H4m7-7-7 7 7 7", close: "M6 6l12 12M6 18 18 6",
  folder: "M3 6q0-2 2-2h5l2 3h7q2 0 2 2v9q0 2-2 2H5q-2 0-2-2z M4 10h16",
  camera: "M3 8q0-1 2-1h2l2-3h6l2 3h2q2 0 2 2v9q0 2-2 2H5q-2 0-2-2z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0M18 10h.1",
  settings: "M9 4l1-2h4l1 2 2 1 2-.2 2 3-1.3 2 .3 2-.3 2 1.3 2-2 3-2-.2-2 1-1 2h-4l-1-2-2-1-2 .2-2-3 1.3-2-.3-2 .3-2L3 8l2-3L7 5z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0",
  layers: "M2 7l10-5 10 5-10 5z M2 12l10 5 10-5M2 17l10 5 10-5",
  locate: "M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M2 12h4m12 0h4M12 2v4m0 12v4M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  compass: "M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M16.5 7.5l-3 6-6 3 3-6z",
  photo: "M3 5h18v14H3zM3 17l5-6 5 5 3-3 5 5M16 9a1 1 0 1 1-2 0 1 1 0 1 1 2 0",
  trail: "M4 18h.2M6 18h10a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h5m0 0-3-3m3 3-3 3M21 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  pencil: "M4 16 16 4q1.5-1.5 3 0l1 1q1.5 1.5 0 3L8 20l-5 1zM14 6l4 4",
  mouse: "M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0zM12 6v4",
  zoom: "M3 10a7 7 0 1 1 14 0 7 7 0 1 1-14 0M15 15l6 6M6 10h8m-4-4v8",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4",
  pin:"M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  door:"M3 21h18M6 21V4l10-2v19m0-16h3v16M12 12h.2",
  people:"M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 20a7 6 0 0 1 14 0m0-15q6 3 0 6m1 3q3 1 3 5",
  building:"M2 21h20M5 21V7l7-4 7 4v14M9 9h1m4 0h1m-6 4h1m4 0h1m-5 8v-4h4v4",
  calendar: "M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M8 14h1m3 0h1m3 0h.1M8 17h1m3 0h1",
  shrink: "M4 5l8 8 8-8M4 19h16",
  zoomOut: "M3 10a7 7 0 1 1 14 0 7 7 0 1 1-14 0M15 15l6 6M6 10h8",
  chat: "M3 6q0-2 2-2h14q2 0 2 2v9q0 2-2 2h-8l-5 4v-4H5q-2 0-2-2zM8 9h8m-8 4h5",
  turn: "M8 4H5q-2 0-2 2v10q0 2 2 2h11m-4-4 4 4-4 4M11 4h9v9",
  trash: "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7",
  save: "M5 4h11l4 4v12H4V4zM8 4v6h7V4M8 20v-6h8v6",
  spark: "M10 3q1 9 8 10-7 1-8 9-1-8-8-9 7-1 8-10ZM19 2v6m-3-3h6",
  check: "M4 12l5 5L20 6",
  box: "M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5"
};
function ink(name) {
  return '<svg class="ink" viewBox="0 0 24 24" aria-hidden="true"><path d="' + lineArt[name] + '"/></svg>';
}

// Four small, decorative campus vignettes, not map data.
function campusStamp(i) {
  const tones = [["#f6c676","#ab583a","#e79057"],["#c8dfce","#237265","#569989"],["#b9d9eb","#366291","#699bba"],["#ead3c1","#9b6146","#d99673"]][i];
  const [sky,side,face] = tones;
  const tree = (x,y,r) => '<path d="M'+x+' '+y+'v12" stroke="#755535" stroke-width="2"/><circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#507d59"/><circle cx="'+(x-1.6)+'" cy="'+(y-2)+'" r="'+(r*.8)+'" fill="#88a45a"/>';
  function block(x,y,w,h) {
    let windows = "";
    for (let col = 3; col < w-1; col+=5) {
      for (let row = 4; row<h-1; row+=5) windows+='<rect x="'+col+'" y="'+row+'" width="2.7" height="3" fill="#fcf3d9"/>';
    }
    return '<g transform="translate('+x+' '+y+')"><rect width="'+w+'" height="'+h+'" fill="'+face+'"/><path d="M'+w+' 0l6 2v'+h+'l-6-2z" fill="'+side+'"/><path d="M-1 0h'+(w+2)+'" stroke="'+side+'" stroke-width="2"/>'+windows+'</g>';
  }
  const skyline = [
    () => block(8,19,22,18)+block(34,9,16,28)+block(26,25,17,12),
    () => block(9,22,42,15)+block(22,15,16,22)+'<path d="M18 16l12-9 12 9z" fill="'+side+'"/><path d="M26 38v-9a4 4 0 0 1 8 0v9" fill="#155149"/><circle cx="30" cy="20" r="3" fill="#ffedc3"/>',
    () => block(12,14,15,23)+block(34,18,15,19)+block(19,25,22,12),
    () => block(15,19,35,18)+'<path d="M10 20l22-12 22 12z" fill="'+side+'"/><path d="M22 22v15m9-15v15m9-15v15" stroke="#ffedc3" stroke-width="3"/>'
  ];
  return '<svg viewBox="0 0 64 44" aria-hidden="true" class="stamp-art"><path d="M2 37a30 30 0 0 1 60 0" fill="'+sky+'"/><circle cx="19" cy="12" r="6" fill="#fff4bd"/><path d="M43 6l4 2 4-4M53 10l3 1 3-3" stroke="#567169" fill="none" stroke-linecap="round"/><ellipse cx="32" cy="37" rx="32" ry="4" fill="#a4b770"/>'+skyline[i]()+tree(9,26,6)+tree(54,26,7)+tree(60,31,4)+'<path d="M5 39h54" stroke="#477c53" stroke-width="1.5"/></svg>';
}

function installedCampus(item) {
  const name = item.name.replace(/\s*3D$/, "");
  return state.schools.find(s => s.officialId === item.id ||
    (!s.officialId && (s.name === item.name || s.name === name) && s.mapImageStored));
}

function resumeEntry(school){
  const loaded=school===getSelectedSchool() && state.mapImage && !state.loadingSchool;
  const {location:where,player}=state.gameData;
  const area=loaded && currentDistrict()?.area;
  const room=loaded && where.kind==="building" && state.gameData.buildings[where.buildingId]?.rooms.find(r=>r.id===where.roomId);
  const name=loaded && where.kind==="building" && getStructureRegionById(where.buildingId)?.name;
  const place=[area,room?.name||name].filter(Boolean).join(" · ");
  const hint=place?"继续漫游 · "+place:"继续漫游";
  // Do not display imported portraits or private photos on the cover.
  const avatar=loaded && !(player.usePortrait!==false && player.portrait)
    ?`<img class="resume-face" src="${playerStyles[styleIndex(player.look)].url}" alt="">`:ink("trail");
  return `<button type="button" class="resume" data-resume="${escapeAttr(school.id)}">
    ${avatar}<span><small>${escapeHtml(hint)}</small><b>${escapeHtml(school.name)}</b></span>${ink("next")}</button>`;
}

function refreshHome() {
  const back = byId("localSchools");
  updateFirstOutfit();
  const school = getSelectedSchool() || state.schools[0];
  back.hidden = !school;
  byId("newCampus").hidden=!canEditCampus;
  byId("editorToggleButton").hidden=!canEditCampus;
  byId("newSchoolChoiceButton").hidden=!canEditCampus;
  byId("storyList").innerHTML=STORY_CAMPUSES.map(c=>{
    const installed=state.schools.some(s=>s.officialId===c.id);
    return `<div class="home-world"><button type="button" class="campus-row" data-story="${c.id}">
      <i class="world-art ${c.theme}"></i><span class="school-name"><b>${c.title}</b><small>${c===USTC_WORLD?"一校四区 · 校车直达":"集美校区 · 三鉴湖"}</small></span>
      <em>${installed?"继续":"出发"}</em>${ink("next")}</button>
      ${c===USTC_WORLD?`<div class="home-districts">${CAMPUS_PLANS.slice(0,4).map(d=>`<button type="button" data-start="${d.key}">${d.area}</button>`).join("")}</div>`:""}</div>`;
  }).join("");
  back.innerHTML=school?resumeEntry(school):"";
  byId("welcomeTitle").textContent = school ? "换个地方走走" : "从哪里出发？";
  updateHomeDownload();
}

function updateHomeDownload() {
  const loading=Boolean(state.pocketLoading || state.loadingSchool);
  byId("storyNote").hidden=!!state.schools.length && !loading && byId("storyNote").textContent==="选一处出发，随时都能回来。";
  for(const b of document.querySelectorAll("#firstLook,#storyList button,#manageCampus,#newCampus,#homeInfo,#localSchools button")) b.disabled=loading;
}

function stopWalking() {
  state.movementKeys.clear();
  state.lastGameFrameTime = 0;
  clearMoveTarget();
  state.spacePanning = false;
}

function inputBlocked() {
  return state.homeOpen || state.loadingSchool || localSave.importing || state.confirming ||
    document.hidden || Boolean(document.querySelector("dialog[open]")) || !els.gameInfoPanel.hidden;
}

function hasEditorDraft() {
  return state.editorEnabled && Boolean(state.draftPolygon.length || state.draftShape || state.cropDraft.length ||
    state.rotationDraft || state.baseDraftActions.length ||
    state.activeStroke || state.structureSelectionPreview);
}

function allowLeaveEditor() {
  if (hasEditorDraft() && !window.confirm("还有未保存的地图修改，放弃草稿并退出？")) return false;
  if (state.editorEnabled) {
    state.editorEnabled = false;
    state.activeTool = "pan";
    state.editorMode = "crop";
    state.editLayer = "base";
    state.showBaseLayer = true;
    state.showStructureLayer = false;
    resetTransientDrafts();
    setGameViewToDefaultFollow();
    renderEditorState();
    renderGamePanel({force:true});
    queueDraw();
  }
  return true;
}

async function campusHome() {
  stopWalking();
  if (!allowLeaveEditor() || !await flushProgress()) return;
  setGameNotice("");
  state.homeOpen = true;
  updateCampusLayout();
}

function updateCampusLayout() {
  const school = getSelectedSchool();
  const home = !school || state.homeOpen === true;
  document.body.classList.toggle("at-home", home);
  byId("welcome").hidden = !home;
  document.querySelector(".game-layout").hidden = home;
  document.querySelector(".topbar").hidden = home;
  if (home) refreshHome();
  byId("headerCampus").textContent = school?.name.replace("中国科学技术大学 · ","中科大 · ").replace("中国科学技术大学","").replace(/\s*3D$/,"") || "选择学校";
  syncSceneControls();
}

function syncSceneControls() {
  const interior = isInsideBuildingView();
  document.body.classList.toggle("is-editing", state.editorEnabled);
  document.body.classList.toggle("is-inside", interior);
  byId("leaveBuilding").hidden = !interior;
  syncRideButton();
  updateFloorView();
  tellTime();
  syncDistrictName();
  byId("mapTools").hidden = interior || !state.mapImage;
  const current = getSelectedNearbyInteractionTarget();
  const mini = document.body.dataset.sheet === "mini";
  const title = state.editorEnabled ? "地图编辑" : interior ? els.currentSchool.textContent :
    !current ? "漫游手记" : mini ? current.kind==="photoSpot" ? getPhotoSpotDisplayName(current.spot) : current.label : current.kind==="photoSpot" ?
      getPhotoSpotEntrance(current.spot) ? "建筑入口" : "校园打卡" : "身边的地方";
  byId("sheetTitle").textContent=guidedPath?.length>330?(guidedPath.guide?guidedPath.guide.label+"同行":"在路上"):title;
  const symbol = state.editorEnabled ? "pencil" : interior ? "door" :
    !current ? "compass" : current.kind==="photoSpot" ? "pin" : "building";
  const badge = byId("sheetBadge");
  if (badge.dataset.icon !== symbol) {
    badge.dataset.icon = symbol;
    badge.innerHTML = ink(symbol);
  }
  if (interior) els.zoomReadout.hidden = true;
}

function setSheet(size) {
  document.body.dataset.sheet = size;
  byId("sheetToggle").setAttribute("aria-expanded",String(size==="full"));
  byId("sheetToggle").querySelector("span").textContent = size==="full" ? "半屏" : size==="mini" ? "打开" : "展开";
  byId("sheetToggle").setAttribute("aria-label",size==="full" ? "恢复半屏" : size==="mini" ? "打开手记" : "展开手记");
  byId("sheetCollapse").hidden = size==="mini";
  syncSceneControls();
  requestAnimationFrame(resizeScene);
}

function resizeScene() {
  if (document.body.classList.contains("at-home")) return;
  syncDistrictName();
  const before = state.canvasSize;
  resizeCanvas();
  if (!state.mapImage) return;
  if (state.editorEnabled || state.freeView) {
    state.view.x += (state.canvasSize.width-before.width)/2;
    state.view.y += (state.canvasSize.height-before.height)/2;
    clampView();
  } else followPlayer();
  queueDraw();
}

function bindDrawer() {
  const grip = byId("sheetGrip");
  const cycle = () => setSheet(document.body.dataset.sheet==="half" ? "full" : "half");
  byId("sheetCollapse").onclick = () => setSheet("mini");
  byId("sheetToggle").onclick = cycle;
  let start = 0;
  grip.onpointerdown = e => { start=e.clientY; grip.setPointerCapture(e.pointerId); };
  grip.onpointerup = e => {
    const dy = e.clientY - start;
    if (Math.abs(dy)<12) return cycle();
    const size = document.body.dataset.sheet;
    if (dy<0) setSheet(size==="mini" ? "half" : "full");
    else setSheet(size==="full" ? "half" : "mini");
  };
  grip.onclick = e => { if (!e.detail) cycle(); };
  setSheet("half");
}

function bindCampusUI() {
  document.querySelectorAll("[data-icon]").forEach(el => { el.innerHTML = ink(el.dataset.icon); });
  byId("homeButton").onclick = campusHome;
  byId("homeInfo").onclick = () => toggleGameInfoPanel(true);
  document.body.classList.toggle("creator-access",canEditCampus);
  byId("newCampus").onclick = async () => { await openSchoolDialog(); chooseNewSchoolPanel(); };
  byId("manageCampus").onclick = () => openSchoolDialog();
  byId("localSchools").onclick = e => {
    const id = e.target.closest("[data-resume]")?.dataset.resume;
    if (id) void enterSchool(id);
  };
  byId("leaveBuilding").onclick = () => exitBuilding();
  byId("rideButton").onclick = changeTransport;
  byId("locateButton").onclick = () => {
    state.freeView = false;
    if (state.editorEnabled) fitImageToView(); else followPlayer();
    queueDraw();
  };
  for (const [button,factor] of [["zoomInButton",1.24], ["zoomOutButton",1/1.24]]) {
    byId(button).onclick = () => {
      if (!state.mapImage) return;
      zoomAt(factor, state.canvasSize.width/2, state.canvasSize.height/2);
    };
  }
  bindDrawer();
  bindViewer();
  bindJourney();
  bindDialogue();
  bindFriends();
  bindCharacter();
  bindCampusLife();
  bindWorkshop();
  bindFieldNotes();
  bindFloorView();
  bindTravel();
  document.addEventListener("close",()=>{if(!state.homeOpen)queueDraw();},true);
  watchCampusCanvas();
  window.addEventListener("blur", stopWalking);
  els.gamePanel.addEventListener("focusin", e => { if (isTextEditingTarget(e.target)) stopWalking(); });
  els.gamePanel.addEventListener("keydown", event => {
    if (event.key!=="Enter" || event.isComposing || event.keyCode===229) return;
    const add = {newRoomName:"addRoom",newPersonName:"addPerson",newItemName:"addItem"}[event.target.dataset.gameField];
    if (!add) return;
    event.preventDefault();
    els.gamePanel.querySelector('[data-game-action="'+add+'"]')?.click();
  });
  for (const panel of [els.gamePanel,els.editorPanel]) {
    panel.addEventListener("toggle",event => {
      if (!event.target.matches(".more-options[open]")) return;
      const details = event.target;
      const region = panel.getBoundingClientRect();
      const box = details.getBoundingClientRect();
      if (box.bottom>region.bottom-10) panel.scrollTop+=Math.min(box.top-region.top,box.bottom-region.bottom+10);
    },true);
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) stopWalking(); else queueDraw(); });
  new ResizeObserver(() => resizeScene()).observe(els.mapCanvas);
}

function watchCampusCanvas() {
  let pending = false;
  const restore = () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      if (els.mapCanvas.getContext("2d")?.isContextLost?.()) return;
      rebuildInteractionPreview();
      markStructureLayerDirty();
      queueDraw();
    });
  };
  els.mapCanvas.addEventListener("contextlost", stopWalking);
  for (const canvas of [els.mapCanvas,state.structureLayerCanvas,state.interactionPreviewCanvas,state.overlayCanvas,state.strokeOverlayCanvas,state.mapAlphaSampleCanvas]) {
    canvas.addEventListener("contextrestored", restore);
  }
}
