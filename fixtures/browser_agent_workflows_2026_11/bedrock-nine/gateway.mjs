import http from 'node:http';
import fs from 'node:fs';
import {SignatureV4} from '@smithy/signature-v4';
import {Sha256} from '@aws-crypto/sha256-js';
import {defaultProvider} from '@aws-sdk/credential-provider-node';
const host='bedrock-mantle.eu-north-1.api.aws',path='/v1/chat/completions';
const ids=new Set(Object.values(JSON.parse(fs.readFileSync(new URL('./models.json',import.meta.url),'utf8'))).map(([id])=>id));
const signer=new SignatureV4({credentials:defaultProvider(),region:'eu-north-1',service:'bedrock-mantle',sha256:Sha256});
const server=http.createServer(async(req,res)=>{
  try {
    if(req.url!=='/chat/completions'||req.method!=='POST'){res.writeHead(404).end();return}
    let body='';for await(const chunk of req){body+=chunk;if(body.length>180000){res.writeHead(413).end();return}}
    const data=JSON.parse(body);
    if(!ids.has(data.model)||data.max_completion_tokens!==1024||data.temperature!==0||!Array.isArray(data.messages)){res.writeHead(400).end('Unexpected benchmark request');return}
    const signed=await signer.sign({method:'POST',protocol:'https:',hostname:host,path,headers:{host,'content-type':'application/json'},body});
    const result=await fetch('https://'+host+path,{method:'POST',redirect:'error',headers:signed.headers,body,signal:AbortSignal.timeout(70000)});
    const raw=await result.text();res.writeHead(result.status,{'Content-Type':'application/json'}).end(raw);
  }catch(e){res.writeHead(502,{'Content-Type':'application/json'}).end(JSON.stringify({error:String(e.message).slice(0,200)}))}
});
server.listen(17993,'127.0.0.1',()=>console.log('Stockholm gateway ready'));
