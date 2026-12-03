// IDE HUB AI backend — API keys remain on the server.
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT || 3000);
const ROOT = path.join(__dirname, "public");
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-6.2-astra";
const ANTHROPIC_MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";

const SYSTEM = `Kamu adalah IDE HUB AI, asisten kreatif berbahasa Indonesia.
Bantu pengguna mengembangkan ide map, game, desain, dan proyek lainnya.
Untuk permintaan Roblox, buat kode Luau yang realistis dan lengkap. Jelaskan lokasi
pemasangan script, nama objek yang diperlukan, dan langkah uji. Jangan mengaku
sudah menjalankan atau menguji script. Gunakan blok kode fenced berlabel lua.
Jika detail penting kurang, tanyakan satu pertanyaan singkat atau nyatakan asumsi aman.`;

const categories = {map:"Ide Map Roblox",game:"Ide Game Roblox",design:"Ide Desain",other:"Ide Lainnya"};
function reply(res,status,data){
 res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"});
 res.end(JSON.stringify(data));
}
function body(req){return new Promise((resolve,reject)=>{let raw="";req.on("data",c=>{raw+=c;if(raw.length>100000){reject(new Error("Pesan terlalu besar"));req.destroy();}});req.on("end",()=>{try{resolve(JSON.parse(raw||"{}"));}catch{reject(new Error("JSON tidak valid"));}});req.on("error",reject);});}
function historyOf(h){return Array.isArray(h)?h.slice(-12).filter(x=>x&&["user","assistant"].includes(x.role)&&typeof x.content==="string").map(x=>({role:x.role,content:x.content.slice(0,12000)})):[];}

async function askOpenAI(category,message,history){
 if(!OPENAI_API_KEY)throw new Error("OPENAI_API_KEY belum dipasang di server.");
 const r=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{"Authorization":`Bearer ${OPENAI_API_KEY}`,"Content-Type":"application/json"},body:JSON.stringify({
  model:OPENAI_MODEL,instructions:SYSTEM,
  input:[...history,{role:"user",content:`[Kategori: ${categories[category]}]\\n${message}`}],
  max_output_tokens:5000
 })});
 const d=await r.json();if(!r.ok)throw new Error(d.error?.message||`OpenAI error ${r.status}`);
 return d.output_text||(d.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==="output_text").map(x=>x.text).join("\\n")||"ChatGPT tidak mengembalikan teks.";
}
async function askClaude(category,message,history){
 if(!ANTHROPIC_API_KEY)throw new Error("ANTHROPIC_API_KEY belum dipasang di server.");
 const r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"x-api-key":ANTHROPIC_API_KEY,"anthropic-version":"2023-06-01","content-type":"application/json"},body:JSON.stringify({
  model:ANTHROPIC_MODEL,max_tokens:5000,system:SYSTEM,
  messages:[...history,{role:"user",content:`[Kategori: ${categories[category]}]\\n${message}`}]
 })});
 const d=await r.json();if(!r.ok)throw new Error(d.error?.message||`Claude error ${r.status}`);
 return (d.content||[]).filter(x=>x.type==="text").map(x=>x.text).join("\\n")||"Claude tidak mengembalikan teks.";
}

http.createServer(async(req,res)=>{
 const url=new URL(req.url,`http://${req.headers.host||"localhost"}`);
 if(url.pathname==="/api/health")return reply(res,200,{ok:true,openaiConfigured:!!OPENAI_API_KEY,claudeConfigured:!!ANTHROPIC_API_KEY});
 if(url.pathname==="/api/chat"&&req.method==="POST"){
  try{
   const b=await body(req),category=categories[b.category]?b.category:"other";
   const message=typeof b.message==="string"?b.message.trim().slice(0,12000):"";
   if(!message)return reply(res,400,{error:"Tulis ide terlebih dahulu."});
   const history=historyOf(b.history),provider=["openai","anthropic","both"].includes(b.provider)?b.provider:"both";
   if(provider==="openai")return reply(res,200,{provider,text:await askOpenAI(category,message,history)});
   if(provider==="anthropic")return reply(res,200,{provider,text:await askClaude(category,message,history)});
   const results=await Promise.allSettled([askOpenAI(category,message,history),askClaude(category,message,history)]);
   const output=[
    {label:results[0].status==="fulfilled"?"ChatGPT":"ChatGPT tidak tersedia",text:results[0].status==="fulfilled"?results[0].value:results[0].reason.message},
    {label:results[1].status==="fulfilled"?"Claude":"Claude tidak tersedia",text:results[1].status==="fulfilled"?results[1].value:results[1].reason.message}
   ];
   if(!results.some(x=>x.status==="fulfilled"))return reply(res,503,{error:output.map(x=>x.label+": "+x.text).join(" | ")});
   return reply(res,200,{provider,results:output});
  }catch(e){return reply(res,500,{error:e.message||"Kesalahan server"});}
 }
 const pathname=decodeURIComponent(url.pathname);
 const target=path.resolve(ROOT,"."+ (pathname==="/"?"/index.html":pathname));
 if(!target.startsWith(ROOT+path.sep)&&target!==path.join(ROOT,"index.html"))return reply(res,403,{error:"Forbidden"});
 fs.readFile(target,(err,data)=>{if(err)return reply(res,404,{error:"File tidak ditemukan"});const ext=path.extname(target);res.writeHead(200,{"Content-Type":ext===".html"?"text/html; charset=utf-8":ext===".js"?"text/javascript":"application/octet-stream"});res.end(data);});
}).listen(PORT,()=>console.log(`IDE HUB AI aktif di http://localhost:${PORT}`));
