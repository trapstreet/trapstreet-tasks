import {SignatureV4} from '@smithy/signature-v4';
import {Sha256} from '@aws-crypto/sha256-js';
import {defaultProvider} from '@aws-sdk/credential-provider-node';
const region='eu-north-1',host='bedrock-mantle.'+region+'.api.aws';
const signer=new SignatureV4({credentials:defaultProvider(),region,service:'bedrock-mantle',sha256:Sha256});
export async function mantle(system,user){
 const path='/v1/chat/completions',body=JSON.stringify({model:'qwen.qwen3-32b',messages:[{role:'system',content:system},{role:'user',content:user}],temperature:0,max_completion_tokens:1024});
 const req=await signer.sign({method:'POST',hostname:host,protocol:'https:',path,headers:{host,'content-type':'application/json'},body});
 const r=await fetch('https://'+host+path,{method:'POST',headers:req.headers,body,signal:AbortSignal.timeout(60000)});
 if(!r.ok){const d=await r.json().catch(()=>null);throw Error('Bedrock Mantle '+r.status+' '+String(d?.error?.message??d?.message??'').slice(0,270))}
 const d=await r.json(),u=d.usage;
 return {text:d.choices?.[0]?.message?.content??'',usage:{input:u.prompt_tokens,output:u.completion_tokens,cached:u.prompt_tokens_details?.cached_tokens??0,total:u.total_tokens,raw:u},resolved:d.model};
}
if(process.argv[2]==='check'){for(let i=0;i<2;i++){try{const r=await mantle('Use JSON.','Return {"ok":true}.');console.log(i,r.resolved,r.usage,JSON.stringify(r.text).slice(0,50))}catch(e){console.log(e.name,e.message);process.exitCode=2;break}}}
