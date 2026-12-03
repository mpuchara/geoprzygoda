/* Actual Android WebView CDP test (emulator, not physical Samsung).
 * Browser-level Playwright CDP cannot attach to WebView; use its page target.
 */
'use strict';
const fs=require('node:fs');
const http=require('node:http');
const {execFileSync}=require('node:child_process');
const WebSocket=require('./flag-browser/node_modules/ws');
function getJson(path){
  return new Promise((resolve,reject)=>http.get('http://127.0.0.1:9222'+path,response=>{
    const parts=[];
    response.on('data',part=>parts.push(part));
    response.on('end',()=>{try{resolve(JSON.parse(Buffer.concat(parts).toString('utf8')))}
      catch(error){reject(error)}});
    response.on('error',reject);
  }).on('error',reject).setTimeout(2500,function(){this.destroy(Error('WebView endpoint timed out'));}));
}
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function connect(){
  let tabs=[];
  for(let i=0;i<25;i++){
    try { tabs=await getJson('/json'); }
    catch(error) {
      if(i===24) throw error;
      await sleep(400);
      continue;
    }
    const target=tabs.find(t=>t.webSocketDebuggerUrl &&
      t.url.includes('appassets.androidplatform.net'));
    if(target){
      const ws=new WebSocket(target.webSocketDebuggerUrl,{handshakeTimeout:5000});
      await new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject)});
      let serial=0;
      const pending=new Map();
      ws.on('message',raw=>{
        const msg=JSON.parse(raw.toString());
        if(!msg.id || !pending.has(msg.id))return;
        const {resolve,reject,timer}=pending.get(msg.id);pending.delete(msg.id);
        clearTimeout(timer);
        msg.error?reject(Error(msg.error.message)):resolve(msg.result);
      });
      const call=(method,params={},timeout=12000)=>new Promise((resolve,reject)=>{
        const id=++serial;
        const timer=setTimeout(()=>{
          pending.delete(id);
          const expression=params.expression?.slice(0,90);
          reject(Error('Android WebView did not respond to '+method+(expression?' ('+expression+')':'')));
        },timeout);
        pending.set(id,{resolve,reject,timer});
        ws.send(JSON.stringify({id,method,params}));
      });
      const evaluate=async (expression,timeout)=>{
        const result=await call('Runtime.evaluate',
          {expression,returnByValue:true,awaitPromise:true},timeout);
        if(result.exceptionDetails)throw Error(result.exceptionDetails.text);
        return result.result?.value;
      };
      // Enable Runtime before evaluation on the native WebView page target,
      // as in the emulator-tested session sequence.
      try { await call('Runtime.enable'); }
      catch(error) { ws.terminate(); throw error; }
      console.log('Android WebView DevTools Runtime enabled');
      return {ws,evaluate,url:target.url};
    }
    await sleep(400);
  }
  throw Error('No WebView page target: '+JSON.stringify(tabs));
}
// The function is serialized and executed within Android WebView via CDP.
async function inspectFlags(){
  const map=document.getElementById('world-map');
  const image=document.getElementById('geo8-overview-flags');
  const border=document.getElementById('geo8-overview-borders');
  const response=await fetch('flag-overview.json');
  const manifest=await response.json();
  return {
    platform:navigator.userAgent,
    mapHasFlags:map.classList.contains('flag-fill'),
    rasterSrc:image?.getAttribute('href'),
    rasterVisible:!!image && image.style.display!=='none' &&
      getComputedStyle(image).display!=='none',
    borderVisible:!!border && border.style.display!=='none',
    actualCountryCount:document.querySelectorAll('#countries .country-link').length,
    flagCount:manifest.countries,
    flagScale:manifest.scale,
    polygonCount:manifest.pieces,
    assetStatus:response.status
  };
}
function saveScreen(name){
  const png=execFileSync('adb',['exec-out','screencap','-p'],{timeout:12000,maxBuffer:16*1024*1024});
  fs.writeFileSync('webview-evidence/'+name+'.png',png);
}
async function checkWebView(evaluate,url){
  let ready=false;
  for(let i=0;i<100;i++){
    ready=await evaluate('!!document.getElementById("world-map")');
    if(ready)break;
    await sleep(250);
  }
  if(!ready)throw Error('Map not loaded in Android WebView at '+url);
  console.log('Android WebView map entry point found');
  await evaluate('document.querySelector("#welcome:not(.hidden):not(.leaving) #skip-name")?.click()');
  // Cold-start flag initialization on the software-rendered CI emulator can
  // temporarily prevent Runtime.evaluate from responding. Measure this phase
  // separately so stalls during subsequent map interaction still fail promptly.
  const flagInitStart=Date.now();
  const flagInitDeadline=flagInitStart+180000;
  let complete=false;
  while(Date.now()<flagInitDeadline){
    const remaining=flagInitDeadline-Date.now();
    complete=await evaluate('!!window.GeoPrzygodaFlagStatus?.().complete && document.getElementById("welcome").classList.contains("hidden")',remaining);
    if(complete)break;
    await sleep(250);
  }
  if(!complete)throw Error('Flag init not completed in WebView');
  const evidence=await evaluate('('+inspectFlags.toString()+')()');
  evidence.flagInitialisationMs=Date.now()-flagInitStart;
  fs.writeFileSync('webview-evidence/report.json',JSON.stringify(evidence,null,2));
  console.log('Android WebView flag overview',JSON.stringify(evidence));
  saveScreen('webview');
  // Verify the historical 1.0.26 SVG fallback and direct PNG clipping at a
  // real close-up, not only the pre-rasterized global overview.
  await evaluate('setView({x:548,y:343,w:25,h:25},false)');
  let zoomCheck=null;
  for (let attempt=0;attempt<45;attempt++) {
    await sleep(350);
    zoomCheck=await evaluate(String.raw`(()=>{
      const primary=document.getElementById('land-NLD');
      const group=primary?.parentElement;
      const pieces=group?[...group.querySelectorAll('path.land')]:[];
      const photo=[...group.querySelectorAll('image.geo8-photo')]
        .find(x=>x.getAttribute('href')==='flag-textures/nl.png');
      const id=/url\(#([^)]+)\)/.exec(photo?.getAttribute('clip-path')||'')?.[1];
      const germany=document.getElementById('land-DEU')?.parentElement
        ?.querySelector('image.geo8-photo[href="flag-textures/de.png"]');
      return {
        zoom:document.getElementById('world-map').viewBox.baseVal.width,
        baseRasterHidden:document.getElementById('geo8-overview-flags').style.display==='none',
        pieces:pieces.length,
        photoVisible:!!photo && getComputedStyle(photo).display!=='none',
        germanFlagVisible:!!germany && getComputedStyle(germany).display!=='none',
        clipExact:!!id && document.getElementById(id)?.querySelector('path')
          ?.getAttribute('d')===photo?.previousElementSibling?.getAttribute('d'),
        noDualPaint:pieces.every(p=>!p.style.fill.includes('geo10-legacy-flag-NLD'))
      };
    })()`);
    if(zoomCheck.photoVisible && zoomCheck.germanFlagVisible && zoomCheck.pieces>1)
      break;
  }
  saveScreen('nld-zoom');
  fs.writeFileSync('webview-evidence/zoom-report.json',
    JSON.stringify(zoomCheck,null,2));
  console.log('Plan 10 Netherlands close-up',JSON.stringify(zoomCheck));
  if(!evidence.mapHasFlags||!evidence.rasterVisible||!evidence.borderVisible||
     evidence.rasterSrc!=='flag-overview.png'||evidence.flagCount<230||
     evidence.flagScale<2||evidence.actualCountryCount<190||
     evidence.assetStatus!==200)throw Error('Real WebView flag smoke test failed');
  if(!zoomCheck || zoomCheck.zoom>30 || !zoomCheck.baseRasterHidden ||
     zoomCheck.pieces<2 || !zoomCheck.photoVisible || !zoomCheck.germanFlagVisible ||
     !zoomCheck.clipExact || !zoomCheck.noDualPaint)
    throw Error('Plan 10: Android WebView detailed islands or legacy flag failed');
}
async function main(){
  fs.mkdirSync('webview-evidence',{recursive:true});
  const {ws,evaluate,url}=await connect();
  try { await checkWebView(evaluate,url); }
  finally { ws.terminate(); }
}
main().catch(error=>{console.error(error.stack||error);process.exitCode=1;});
