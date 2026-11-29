import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const mode = process.argv[2] ?? 'fidelity';
const dir = process.argv[3] ?? join(dirname(fileURLToPath(import.meta.url)),'Evidence');
const optimized = mode === 'optimized';
const url = 'http://127.0.0.1:4176/' + (optimized ? 'roji-test' : 'roji-fidelity') + '.html?evidence=1&clean=1';
await mkdir(dir,{recursive:true});
const profile = await mkdtemp(join(tmpdir(),'roji-fidelity-chrome-'));
const port = 49176;
const browser = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new','--no-first-run','--disable-extensions','--disable-background-networking','--disable-sync',
  '--no-default-browser-check','--remote-debugging-port='+port,'--user-data-dir='+profile,'about:blank'
],{windowsHide:true,stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const pending=new Map(); const errors=[]; const network=[];
let ws, seq=0;
const report={mode,url,cacheDisabled:true,viewport:[1200,800],errors,network};
function call(method,params={}) {
  const id=++seq;
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{pending.delete(id);reject(new Error('Timeout '+method));},180000);
    pending.set(id,{resolve,reject,timer}); ws.send(JSON.stringify({id,method,params}));
  });
}
async function evaluate(fn,...args) {
  const r=await call('Runtime.evaluate',{expression:'('+fn.toString()+')(...'+JSON.stringify(args)+')',userGesture:true,awaitPromise:true,returnByValue:true});
  if(r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);
  return r.result.value;
}
async function wait(fn,desc,timeout=120000) {
  const start=Date.now(); let last;
  while(Date.now()-start<timeout){try{const r=await fn();if(r)return r;}catch(e){last=e;}
    await sleep(120);}
  throw new Error('Timeout waiting for '+desc+(last?' '+last.message:''));
}
async function key(code,pressed) {
  const key=code.slice(-1);
  await call('Input.dispatchKeyEvent',{type:pressed?'keyDown':'keyUp',code,key:key.toLowerCase(),windowsVirtualKeyCode:key.charCodeAt(0),nativeVirtualKeyCode:key.charCodeAt(0)});
}
async function screenshot(name){
  const s=await call('Page.captureScreenshot',{format:'png',fromSurface:true});
  await writeFile(join(dir,name+'.png'),Buffer.from(s.data,'base64'));
}
const stations=[[5.55,-2.48],[4.70,-1.9],[3.81,-1.45],[2.3,-1.28],[1.02,-.91],[-.24,-.52],[-1.51,-.18],[-2.27,.13],[-2.78,.29],[-3.62,.78],[-4.75,1.35],[-5.30,1.57]];
function centerAt(z) {
  const i=stations.findIndex(([sz])=>z>=sz);
  if(i===0)return stations[0][1];
  if(i<0)return stations.at(-1)[1];
  const [za,xa]=stations[i-1],[zb,xb]=stations[i];
  return xa+(xb-xa)*(z-za)/(zb-za);
}
try{
  const target=await wait(async()=>{const r=await fetch('http://127.0.0.1:'+port+'/json/list');return (await r.json()).find(t=>t.type==='page');},'Chrome',20000);
  ws=new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej;});
  ws.onmessage=({data})=>{
    const m=JSON.parse(data); const op=pending.get(m.id);
    if(op){pending.delete(m.id);clearTimeout(op.timer);if(m.error)op.reject(new Error(m.error.message));else op.resolve(m.result);return;}
    if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description??m.params.exceptionDetails.text);
    if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.value??a.description).join(' ').slice(0,600));
    if(m.method==='Network.responseReceived'){
      const {url,status,fromDiskCache,fromServiceWorker,headers}=m.params.response;
      if(url.endsWith('.glb')||status>=400)network.push({url,status,fromDiskCache,fromServiceWorker,headers});
    }
  };
  for(const d of ['Page','Runtime','Network'])await call(d+'.enable');
  report.browser=await call('Browser.getVersion');
  await call('Emulation.setFocusEmulationEnabled',{enabled:true});
  await call('Emulation.setDeviceMetricsOverride',{width:1200,height:800,deviceScaleFactor:1,mobile:false});
  await call('Network.setCacheDisabled',{cacheDisabled:true});
  await call('Page.addScriptToEvaluateOnNewDocument',{source:`performance.setResourceTimingBufferSize(4096);function checkGardenFrame(){
    const f=window.__rojiFidelity?.frame??window.__rojiEvidence?.frame;
    if(f&&f.calls>0&&document.querySelector('[data-roji-ready="true"]')){
      const gl=document.querySelector('canvas').getContext('webgl2');gl.finish();
      window.rojiReadyTime=performance.now();
    }else requestAnimationFrame(checkGardenFrame);
  } requestAnimationFrame(checkGardenFrame);`});
  await call('Page.navigate',{url});
  await wait(()=>evaluate(()=>window.rojiReadyTime),'first GPU-complete garden frame',220000);
  report.environment=await evaluate(()=>{const res=performance.getEntriesByType('resource').find(r=>r.name.includes('.glb'));
    return {readyMs:window.rojiReadyTime,assetFetchMs:res?.duration,transferBytes:res?.transferSize,assetBodyBytes:res?.decodedBodySize,
      renderer:(window.__rojiFidelity??window.__rojiEvidence).renderer,canvas:[document.querySelector('canvas').width,document.querySelector('canvas').height]};});
  const frame=()=>evaluate(()=>{const f=window.__rojiFidelity?.frame??window.__rojiEvidence.frame;
    return {position:f.position??f.camera,direction:f.direction,triangles:f.triangles??f.tris,calls:f.calls};});
  await wait(async()=>Math.abs((await frame()).position[2]-5.55000019)<.001,'reference eye');
  await sleep(1200);
  report.start=await frame();
  await screenshot(mode+'-matched');
  console.log(mode,'loaded',report.environment,report.start);
  const point={x:600,y:450};
  await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point});
  await sleep(250);
  const locked=await evaluate(()=>!!document.pointerLockElement);
  if(locked)await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...point});
  // Collect presented animation intervals for the same real keyboard walk in both scenes.
  await evaluate(()=>{window.rojiTimes=[];window.rojiWalking=true;if(window.__rojiFidelity)window.__rojiFidelity.samples=[];
    function tick(t){if(!window.rojiWalking)return;window.rojiTimes.push(t);requestAnimationFrame(tick);}requestAnimationFrame(tick);});
  await key('KeyW',true);
  let at=report.start.position,side=null;
  const start=Date.now();
  while(at[2]>-4.90&&Date.now()-start<105000){
    await sleep(100);at=(await frame()).position;const offset=at[0]-centerAt(at[2]-.15);
    const next=offset<-.22?'KeyD':offset>.19?'KeyA':null;
    if(next!==side){if(side)await key(side,false);if(next)await key(next,true);side=next;}
  }
  if(side)await key(side,false);await key('KeyW',false);
  const times=await evaluate(()=>{window.rojiWalking=false;return window.rojiTimes;});
  const dt=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
  report.end=await frame();report.walk={pointerLock:locked,frames:dt.length,seconds:(times.at(-1)-times[0])/1000,
    meanFps:1000*dt.length/(times.at(-1)-times[0]),p95FrameMs:dt[Math.floor(.95*(dt.length-1))],reachedBend:at[2]<=-4.90};
  if(!optimized) {
    await key('KeyW',true);await sleep(1400);await key('KeyW',false);
    report.pathEnd=await frame();
    report.route=await evaluate(()=>{const p=window.__rojiFidelity,log=p.samples;p.samples=undefined;
      return log.map(({position,floor})=>({eye:position,floor}));});
    await screenshot('fidelity-bend');
  }
  console.log('Walk',report.walk);
  if(errors.length||!report.walk.reachedBend||network.some(x=>x.status>=400))process.exitCode=1;
}catch(e){report.failure=e.message;console.error(e);process.exitCode=1;}
finally{
  await writeFile(join(dir,mode+'-metrics.json'),JSON.stringify(report,null,2));
  if(ws?.readyState===1) { try { await call('Browser.close'); } catch { /* Target already closed. */ } }
  ws?.close();
  if(browser.exitCode===null)browser.kill();
}
