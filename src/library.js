// Reading a directory never opts it into writes. The first backup in each
// session is manual. Later autosaves compare against that observed revision.
function pauseLibrary() {
  clearLibrarySyncQueue();
  state.album.autoReady = false;
  state.album.revisions = new Map();
  state.album.dirtySchools = new Set();
  state.album.syncMessage = "";
  state.album.syncStatus = "idle";
  state.album.browserEntries = [];
  state.album.browserOpen = false;
}

async function checkLibraryConnection() {
  pauseLibrary();
  if (!state.album.enabled) return;
  try {
    const index = await readLibraryIndex();
    const n = index?.schools?.length || 0;
    state.album.message = n
      ? "发现 " + n + " 个校区。请选择恢复或保存，尚未改动资料库。"
      : "已连接。首次保存后，本次游玩将自动同步。";
  } catch (error) {
    state.album.message = error.name === "NotFoundError" ? "已连接，请首次保存。" : describeLibraryError(error);
  }
  renderAlbumStatus();
}

function verifyIndex(index) {
  if (index && (index.kind !== "campus-memoir-library" || index.version !== 1 ||
      !Array.isArray(index.schools) || new Set(index.schools.map(e => e.id)).size !== index.schools.length ||
      index.schools.some(e => !e.id || typeof e.id !== "string" || !e.directory))) {
    throw new Error("资料库索引损坏或版本不支持，请先保留原文件");
  }
}

function verifyManifest(m, id) {
  if (m?.kind !== "campus-memoir-school-library" || m.version !== 1 || !id || m.school?.id !== id ||
      !m.editData || !Array.isArray(m.editData.structureRegions) || !Array.isArray(m.gameData?.photoSpots) ||
      !m.gameData?.buildings || typeof m.gameData.buildings !== "object" || !Array.isArray(m.extraImages)) {
    throw new Error("校区清单不完整或版本不支持，已停止");
  }
}

