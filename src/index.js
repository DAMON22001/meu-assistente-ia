
const HTML = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Meu Assistente IA</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#111318;color:#eee;font:15px Arial,sans-serif}
header{height:65px;border-bottom:1px solid #30323a;display:flex;
align-items:center;justify-content:space-between;padding:0 22px}
h2{font-size:18px;margin:0}
main{max-width:850px;margin:auto;padding:20px;height:calc(100vh - 145px);
overflow-y:auto}
.message{padding:15px 18px;border-radius:13px;margin:14px 0;
white-space:pre-wrap;line-height:1.6;overflow-wrap:anywhere}
.user{background:#292d38;margin-left:12%}
.assistant{background:#1c2028;margin-right:12%}
footer{position:fixed;bottom:0;width:100%;background:#111318;
border-top:1px solid #30323a;padding:14px}
.controls{max-width:850px;margin:auto;display:flex;gap:9px}
textarea{flex:1;resize:none;min-height:48px;max-height:140px;
background:#20232c;color:white;border:1px solid #414653;
border-radius:12px;padding:14px;font:inherit}
button,select,input{background:#303642;color:white;border:1px solid #515969;
border-radius:9px;padding:12px;cursor:pointer}
button:disabled{opacity:.5}
select{max-width:230px}
#login{position:fixed;inset:0;background:#111318;display:flex;
align-items:center;justify-content:center;padding:20px}
.panel{width:100%;max-width:380px;background:#20232c;
padding:25px;border-radius:16px}
.panel input{width:100%;margin:15px 0}
.panel button{width:100%;background:#3979df}
#status{font-size:12px;color:#aab2c0;padding:8px 0}
@media(max-width:600px){main{padding:12px;height:calc(100vh - 155px)}
.controls{flex-wrap:wrap}.controls select{max-width:100%;width:100%}
.user{margin-left:5%}.assistant{margin-right:5%}}
</style>
</head>
<body>
<div id="login">
 <div class="panel">
  <h2>Meu Assistente IA</h2>
  <p>Entre com sua senha de acesso.</p>
  <input id="password" type="password" placeholder="Senha de acesso">
  <button id="loginBtn" onclick="login()">Entrar</button>
  <p id="loginError"></p>
 </div>
</div>
<header>
 <h2>✦ Meu Assistente IA</h2>
 <button onclick="newChat()">Nova conversa</button>
</header>
<main id="chat">
 <div class="message assistant">Olá! Sou seu assistente pessoal. Como posso ajudar hoje?</div>
</main>
<div id="status">Preparando modelos...</div>
<footer>
 <div class="controls">
  <select id="model"><option value="openrouter/free">Automático — gratuito</option></select>
  <textarea id="message" placeholder="Digite sua mensagem..."></textarea>
  <button id="send" onclick="sendMessage()">Enviar</button>
 </div>
</footer>
<script>
const chat=document.getElementById('chat');
const input=document.getElementById('message');
const model=document.getElementById('model');
const status=document.getElementById('status');
let history=[];
let busy=false;

function addMessage(role,text){
 const el=document.createElement('div');
 el.className='message '+role;
 el.textContent=text;
 chat.appendChild(el);
 chat.scrollTop=chat.scrollHeight;
}
function saveHistory(){
 try{localStorage.setItem('assistente-history',JSON.stringify(history))}
 catch(e){}
}
function loadHistory(){
 try{
  const saved=JSON.parse(localStorage.getItem('assistente-history')||'[]');
  if(Array.isArray(saved)){
   history=saved.slice(-40);
   history.forEach(m=>addMessage(m.role==='user'?'user':'assistant',m.content));
  }
 }catch(e){}
}
async function api(path,body){
 const key=sessionStorage.getItem('app-password');
 const response=await fetch(path,{
  method:'POST',
  headers:{'Content-Type':'application/json','X-App-Password':key||''},
  body:JSON.stringify(body||{})
 });
 const data=await response.json();
 if(!response.ok)throw new Error(data.error||'Erro na solicitação.');
 return data;
}
async function login(){
 const password=document.getElementById('password').value;
 const error=document.getElementById('loginError');
 try{
  await api('/api/login',{password});
  sessionStorage.setItem('app-password',password);
  document.getElementById('login').style.display='none';
  loadHistory();
  loadModels();
 }catch(e){error.textContent=e.message}
}
async function loadModels(){
 try{
  const data=await api('/api/models',{});
  for(const m of data.models||[]){
   const option=document.createElement('option');
   option.value=m.id;
   option.textContent=m.name||m.id;
   model.appendChild(option);
  }
  status.textContent='Conectado • '+(data.models||[]).length+' modelos gratuitos encontrados';
 }catch(e){status.textContent=e.message}
}
async function sendMessage(){
 const text=input.value.trim();
 if(!text||busy)return;
 busy=true;
 document.getElementById('send').disabled=true;
 input.value='';
 addMessage('user',text);
 history.push({role:'user',content:text});
 const loading=document.createElement('div');
 loading.className='message assistant';
 loading.textContent='Pensando...';
 chat.appendChild(loading);
 try{
  const data=await api('/api/chat',{
   model:model.value,
   messages:history.slice(-20)
  });
  const answer=data.answer||'Não recebi uma resposta.';
  loading.textContent=answer;
  history.push({role:'assistant',content:answer});
  saveHistory();
 }catch(e){loading.textContent='Erro: '+e.message}
 chat.scrollTop=chat.scrollHeight;
 busy=false;
 document.getElementById('send').disabled=false;
}
function newChat(){
 history=[];
 localStorage.removeItem('assistente-history');
 chat.innerHTML='';
 addMessage('assistant','Nova conversa iniciada! Como posso ajudar?');
}
input.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendMessage()}
});
if(sessionStorage.getItem('app-password')){
 document.getElementById('login').style.display='none';
 loadHistory();
 loadModels();
}
</script>
</body>
</html>`;

export default {
 async fetch(request, env) {
  const url = new URL(request.url);
  const headers = {
   "Content-Type": "application/json; charset=utf-8",
   "Cache-Control": "no-store"
  };

  if (request.method === "GET" && url.pathname === "/") {
   return new Response(HTML, {
    headers: {"Content-Type":"text/html; charset=utf-8"}
   });
  }

  if (request.method !== "POST") {
   return new Response("Not found", {status:404});
  }

  let body;
  try {
   body = await request.json();
  } catch {
   return Response.json({error:"Requisição inválida."},{status:400});
  }

  if (url.pathname === "/api/login") {
   if (!env.APP_PASSWORD) {
    return Response.json({error:"Senha ainda não configurada no Cloudflare."},{status:503});
   }
   if (typeof body.password !== "string" ||
       body.password !== env.APP_PASSWORD) {
    return Response.json({error:"Senha incorreta."},{status:401});
   }
   return Response.json({ok:true});
  }

  if (!env.APP_PASSWORD ||
      request.headers.get("X-App-Password") !== env.APP_PASSWORD) {
   return Response.json({error:"Acesso não autorizado."},{status:401});
  }

  if (!env.OPENROUTER_API_KEY) {
   return Response.json({error:"Chave do OpenRouter não configurada."},{status:503});
  }

  if (url.pathname === "/api/models") {
   const r = await fetch("https://openrouter.ai/api/v1/models", {
    headers: {Authorization:"Bearer "+env.OPENROUTER_API_KEY}
   });
   if (!r.ok) return Response.json({error:"Não foi possível buscar os modelos."},{status:502});
   const data = await r.json();
   const models = (data.data || [])
    .filter(m => m.id.endsWith(":free") ||
      (Number(m.pricing?.prompt) === 0 &&
       Number(m.pricing?.completion) === 0))
    .map(m => ({id:m.id,name:m.name}))
    .slice(0,100);
   return Response.json({models});
  }

  if (url.pathname === "/api/chat") {
   if (!Array.isArray(body.messages) || body.messages.length === 0 ||
       body.messages.length > 20) {
    return Response.json({error:"Histórico de mensagens inválido."},{status:400});
   }

   const messages = body.messages.map(m => ({
    role: m.role === "assistant" ? "assistant" : "user",
    content: String(m.content || "").slice(0,12000)
   }));

   const requested = String(body.model || "openrouter/free");
   const model = requested === "openrouter/free" ||
     requested.endsWith(":free") ? requested : "openrouter/free";

   const r = await fetch("https://openrouter.ai/api/v1/chat/completions",{
    method:"POST",
    headers:{
     Authorization:"Bearer "+env.OPENROUTER_API_KEY,
     "Content-Type":"application/json",
     "HTTP-Referer":url.origin,
     "X-OpenRouter-Title":"Meu Assistente IA"
    },
    body:JSON.stringify({
     model,
     messages,
     max_tokens:1200
    })
   });

   const data = await r.json();
   if (!r.ok) {
    return Response.json({
     error:data.error?.message || "O modelo não conseguiu responder."
    },{status:502});
   }

   return Response.json({
    answer:data.choices?.[0]?.message?.content || "Resposta vazia."
   });
  }

  return Response.json({error:"Rota não encontrada."},{status:404});
 }
};
