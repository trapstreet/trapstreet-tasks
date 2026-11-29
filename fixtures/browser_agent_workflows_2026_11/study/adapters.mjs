import {publicPages} from './public-pages.mjs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import fs from 'node:fs';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
const exec=promisify(execFile);
const root=process.cwd();
const tools=path.join(root,'node_modules');
const chromeDir=path.join(root,'browsers');
const folder=fs.readdirSync(chromeDir).find(n=>/^chromium-\d+$/.test(n));
function find(dir,name){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.name===name)return f;if(e.isDirectory()){const v=find(f,name);if(v)return v}}}
const chrome=find(path.join(chromeDir,folder),'chrome.exe');
const ab=path.join(tools,'@agent-browser','cli-win32-x64-msvc','bin','agent-browser.exe');
const egoBase='C:/Program Files/Citro Labs/ego lite/Application';
const ego=path.join(egoBase,fs.readdirSync(egoBase).find(n=>/^\d+\.\d+/.test(n)),'ego-browser.exe');
const allowedPublicSites=new Set(publicPages.map(test=>test.url));
function checkedURL(s){if(new URL(s).hostname!=='127.0.0.1'&&!allowedPublicSites.has(s))throw Error('URL outside study');return s}
function refFor(snapshot,label){
 const line=snapshot.split('\n').find(l=>l.includes('"'+label+'"') && /\[ref=[\w-]+\]/.test(l));
 const ref=line?.match(/\[ref=([\w-]+)\]/)?.[1];if(!ref)throw Error('Control absent in snapshot: '+label);return ref;
}
export async function adapter(tool,id,url){
 checkedURL(url);
 const commandMs=allowedPublicSites.has(url)&&process.env.BENCH_PUBLIC_TIMEOUT_MS==='60000'?60000:20000;
 const limited={timeout:commandMs,maxBuffer:allowedPublicSites.has(url)?4_000_000:400_000,windowsHide:true};
 if(tool==='agent-browser'){
   async function call(...args){const r=await exec(ab,['--session',id,'--executable-path',chrome,...args],limited);return r.stdout.trim();}
   let snapshot='';
   return {
    open:()=>call('open',url),
    async snapshot(){snapshot=await call('snapshot');return snapshot;},
    clickRef:r=>call('click','@'+r),
    fillRef:(r,v)=>call('fill','@'+r,v),
    click:l=>call('click','@'+refFor(snapshot,l)),
    fill:(l,v)=>call('fill','@'+refFor(snapshot,l),v),
    close:()=>call('close')
   };
 }
 if(tool==='playwright-mcp'){
   const cli=path.join(tools,'@playwright','mcp','cli.js'), c=new Client({name:'browser-comparison',version:'1'});
   const tx=new StdioClientTransport({command:process.execPath,args:[cli,'--headless','--isolated','--executable-path',chrome],stderr:'ignore'});
   let snapshot='';
   async function call(name,args){const r=await c.callTool({name,arguments:args},undefined,{timeout:commandMs});const t=r.content.map(v=>v.text??'').join('\n');if(r.isError)throw Error(t.slice(0,400));return t;}
   return {async open(){await c.connect(tx);return call('browser_navigate',{url});},async snapshot(){snapshot=await call('browser_snapshot',{});return snapshot;},clickRef:r=>call('browser_click',{target:r}),fillRef:(r,v)=>call('browser_type',{target:r,text:v}),click:(l)=>call('browser_click',{element:l,target:refFor(snapshot,l)}),fill:(l,v)=>call('browser_type',{element:l,target:refFor(snapshot,l),text:v}),close:()=>c.close()};
 }
 if(tool!=='ego-lite')throw Error('Unknown tool');
 const run=async(code)=>{const {stdout,stderr}=await exec(ego,['nodejs','-e',code],limited);return (stdout+stderr).trim()};
 let spaceId;
 function pageCode(code){return 'const space=await taskSpace('+spaceId+'); const page=space.page("p1"); '+code;}
 const selector=label=>'loc=css:[aria-label='+JSON.stringify(label)+']';
 return {
  async open(){
   const result=await run('const space=await taskSpace('+JSON.stringify(id)+'); const page=space.page("p1"); await page.goto('+JSON.stringify(url)+'); console.log("TRAPSPACE="+space.spaceId);');
   spaceId=Number(result.match(/TRAPSPACE=(\d+)/)?.[1]);
   if(!Number.isSafeInteger(spaceId))throw Error('Cannot open ego task space: '+result.slice(0,400));
  },
  snapshot:()=>run(pageCode('console.log(await page.snapshot());')),
  snapshotFull:()=>run(pageCode('console.log(await page.snapshot({scope:"full_page"}));')),
  clickRef:r=>run(pageCode('await page.click('+JSON.stringify('@'+r)+');')),
  fillRef:(r,v)=>run(pageCode('await page.fill('+JSON.stringify('@'+r)+','+JSON.stringify(v)+');')),
  click:l=>run(pageCode('await page.click('+JSON.stringify(selector(l))+');')),
  fill:(l,v)=>run(pageCode('await page.fill('+JSON.stringify(selector(l))+','+JSON.stringify(v)+');')),
  close:()=>Number.isSafeInteger(spaceId)?run('const s=await taskSpace('+spaceId+'); await s.finish({keep:[]});'):Promise.resolve()
 };
}
