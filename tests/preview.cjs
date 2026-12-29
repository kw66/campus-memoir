// No default browser or real save is opened. Bind only ephemeral loopback ports.
const assert=require("node:assert/strict");
const http=require("node:http");
const fs=require("node:fs");
const path=require("node:path");
const {gameFiles,launch}=require("../tools/preview.cjs");
const root=path.resolve(__dirname,"..");
const close=server=>new Promise(resolve=>server.close(resolve));
async function main(){
  const opened=[];
  const open=url=>opened.push(url);
  const game=await launch({portNumber:0,open,idle:true});
  try{
    const portNumber=game.address().port;
    const base="http://127.0.0.1:"+portNumber+"/";
    assert.deepEqual(opened,[base+"?cover=1"]);
    const duplicate=await launch({portNumber,open});
    assert.equal(duplicate,null);
    assert.equal(opened[1],opened[0]);
    const files=new Set(gameFiles);
    assert.equal(files.size,gameFiles.length);
    const html=await (await fetch(opened[0])).text();
    assert.equal(html,fs.readFileSync(path.join(root,"index.html"),"utf8"));
    for(const [,relative] of html.matchAll(/(?:src|href)="\.\/(.*?)"/g)){
      assert.ok(files.has(relative.split("?")[0]),relative);
    }
    for(const name of files){
      const r=await fetch(base+name);
      assert.equal(r.status,200,name);
      assert.ok(fs.readFileSync(path.join(root,name)).equals(Buffer.from(await r.arrayBuffer())),name);
    }
    for(const name of ["output/","src/","tests/game.cjs","README.md","tools/preview.cjs","启动校园回忆录.cmd"]){
      assert.equal((await fetch(base+name)).status,404,name);
    }
    console.log("PASS preview, repeated launch and "+files.size+" game resources");
  }finally{await close(game);}
  const unrelated=http.createServer((req,res)=>res.writeHead(200).end("test"));
  await new Promise(resolve=>unrelated.listen(0,"127.0.0.1",resolve));
  try{
    await assert.rejects(launch({portNumber:unrelated.address().port,open}),/端口/);
    assert.equal(opened.length,2);
    console.log("PASS conflicting local port left alone");
  }finally{await close(unrelated);}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