async function originalFile(root, original) {
  const parts = original.relativePath.split("/");
  if (parts[0] !== LIBRARY_DIR_NAME || parts[1] !== LIBRARY_SCHOOLS_DIR ||
      parts[3] !== "photos" || parts[4] !== "originals" ||
      parts.some(p => !p || p === "." || p === ".." || p.includes("\\"))) throw new Error("原图路径不合法");
  let dir = root;
  for (const name of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(name);
  const file = await (await dir.getFileHandle(parts.at(-1))).getFile();
  if (!file.size || (original.size && file.size !== original.size)) throw new Error("原图大小不符");
  return file;
}

async function originalIssues(game, root) {
  let missing = 0;
  const seen = new Set();
  for (const p of allPhotos(game)) {
    if (!p.original || seen.has(p.original.relativePath)) continue;
    seen.add(p.original.relativePath);
    try { await originalFile(root, p.original); }
    catch { missing++; }
  }
  return missing;
}

function revisionOf(manifest) {
  return manifest ? [manifest.exportedAt, manifest.school.mapFile, countPhotos(manifest.gameData)].join("|") : "";
}

async function backupPlan(appDir, schools, index, auto) {
  const parent = await getOrCreateDirectory(appDir, LIBRARY_SCHOOLS_DIR);
  const plan = [];
  for (const school of schools) {
    const entry = index?.schools.find(e => e.id === school.id);
    const dir = await getOrCreateDirectory(parent, entry?.directory || getLibrarySchoolDirName(school));
    const old = await readJsonFileFromDirectory(dir, LIBRARY_MANIFEST_FILE);
    if (old || entry) verifyManifest(old, school.id);
    const before = revisionOf(old);
    if (auto && (state.album.revisions.get(school.id) || "") !== before) {
      throw new Error("资料库版本已变化，已暂停同步。请核对后手动保存或恢复");
    }
    const game = await getGameData(school.id);
    const missing = await originalIssues(game, state.album.handle);
    if (missing) throw new Error(school.name + " 有 " + missing + " 张原图不在此资料库，请连接原文件夹。未覆盖备份");
    const map = await getMapImage(school.id);
    if (!map?.size && school.mapImageStored) throw new Error("本机缺少地图，请先恢复或重新导入");
    const line = old && (school.name + "  ·  资料库 " + countPhotos(old.gameData) + " 张 → 本机 " +
      countPhotos(game) + " 张\n上次保存 " + new Date(old.exportedAt).toLocaleString());
    plan.push({ dir, school, before, line, map, entry });
  }
  return plan;
}

async function syncLibraryFromBrowser(options = {}) {
  const a = state.album;
  const auto = options.reason === "auto";
  if (a.syncRunning || a.suspendSync || (auto && !a.autoReady)) return;
  if (auto && localSave.importing) {
    scheduleLibrarySync({resume:true});
    return;
  }
  clearLibrarySyncQueue();
  if (!a.handle || !a.supported || !state.schools.length) {
    setLibrarySyncState("error", "请先连接资料库并选择学校"); return;
  }
  a.syncRunning = true;
  let authorized = false;
  try {
    if (!await flushProgress()) throw new Error("本机进度尚未保存，请先重试");
    a.permission = await (auto ? queryAlbumPermission(a.handle) : ensureAlbumPermission(a.handle));
    a.enabled = a.permission === "granted";
    a.status = a.enabled ? "connected" : "needs-permission";
    if (!a.enabled) throw new Error("请重新授权资料库");
    setLibrarySyncState("syncing", "正在核对资料库…");
    const appDir = await getLibraryRootDirectory(a.handle);
    const index = await readJsonFileFromDirectory(appDir, LIBRARY_INDEX_FILE);
    verifyIndex(index);
    if (auto && a.indexVersion !== (index?.updatedAt || "")) throw new Error("资料库索引已变化，请重新核对");
    const schools = normalizeSchools(state.schools);
    const changed = auto ? schools.filter(s=>a.dirtySchools?.has(s.id)) : schools;
    a.dirtySchools = new Set();
    const plan = await backupPlan(appDir, changed, index, auto);
    const overwrites = plan.filter(p => p.before);
    if (!auto && overwrites.length && !window.confirm("将用本机进度覆盖以下资料库版本，其他校区保留。\n\n" +
        overwrites.map(p => p.line).join("\n\n") + "\n\n确认保存到资料库？")) {
      setLibrarySyncState("idle", "已取消，自动同步暂停。"); return;
    }
    const next = makeLibraryIndex(schools);
    next.schools.push(...(index?.schools || []).filter(entry => !schools.some(s => s.id === entry.id)));
    const revisions = new Map(a.revisions);
    for (const { dir, school, before, map, entry } of plan) {
      const m = await buildSchoolLibraryManifest(school,map);
      const current = await readJsonFileFromDirectory(dir, LIBRARY_MANIFEST_FILE);
      if (before !== revisionOf(current)) throw new Error("备份期间资料库发生变化，请重新核对");
      if (map) {
        // A changed map gets a different file, so the old manifest remains usable.
        const hash = school.mapMeta?.sha256 || await hashBlob(map);
        const fileName = ensureFileNameExtension("map-" + (hash || createId("v")), map.type, "map-image");
        m.school.mapFile = fileName;
        let present = false;
        try { present = (await (await dir.getFileHandle(fileName)).getFile()).size === map.size; }
        catch (error) { if (error.name !== "NotFoundError") throw error; }
        if (!present) await writeBlobFileToDirectory(dir, fileName, map);
      }
      if (current && !auto) await writeJsonFileToDirectory(dir, "school.previous.json", current);
      await writeJsonFileToDirectory(dir, LIBRARY_MANIFEST_FILE, m);
      revisions.set(school.id, revisionOf(m));
      const row = next.schools.find(e => e.id === school.id);
      if (entry) { row.directory = entry.directory; row.manifest = entry.manifest; }
      row.updatedAt = m.exportedAt;
    }
    const last = await readJsonFileFromDirectory(appDir, LIBRARY_INDEX_FILE);
    if (last?.updatedAt !== index?.updatedAt) throw new Error("索引已变化，未覆盖索引，请重新核对");
    await writeJsonFileToDirectory(appDir, LIBRARY_INDEX_FILE, next);
    for (const item of state.schools) {
      const row = next.schools.find(e => e.id === item.id);
      if (row) item.libraryUpdatedAt = row.updatedAt;
    }
    saveSchoolMetadata();
    a.revisions = revisions;
    a.indexVersion = next.updatedAt;
    authorized = true;
    a.message = "本次游玩会自动同步。";
    setLibrarySyncState("synced", "已保存 " + plan.length + " 个校区。");
  } catch (error) {
    a.message = "自动同步已暂停。";
    setLibrarySyncState("error", describeLibraryError(error));
  } finally {
    a.autoReady = authorized;
    a.syncRunning = false;
    renderAlbumStatus();
    if (authorized && a.pendingSync) scheduleLibrarySync({resume:true});
  }
}

async function prepareRestore(appDir, entry) {
  const bundle = await readSchoolManifestFromLibrary(appDir, entry);
  const m = bundle?.manifest;
  verifyManifest(m, entry.id);
  const map = bundle.mapBlob;
  const school = normalizeSchools([{ ...m.school, libraryUpdatedAt: m.exportedAt }])[0];
  if (!school || (school.mapImageStored && !map?.size)) throw new Error(entry.name + " 缺少地图文件");
  if (map) {
    const dimensions = await readImageNaturalSize(map);
    if (!dimensions.width || !dimensions.height) throw new Error("地图文件无法解码，已取消恢复");
    if (school.mapMeta?.sha256 && globalThis.crypto?.subtle && await hashBlob(map)!==school.mapMeta.sha256) {
      throw new Error(school.name+" 的底图与备份记录不一致");
    }
    const expected = school.mapMeta;
    if (expected?.width && expected?.height && (expected.width !== dimensions.width || expected.height !== dimensions.height)) {
      throw new Error(school.name + " 的底图尺寸与清单不符");
    }
    school.mapImageStored = true;
  }
  const game = normalizeGameData(m.gameData);
  if (allPhotos(game).length < allPhotos(m.gameData).length) throw new Error(school.name + " 的照片记录损坏");
  const missing = await originalIssues(game, state.album.handle);
  if (missing) throw new Error(school.name + " 有 " + missing + " 张原图缺失或大小不符，仅有预览。未覆盖本机进度");
  const exists = state.schools.some(s => s.id === entry.id);
  const local = exists ? await getGameData(entry.id) : null;
  const count = countPhotos(local);
  const line = school.name + (exists ? "（覆盖） 本机 " + count + " 张 → " : "（新增） ") +
    countPhotos(game) + " 张 · " + new Date(m.exportedAt).toLocaleString();
  return {
    id: entry.id, school, map, line, exists, expected:localVersions.get(local)||"absent", packed: packLocalGame(entry.id, game),
    edit: normalizeEditData(m.editData), people: m.peopleData, extra: m.extraImages
  };
}

async function restoreSchoolsFromLibrary(options = {}) {
  const a = state.album;
  if (!a.handle) return chooseAlbumFolder();
  if (a.syncRunning || state.editorEnabled || localSave.importing) {
    setLibrarySyncState("error", "请先退出编辑或等保存完成"); return 0;
  }
  pauseLibrary();
  a.syncRunning = true;
  a.suspendSync = true;
  try {
    if (!await flushProgress()) throw new Error("请先保存本机修改");
    if (await ensureAlbumPermission(a.handle) !== "granted") throw new Error("请重连资料库");
    a.enabled = true;
    a.status = "connected";
    a.message = "自动同步已暂停。";
    setLibrarySyncState("syncing", "正在核对地图与原图…");
    const appDir = await getLibraryRootDirectory(a.handle, { create: false });
    const index = await readJsonFileFromDirectory(appDir, LIBRARY_INDEX_FILE);
    verifyIndex(index);
    if (!index?.schools.length) throw new Error("资料库里没有可恢复的校区");
    const rows = [];
    for (const e of index.schools) {
      if (!options.onlyMissing || !state.schools.some(s => s.id === e.id)) rows.push(await prepareRestore(appDir, e));
    }
    if (!rows.length) { setLibrarySyncState("idle", "没有新校区。"); return 0; }
    if ((options.confirm || rows.some(r => r.exists)) &&
        !window.confirm("将从资料库恢复，覆盖前会保留本机恢复点。\n\n" + rows.map(r => r.line).join("\n") + "\n\n确认恢复？")) {
      setLibrarySyncState("idle", "已取消恢复。"); return 0;
    }
    for (const r of rows) if (r.exists) r.previous = await captureCheckpoint(r.id, "资料库恢复", checkpointStores);
    const next = [...state.schools];
    for (const row of rows) {
      const i = next.findIndex(s => s.id === row.id);
      if (i === -1) next.push(row.school);
      else next[i] = row.school;
    }
    await writeTransaction([...checkpointStores, BACKUP_STORE, APP_SETTINGS_STORE, MEDIA_STORE], tx => {
      for (const r of rows) {
        // Check the local version shown on the confirmation screen as well.
        guardProgress(tx, r.id, r.expected);
        if (r.previous) writeCheckpoint(tx, r.previous);
        if (r.map) tx.objectStore(MAP_IMAGE_STORE).put(r.map, r.id);
        else tx.objectStore(MAP_IMAGE_STORE).delete(r.id);
        tx.objectStore(EDIT_DATA_STORE).put(r.edit, r.id);
        r.packed.write(tx);
        tx.objectStore(PEOPLE_DATA_STORE).put(r.people || null, r.id);
        tx.objectStore(EXTRA_IMAGES_STORE).put(r.extra, r.id);
      }
      journalSchoolChanges(tx, rows.map(row=>row.school));
    });
    state.schools = next;
    await finishSchoolJournal();
    for (const r of rows) {
      forgetMapUrls(r.id);
      void pruneMedia(r.id).catch(console.warn);
    }
    state.selectedSchoolId = getSelectedSchool()?.id || rows[0].id;
    saveCurrentSchoolId(state.selectedSchoolId);
    await refreshCheckpoints();
    await renderAll({ fit: true });
    renderSchoolDialogPanels();
    setLibrarySyncState("synced", "已核对并恢复 " + rows.length + " 个校区。");
    return rows.length;
  } catch (error) {
    setLibrarySyncState("error", "恢复未完成。" + describeLibraryError(error));
    return 0;
  } finally {
    a.syncRunning = false;
    a.suspendSync = false;
    clearLibrarySyncQueue();
    renderAlbumStatus();
  }
}
