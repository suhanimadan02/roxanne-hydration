const GROQ='https://api.groq.com/openai/v1/chat/completions';
function reply(res,status,data){res.statusCode=status;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(data))}
export default async function handler(req,res){
 if(req.method!=='POST')return reply(res,405,{error:'Method not allowed'});
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_PUBLISHABLE_KEY,groq=process.env.GROQ_API_KEY;
 if(!url||!key||!groq)return reply(res,503,{error:'Roxanne AI is not configured yet.'});
 const token=String(req.headers.authorization||'').replace(/^Bearer\s+/i,'');if(!token)return reply(res,401,{error:'Please sign in first.'});
 try{
  const auth=await fetch(url.replace(/\/$/,'')+'/auth/v1/user',{headers:{apikey:key,Authorization:'Bearer '+token}});
  if(!auth.ok)return reply(res,401,{error:'Your session expired. Sign in again.'});
  const kind=req.body?.kind;if(kind!=='pun'&&kind!=='compliment')return reply(res,400,{error:'Unknown message type.'});
  const name=String(req.body?.displayName||'Harshul').replace(/[<>\r\n]/g,'').slice(0,40)||'Harshul';
  const prompt=kind==='pun'?'Write a cute, original, lightly teasing hydration pun. Return JSON with title (max 12 words) and byline (max 16 words). No markdown.':'You are Roxanne, a sweet hydration companion. Give a warm, funny, affectionate compliment to '+name+' for logging a glass of water. Max 12 words. No guilt or medical claims. Return JSON with message only.';
  const response=await fetch(GROQ,{method:'POST',headers:{Authorization:'Bearer '+groq,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.GROQ_MODEL||'openai/gpt-oss-20b',messages:[{role:'system',content:prompt},{role:'user',content:kind==='pun'?'Create a fresh hydration pun. Avoid “water you waiting for”.':name+' just drank a glass of water. Give a tiny compliment.'}],temperature:.9,max_completion_tokens:100,response_format:{type:'json_object'}})});
  const data=await response.json().catch(()=>({}));if(!response.ok)return reply(res,502,{error:'Roxanne could not think of a line just now.'});
  const parsed=JSON.parse(data.choices?.[0]?.message?.content||'{}');
  if(kind==='pun'){const title=String(parsed.title||'').replace(/[<>\r\n]/g,'').slice(0,100),byline=String(parsed.byline||'').replace(/[<>\r\n]/g,'').slice(0,140);if(!title||!byline)return reply(res,502,{error:'Try again in a moment.'});return reply(res,200,{title,byline})}
  const message=String(parsed.message||'').replace(/[<>\r\n]/g,'').slice(0,100);if(!message)return reply(res,502,{error:'Try again in a moment.'});return reply(res,200,{message});
 }catch(e){console.error(e?.message||e);return reply(res,500,{error:'Roxanne had a tiny wobble. Try again.'})}
}