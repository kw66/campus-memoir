// Isolated browser, generated map and in-memory photos only.
const assert=require("node:assert/strict");

module.exports=(browser,setup)=>{
  async function check(test,mobile=false){
    const h=await setup(browser,mobile);
    try{await test(h);}
    finally{await h.context.close();}
  }

  async function crossings({boot,ev}) {
    await boot('[data-start="gaoxin"]');
    const result=await ev(()=>{
      const w=campusFootprints(USTC_WORLD),g=campusWays(),p=state.gameData.player;
      const order=w.districts.slice().sort((a,b)=>a.dx-b.dx);
      const errors=[],trips=[],lengths=[];
      state.manualStepping=true;
      function trip(start,end){
        Object.assign(p,{x:start.x,y:start.y});
        updateNearbyGameContext();
        if(!setMoveTargetFromClick(end,null,true)||distance(p,start)>.01)errors.push("unexpected shuttle");
        const areas=[];
        let i=0;
        while(state.moveTarget&&i++<1700){
          const before={x:p.x,y:p.y};
          const key=currentDistrict().key;
          if(areas.at(-1)!==key)areas.push(key);
          updateGameMovement(1/30);
          if(!g.clear(before,p)||distance(p,before)>15)errors.push(["invalid step",i]);
        }
        if(state.moveTarget||distance(p,end)>MOVE_TARGET_STOP_DISTANCE)errors.push("failed to arrive");
        trips.push(areas.join(" "));
      }
      for(const [i,path] of w.links.entries()){
        let total=0;
        for(let j=1;j<path.length;j++){
          const a=path[j-1],b=path[j],d=distance(a,b);
          total+=d;
          for(let t=0;t<d;t+=2){
            const x=a.x+t*(b.x-a.x)/d,y=a.y+t*(b.y-a.y)/d;
            if(behindCampusRoof({x,y},w.blocks))errors.push(["roof",i,j,t]);
            for(const r of [-8,0,8]){
              const q={x:x+r*(a.y-b.y)/d,y:y+r*(b.x-a.x)/d};
              if(!g.cost[g.at(q)])errors.push(["narrow",i,j,t,r]);
            }
          }
        }
        lengths.push(total);
      }
      for(const mode of ["foot","bike","scooter"]){
        p.riding=mode!=="foot";p.transport=mode==="bike"?"bike":"scooter";
        for(const path of w.links){trip(path[0],path.at(-1));trip(path.at(-1),path[0]);}
      }
      const west=g.xy(g.near(order[0].stop)),east=g.xy(g.near(order.at(-1).stop));
      trip(west,east);trip(east,west);
      return {errors:errors.slice(0,5),trips,lengths,component:order.map(z=>g.region[g.near(z.stop)])};
    });
    assert.deepEqual(result.errors,[]);
    assert.equal(new Set(result.component).size,1);
    assert.ok(result.component[0]>0);
    assert.ok(result.lengths[0]>Math.max(...result.lengths.slice(1)));
    const pairs=["gaoxin west","west gaoxin","west central","central west","central east","east central"];
    assert.deepEqual(result.trips,[...pairs,...pairs,...pairs,"gaoxin west central east","east central west gaoxin"]);
  }

  async function keyboard({page,boot,ev}){
    await boot('[data-start="gaoxin"]');
    await ev(()=>{
      stopWalking();state.manualStepping=true;
      const z=campusFootprints(USTC_WORLD).districts.find(z=>z.d.key==="gaoxin");
      // Before the fix this spot alternated +4 and -4 every frame under S.
      Object.assign(state.gameData.player,{x:z.dx+986.5,y:z.dy+209.5});
    });
    await page.keyboard.down("s");
    const atWall=await ev(()=>{
      const p=state.gameData.player,a=[];
      for(let i=0;i<30;i++){
        updateGameMovement(1/60);
        a.push([p.x,p.y,walking.x,walking.y,walking.travel]);
      }
      return [state.movementKeys.has("KeyS"),new Set(a.slice(2).map(q=>q.join())).size,a[0][0]===p.x,a[0][3]];
    });
    await page.keyboard.up("s");
    assert.deepEqual(atWall,[true,1,true,1]);
    const stats=await ev(()=>{
      const g=campusWays(),p=state.gameData.player,group=g.region[g.at(p)];
      let tested=0,slides=0,errors=0;
      for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
        const step=x+g.w*y;
        if(x)state.movementKeys.add(x<0?"ArrowLeft":"ArrowRight");
        if(y)state.movementKeys.add(y<0?"ArrowUp":"ArrowDown");
        let chosen=0;
        for(let i=0;i<g.cost.length&&chosen<8;i+=59){
          if(g.region[i]!==group||g.cost[i+step]||!g.cost[i-step]||!g.cost[i-2*step])continue;
          chosen++;
          for(const mode of ["foot","bike","scooter"])for(const dt of [1/60,1/30,1/20]){
            Object.assign(p,g.xy(i),{riding:mode!=="foot",transport:mode==="bike"?"bike":"scooter"});
            tested++;
            for(let f=0;f<12;f++){
              const before={x:p.x,y:p.y};
              if(!updateGameMovement(dt))break;
              if(!g.clear(before,p)||(x?(p.x-before.x)*x<0:p.x!==before.x)||
                (y?(p.y-before.y)*y<0:p.y!==before.y)||
                Math.sign(walking.x)!==x||Math.sign(walking.y)!==y)errors++;
              if(x&&y&&(p.x===before.x||p.y===before.y))slides++;
            }
          }
        }
        state.movementKeys.clear();
      }
      return {tested,slides,errors};
    });
    assert.equal(stats.tested,576);
    assert.equal(stats.errors,0);
    assert.ok(stats.slides>0);
  }

  async function gates({boot,ev,page,click,act,snap}){
    await boot('[data-start="gaoxin"]');
    await click("#rideButton");await click('[data-ride="scooter"]');
    await ev(()=>{state.manualStepping=true;setGameNotice("");});
    await click("#journeyButton");await click('[data-page="routes"]');
    await page.fill("#routeFilter","校门");
    assert.equal(await page.locator("[data-walk]").count(),6);
    await page.fill("#routeFilter","西区西门");
    await click('[data-walk="site-west-west-gate"]');
    assert.deepEqual(await ev(()=>[currentDistrict().key,guidedPath?.title]),["gaoxin","西区西门"]);
    // A moving camera should sample the map, not enlarge its small overview.
    assert.ok(await ev(()=>{
      const draws=[];
      drawBaseMapLayer({drawImage:image=>draws.push(image)},true);
      return draws.length===1 && draws[0]===state.mapImage;
    }));
    const finish=()=>ev(()=>{
      for(let t=0;state.moveTarget&&t<800;t++)updateGameMovement(1/60);
      return [currentDistrict().key,riding(),readJourney().visited.length,countPhotos(state.gameData)];
    });
    assert.deepEqual(await finish(),["west",true,0,0]);
    await snap("west-gate");
    assert.match(await page.innerText('[data-game-action="crossCampus"]'),/高新东门/);
    await act("crossCampus");
    await ev(()=>{for(let i=0;i<23;i++)updateGameMovement(1/60);});
    await snap("campus-avenue");
    assert.deepEqual(await finish(),["gaoxin",true,0,0]);
    await click("#schoolButton");
    await snap("connected-map");
    await click('[data-stop="east"]');
    assert.equal(await ev(()=>currentDistrict().key),"east");
  }

  async function upgrade({ev,reload,probe}){
    const before=await ev(async()=>{
      const w=makeUnitedCampus(USTC_WORLD,INSET_OFFSETS);
      const game=createEmptyGameData(),edit=createEmptyEditData();
      edit.structureRegions=w.regions;
      const canvas=document.createElement("canvas");
      canvas.width=w.width;canvas.height=w.height;
      const name=USTC_WORLD.id+".png";
      const school={id:"inset",name:"旧版测试地图",officialId:USTC_WORLD.id,mapImageStored:true,
        mapImageName:name,mapMeta:{width:w.width,height:w.height},artEdition:2};
      const image=await canvasToBlob(canvas,"image/png");
      canvas.width=32;canvas.height=16;
      const data=canvas.toDataURL().split(",")[1];
      for(const z of w.districts){
        game.photoSpots.push(normalizePhotoSpot({...z.stop,id:z.d.key,photos:[
          {id:"sample-"+z.d.key,name:"sample.png",resource:{type:"image/png",data}}
        ]}));
        game.life.items.push({...z.stop,id:"bench-"+z.d.key,kind:"bench"});
      }
      for(const [a,b] of w.links)game.photoSpots.push(normalizePhotoSpot({x:(a.x+b.x)/2,y:(a.y+b.y)/2}));
      Object.assign(game.player,w.spawn,{look:7});
      game.life.walked=["1,5","4,7","2,4","6,2","11,1"];
      await insertSchool(school,image,edit,game,null,[]);
      if(!await protectProgress(school.id,"修改前测试"))throw Error("checkpoint");
      const current=await getGameData(school.id);
      current.life.materials=81;
      await putGameData(school.id,current);
      const raw=await getStoreValue(GAME_DATA_STORE,school.id);
      const original=await getEditData(school.id);
      const changed=structuredClone(original);
      changed.structureRegions[0].areas[0].points[0].x+=3;
      const refused=[
        await upgradeCampusInset({...school,editedBase:true},original,current),
        await upgradeCampusInset(school,changed,current)
      ];
      // Fail after attempting to write the map. All stores must roll back.
      const put=IDBObjectStore.prototype.put;
      let interrupted=false;
      IDBObjectStore.prototype.put=function(value,...args){
        if(this.name===GAME_DATA_STORE)throw new DOMException("simulated quota","QuotaExceededError");
        return put.call(this,value,...args);
      };
      try{await upgradeCampusInset(school,original,current);}
      catch(error){interrupted=error.name==="QuotaExceededError";}
      finally{IDBObjectStore.prototype.put=put;}
      const untouched=(await getMapImage(school.id)).size===image.size &&
        (await getStoreValue(GAME_DATA_STORE,school.id))._localVersion===raw._localVersion &&
        matchesCampusLayout(w,await getEditData(school.id));
      const stale={...school};
      if(!await upgradeCampusInset(school,original,current))throw Error("upgrade");
      const version=(await getStoreValue(GAME_DATA_STORE,school.id))._localVersion;
      const adopted=await upgradeCampusInset(stale,original,current) &&
        stale.mapMeta.width===campusFootprints(USTC_WORLD).width &&
        (await getStoreValue(GAME_DATA_STORE,school.id))._localVersion===version;
      await enterSchool(school.id);
      return {refused,interrupted,untouched,adopted,keys:allPhotos(raw).map(p=>p.resource.assetKey)};
    });
    assert.deepEqual(before.refused,[false,false]);
    assert.ok(before.interrupted&&before.untouched&&before.adopted);
    const inspect=()=>ev(async()=>{
      const id=state.selectedSchoolId,g=campusWays(),game=state.gameData;
      const raw=await getStoreValue(GAME_DATA_STORE,id),backup=await getStoreValue(BACKUP_STORE,id);
      return {
        current:game.life.materials,previous:backup.content[GAME_DATA_STORE].life.materials,
        savedMap:!!backup.content[MAP_IMAGE_STORE]?.size,
        keys:allPhotos(raw).map(p=>p.resource.assetKey),version:raw._localVersion,
        walked:game.life.walked,valid:getExplorationProgress().totalCells,
        places:[...game.photoSpots.slice(0,4),...game.life.items].map(p=>currentDistrict(p).key),
        pins:game.photoSpots.length,walkable:game.photoSpots.every(p=>g.region[g.at(p)]===g.region[g.at(game.player)]),
        look:game.player.look
      };
    });
    const result=await inspect();
    assert.deepEqual(result.keys,before.keys);
    assert.ok(result.savedMap&&result.walkable);
    assert.deepEqual([result.current,result.previous,result.pins,result.look,result.valid],[81,5,6,7,55]);
    assert.deepEqual(result.walked,["1,2","4,4","8,4","12,2","17,1"]);
    assert.deepEqual(result.places,["gaoxin","east","west","central","gaoxin","east","west","central"]);
    await reload();
    assert.deepEqual(await inspect(),result);
    probe.allow=true;
    await ev(()=>restoreCheckpoint(state.selectedSchoolId));
    const restored=await inspect();
    assert.deepEqual([restored.current,restored.previous,restored.walkable],[5,81,true]);
    assert.deepEqual(restored.keys,before.keys);
  }

  return [
    ["inset save rebase, interrupted write, original media and existing undo",()=>check(upgrade)],
    ["continuous gate roads, all vehicles and complete east-west routes",()=>check(crossings)],
    ["held directions cannot bounce, reverse or tunnel through walls",()=>check(keyboard)],
    ["phone gate search, direct return and optional shuttle",()=>check(gates,true)]
  ];
};
