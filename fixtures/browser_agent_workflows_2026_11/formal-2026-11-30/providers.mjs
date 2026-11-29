import {AwsClient} from 'google-auth-library';
import {defaultProvider} from '@aws-sdk/credential-provider-node';
import {mantle} from './mantle.mjs';
const credentials=defaultProvider();
const g=new AwsClient({audience:process.env.VERTEX_WIF_AUDIENCE,subject_token_type:'urn:ietf:params:aws:token-type:aws4_request',scopes:['https://www.googleapis.com/auth/cloud-platform'],aws_security_credentials_supplier:{getAwsRegion:async()=> 'eu-central-1',getAwsSecurityCredentials:async()=>{const v=await credentials();return {accessKeyId:v.accessKeyId,secretAccessKey:v.secretAccessKey,token:v.sessionToken}}}});

export const models={vertex:'gemini-3.5-flash-lite',bedrock:'qwen.qwen3-32b'};
export async function decide(provider,system,user){
 if(provider==='vertex'){
  const {token}=await g.getAccessToken();
  const res=await fetch('https://aiplatform.googleapis.com/v1/projects/'+encodeURIComponent(process.env.VERTEX_PROJECT)+'/locations/global/publishers/google/models/'+models.vertex+':generateContent',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},signal:AbortSignal.timeout(60000),body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents:[{role:'user',parts:[{text:user}]}],generationConfig:{temperature:0,maxOutputTokens:1024,responseMimeType:'application/json'}})});
  if(!res.ok){const err=await res.json().catch(()=>null);throw Error('Vertex '+res.status+' '+(err?.error?.status||''))}
  const data=await res.json(),u=data.usageMetadata; if(!Number.isFinite(u?.promptTokenCount)||!Number.isFinite(u?.totalTokenCount))throw Error('Vertex usage absent');
  return {text:(data.candidates?.[0]?.content?.parts??[]).filter(p=>!p.thought).map(p=>p.text??'').join(''),usage:{input:u.promptTokenCount,output:(u.candidatesTokenCount??0)+(u.thoughtsTokenCount??0),cached:u.cachedContentTokenCount??0,total:u.totalTokenCount,raw:u},resolved:data.modelVersion??models.vertex};
 }
 return mantle(system,user);
}
if(process.argv[2]==='preflight'){
 for(const p of Object.keys(models)){try{const r=await decide(p,'Reply with a JSON object.','Return {"ok":true}.');console.log('PROVIDER',p,JSON.stringify({text:r.text,usage:r.usage,model:r.resolved}))}catch(e){console.log('PROVIDER_ERROR',p,e.name,e.message);process.exitCode=2}}
}

