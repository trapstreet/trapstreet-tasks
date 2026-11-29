export async function decide(model,system,user){
  const base=new URL(process.env.OPENAI_BASE_URL);
  if(base.protocol!=='http:'||base.hostname!=='127.0.0.1')throw Error('A loopback usage meter is required');
  const body={model,messages:[{role:'system',content:system},{role:'user',content:user}],temperature:0,max_completion_tokens:1024};
  const response=await fetch(new URL('/chat/completions',base),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(75000)});
  if(!response.ok){const error=await response.text();throw Error('Bedrock '+response.status+' '+error.slice(0,350))}
  const result=await response.json(),u=result.usage;
  if(result.model!==model||!Number.isInteger(u?.prompt_tokens)||!Number.isInteger(u?.completion_tokens)||u.total_tokens!==u.prompt_tokens+u.completion_tokens)throw Error('Unmatched Bedrock usage');
  return {text:result.choices?.[0]?.message?.content??'',resolved:result.model,usage:{input:u.prompt_tokens,output:u.completion_tokens,cached:u.prompt_tokens_details?.cached_tokens??0,total:u.total_tokens,raw:u}};
}
