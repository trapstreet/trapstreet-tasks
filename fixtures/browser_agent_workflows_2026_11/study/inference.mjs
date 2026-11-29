const secondary=process.env.BENCH_MODEL==='phi';
export const model=secondary?'Phi-4-mini-instruct-Q4_K_M':'Qwen3-4B-Instruct-2507-Q4_K_M';
export async function infer(system,user){
 const reply=await fetch('http://127.0.0.1:'+(secondary?8890:8891)+'/v1/chat/completions',{method:'POST',
  headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(60000),
  body:JSON.stringify({model,temperature:0,seed:42,max_tokens:140,response_format:{type:'json_object'},
   messages:[{role:'system',content:system},{role:'user',content:user}]})});
 if(!reply.ok)throw Error('Inference service HTTP '+reply.status);
 const response=await reply.json(),text=response.choices[0].message.content;
 return {text,inputTokens:response.usage.prompt_tokens,outputTokens:response.usage.completion_tokens};
}
