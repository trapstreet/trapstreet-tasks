import {model,infer} from './inference.mjs';
import fs from 'node:fs';
import {performance} from 'node:perf_hooks';
import {createHash} from 'node:crypto';
import {families,startSite} from './fixture.mjs';
import {adapter} from './adapters.mjs';
const mode=process.argv[2]??'study',  region='eu-central-1';

const tools=(process.argv[3]??'ego-lite,agent-browser,playwright-mcp').split(',');
const count=Number(process.argv[4]??3), site=await startSite();
const file=mode+'.ndjson', done=new Set(fs.existsSync(file)?fs.readFileSync(file,'utf8').trim().split('\n').filter(Boolean).map(l=>JSON.parse(l).key):[]);
const system='Use the visible browser snapshot to perform the requested work. Reply with exactly one JSON object: {"op":"click","label":"exact button name"}, {"op":"fill","label":"exact field name","value":"text"}, {"op":"wait"}, or {"op":"finish","answer":"answer or done"}. Use visible labels. Never report success until the page confirms. When asked to return a value, finish with the value only.';
async function decide(prompt,snapshot,history){
 const {text,inputTokens,outputTokens}=await infer(system,JSON.stringify({task:prompt,previous:history,snapshot:snapshot.slice(0,10500)}));
 const match=text.match(/\{[\s\S]*\}/);let action;try{action=JSON.parse(match?.[0]??'')}catch{action={op:'invalid'}}
 return {action,usage:{inputTokens,outputTokens}};
}
async function trial(tool,family,seed){
 const key=[tool,family,seed].join('/');if(done.has(key))return;
 const id='ts'+createHash('sha256').update(mode+key).digest('hex').slice(0,10);
 const task=site.open(family,seed,id), t0=performance.now(), traces=[];let browser,answer='',err,openMs=0,inputTokens=0,outputTokens=0,modelMs=0,finished=false;
 try {
  browser=await adapter(tool,id,task.url);await browser.open();openMs=performance.now()-t0;
  for(let i=0;i<10;i++){
   if(performance.now()-t0>180000)throw Error('Trial time limit');
   const snap=await browser.snapshot(), mt=performance.now();
   const {action:a,usage}=await decide(task.prompt,snap,traces.map(t=>({action:t.action,error:t.error})));modelMs+=performance.now()-mt;inputTokens+=usage.inputTokens;outputTokens+=usage.outputTokens;
   const trace={action:a,snapshot:snap.slice(0,10500)};traces.push(trace);
   if(a.op==='finish'){answer=String(a.answer??'');finished=true;break}
   try{if(a.op==='click'&&typeof a.label==='string')await browser.click(a.label);
    else if(a.op==='fill'&&typeof a.label==='string'&&typeof a.value==='string')await browser.fill(a.label,a.value);
    else if(a.op==='wait')await new Promise(r=>setTimeout(r,500));
    else throw Error('Invalid action');}
   catch(e){trace.error=String(e.message).slice(0,280);}
  }
 }catch(e){err=e.name+': '+String(e.message).slice(0,450);}
 const totalMs=performance.now()-t0, passed=task.judge(answer);
 let closeError;try{await browser?.close()}catch(e){closeError=e.message.slice(0,180)}
 const row={key,tool,family,seed,mode,model,region,start:new Date(Date.now()-totalMs).toISOString(),openMs,totalMs,modelMs,inputTokens,outputTokens,passed,finished,answer,wrongSubmissions:task.wrong(),err,closeError,traces};
 fs.appendFileSync(file,JSON.stringify(row)+'\n');console.log(key,passed,Math.round(totalMs),err??'');
}
try{
 const chosen=mode==='smoke'?['extract','catalog']:families;
 for(let rep=0;rep<count;rep++)for(let i=0;i<chosen.length;i++){
   const f=chosen[i],seed=(mode==='smoke'?731:4231)+rep*97+i*11;
   for(let j=0;j<tools.length;j++)await trial(tools[(i+rep+j)%tools.length],f,seed);
 }
}finally{site.close();}

// Every trial is synchronously checkpointed before the native client transports are retired.
process.exit(0);
