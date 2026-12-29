// Run with node tools/preview.cjs. Keep the same origin for the browser's local saves.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const host = "127.0.0.1";
const port = 41763;
const root = path.resolve(__dirname, "..");
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".md": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml", ".webp": "image/webp"
};
// No directory listing, debug outputs, tests, local backups or player files.
const gameFiles = `
  assets/study.webp assets/venue-objects.webp assets/neighbors.webp assets/keepsakes.webp assets/field-notes.webp assets/camera.webp assets/campus-crew.webp assets/campus-daily.webp assets/campus-garden.webp
  assets/campus-rooms.webp assets/campuses.webp assets/cast.webp assets/favicon.svg
  assets/grad-chosen-reversed.webp assets/grad-chosen.webp assets/grad-genius-reversed.webp
  assets/grad-genius.webp assets/grad-normal-reversed.webp assets/grad-normal.webp
  assets/grad-research-captain.webp assets/grad-rewinder.webp assets/grad-rich-reversed.webp
  assets/grad-rich.webp assets/grad-social-reversed.webp assets/grad-social.webp
  assets/grad-teacher-child-reversed.webp assets/grad-teacher-child.webp assets/grad-walk.webp
  assets/postcard.webp assets/postcards.webp assets/stalls.webp assets/stroll.svg assets/transport.webp
  assets/walk.webp docs/game-cover.webp docs/maps.md index.html src/app.js src/atlas.js src/campus.css
  src/campus.js src/campuses.js src/cast.js src/fieldnotes.js src/fieldnotes.css src/dialogue.js src/fieldbook.css src/friends.js
  src/geography.js src/journey.js src/library.js src/life.css src/life.js src/memories.js src/places.js
  src/pocket.js src/rooms.js src/landmarks.js src/venues.js src/recess.js src/routes.js src/scenery.js src/storage.js src/styles.css
`.trim().split(/\s+/);

function createPreview() {
  const files = new Map();
  for (const name of gameFiles) {
    const file = path.join(root, name);
    if (!fs.statSync(file).isFile()) throw Error("Missing game file " + name);
    files.set("/" + name, file);
  }
  const server = http.createServer((req, res) => {
    const key = req.url.split("?")[0];
    const file = files.get(key === "/" ? "/index.html" : key);
    function missing() { res.writeHead(404).end(); }
    if (!file || req.headers.host !== host + ":" + server.address()?.port ||
        !["GET", "HEAD"].includes(req.method)) return missing();
    fs.readFile(file, (error, bytes) => {
      if (error) return missing();
      res.writeHead(200, {
        "Content-Type": types[path.extname(file)], "Content-Length": bytes.length,
        "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
        "Cross-Origin-Resource-Policy": "same-origin", "Referrer-Policy": "no-referrer"
      });
      res.end(req.method === "HEAD" ? undefined : bytes);
    });
  });
  return server;
}

// Double-clicking the optional Windows launcher must open the same browser
// origin, including when the developer preview is already listening.
function alreadyOpen(portNumber) {
  const entry=fs.readFileSync(path.join(root,"index.html"));
  return new Promise(resolve=>{
    const req=http.get({host,port:portNumber,path:"/index.html",agent:false},res=>{
      if(res.statusCode!==200 || Number(res.headers["content-length"])!==entry.length){
        res.destroy();resolve(false);return;
      }
      const chunks=[];
      res.on("data",chunk=>chunks.push(chunk));
      res.on("error",()=>resolve(false));
      res.on("end",()=>resolve(entry.equals(Buffer.concat(chunks))));
    });
    req.setTimeout(2200,()=>req.destroy());
    req.on("error",()=>resolve(false));
  });
}

function openGame(url){
  if(process.platform!=="win32")return;
  // Only the explicit --open path invokes the Windows browser association.
  const {execFile}=require("node:child_process");
  execFile("powershell.exe",["-NoProfile","-NonInteractive","-Command","Start-Process -FilePath '"+url+"'"],
    {windowsHide:true},error=>{
      if(error)console.error("请在默认浏览器中打开 "+url);
    });
}

async function launch({portNumber=port,open=null,idle=false}={}) {
  if(!Number.isInteger(portNumber)||portNumber<0||portNumber>65535)throw Error("预览端口无效");
  const preview=createPreview();
  const link=p=>"http://"+host+":"+p+"/?cover=1";
  try{
    await new Promise((resolve,reject)=>{
      preview.once("error",reject);
      preview.listen(portNumber,host,resolve);
    });
  }catch(err){
    if(err.code!=="EADDRINUSE")throw err;
    if(!await alreadyOpen(portNumber))throw Error("本机端口被另一程序或其他版本占用。请先关闭旧预览，再重新启动。");
    if(open)open(link(portNumber));
    console.log("本机预览已启动，可打开 "+link(portNumber));
    return null;
  }
  if(idle){
    const close=setTimeout(()=>preview.close(),4*60*60*1000);
    close.unref();
    preview.on("request",()=>close.refresh());
    preview.on("close",()=>clearTimeout(close));
  }
  const url=link(preview.address().port);
  console.log("《校园回忆录》 "+url+"\n游玩时请保留此窗口。退出时先在游戏中确认已存本机，再按 Ctrl+C 关闭预览。");
  if(open)open(url);
  return preview;
}
if (require.main === module) {
  launch({idle:process.argv.includes("--idle"),open:process.argv.includes("--open")?openGame:null})
    .catch(error=>{console.error(error.message);process.exitCode=1;});
}
module.exports = {createPreview, gameFiles, launch};
