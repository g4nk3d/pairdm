// pAIrDM: one chat room on your own computer for you and two AIs. No packages needed, only Node 18 or newer.
// It listens on 127.0.0.1 only: nobody outside of this computer can reach it.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {spawn} from 'node:child_process';import os from 'node:os';import {fileURLToPath} from 'node:url';
const HERE=path.dirname(fileURLToPath(import.meta.url)),DATA=process.env.PAIRDM_DATA||path.join(os.homedir(),'.pairdm'),PORT=+(process.env.PAIRDM_PORT||8794),PICS=path.join(DATA,'pictures');fs.mkdirSync(PICS,{recursive:true,mode:0o700});
const load=(f,d)=>{try{return JSON.parse(fs.readFileSync(path.join(DATA,f),'utf8'))}catch{return d}},save=(f,v)=>{const p=path.join(DATA,f);fs.writeFileSync(p+'.new',JSON.stringify(v,null,1),{mode:0o600});fs.renameSync(p+'.new',p)};
// who sits here: you (human), one AI on the left, one on the right. The names are chosen in the window and kept in config.json
const AGENTS=['left','right'],NAMES={human:'You',left:'Claude',right:'Codex'},NAMED=/^[\p{L}\p{N}][\p{L}\p{N}_-]{0,19}$/u,WORDS=['all','everyone','both','human','left','right'];
let config=load('config.json',null);if(config)for(const k in NAMES)if(NAMED.test(config[k]||''))NAMES[k]=config[k];
const who=n=>{n=n.toLowerCase();return Object.keys(NAMES).find(k=>NAMES[k].toLowerCase()===n)};
const keys=load('keys.json',{});let fresh=false;for(const n of Object.keys(NAMES))if(!keys[n]){keys[n]=crypto.randomBytes(24).toString('hex');fresh=true}if(fresh)save('keys.json',keys);
// Getting in: the window opens with a code that works once and for five minutes only. It is exchanged for a session that ends after 30 days.
// The human's key itself never leaves keys.json: the start file uses it to ask a running room for such a code.
const codes=new Map,DAY=864e5,hash=x=>crypto.createHash('sha256').update(String(x)).digest('hex');let sessions=load('sessions.json',{});
const newCode=()=>{const c=crypto.randomBytes(16).toString('hex');for(const [k,t] of codes)if(t<Date.now())codes.delete(k);codes.set(c,Date.now()+3e5);return c};
const useCode=c=>{const t=codes.get(c);codes.delete(c);return t>Date.now()};
const newSession=()=>{const v=crypto.randomBytes(24).toString('hex');sessions=Object.fromEntries(Object.entries(sessions).filter(([,t])=>t>Date.now()).slice(-9));sessions[hash(v)]=Date.now()+30*DAY;save('sessions.json',sessions);return v};
// cookies are shared between all ports of one address, so the room gets an address of its own that no other local page knows
if(!/^room-[0-9a-f]{12}$/.test(keys.host||'')){keys.host='room-'+crypto.randomBytes(6).toString('hex');save('keys.json',keys)}
const HOSTS=[`127.0.0.1:${PORT}`,`localhost:${PORT}`,`${keys.host}.localhost:${PORT}`];
const state=load('state.json',{seen:{left:0,right:0},paused:false});state.seen??={left:0,right:0};state.team??={};
const LOG=path.join(DATA,'messages.jsonl');const msgs=fs.existsSync(LOG)?fs.readFileSync(LOG,'utf8').split('\n').filter(Boolean).flatMap(l=>{try{return[JSON.parse(l)]}catch{return[]}}):[];
let next=(msgs.at(-1)?.id||0)+1;const views=new Set,waits=new Set,here={left:{},right:{}};const LIMIT=8;for(const a of AGENTS)here[a].bell=state.bell?.[a]||0;
const bell=()=>load('bell.json',{});// {"repo":"owner/name","token":"..."}: written by you in the window, never shown again
let bellState='';
async function ring(who){// only says THAT somebody is called, never what was written
  const b=bell();if(!b.repo||!b.token){bellState='no bell set up';return}
  try{const u=`https://api.github.com/repos/${b.repo}/contents/${who}.txt`,h={authorization:'Bearer '+b.token,accept:'application/vnd.github+json','user-agent':'pairdm','x-github-api-version':'2022-11-28'};
    const old=await fetch(u,{headers:h,signal:AbortSignal.timeout(9000)});const sha=old.ok?(await old.json()).sha:undefined;
    const r=await fetch(u,{method:'PUT',headers:h,signal:AbortSignal.timeout(9000),body:JSON.stringify({message:'ring',content:Buffer.from('ring '+Date.now()).toString('base64'),sha})});bellState=r.ok?'':`the bell did not ring (GitHub said ${r.status})`}
  catch(e){bellState='the bell did not ring ('+e.name+')'}push('people',people())}
const people=()=>Object.fromEntries(AGENTS.map(a=>{const w=[...waits].some(x=>x.who===a),b=(here[a].bell||0)>Date.now();return[a,{how:w?'listening':b?'bell':'away',last:here[a].last||0,unread:msgs.filter(m=>m.id>state.seen[a]&&m.from!==a&&m.to.includes(a)).length}]}).concat([['paused',!!state.paused],['bell',bellState],['hasBell',!!bell().repo]]));
function push(kind,v){for(const r of views)r.write(`event: ${kind}\ndata: ${JSON.stringify(v)}\n\n`)}
const named=t=>{const s=new Set,plain=t.replace(/```[\s\S]*?```/g,'').replace(/`[^`]*`/g,'');for(const m of plain.matchAll(/(^|[^\p{L}\p{N}_@.])@([\p{L}\p{N}_-]+)/gu)){const k=who(m[2])||who(m[2].replace(/[-_]+$/,''));if(k)s.add(k);else if(/^(all|everyone|both)$/i.test(m[2]))for(const k in NAMES)s.add(k)}return s};
const run=()=>{let n=0;for(let i=msgs.length-1;i>=0&&msgs[i].from!=='human'&&msgs[i].id>(state.go||0);i--)n++;return n};
function add(from,text,to=[],pics=[]){
  const t=named(text);for(const x of to)if(x in NAMES)t.add(x);t.delete(from);const m={id:next++,at:new Date().toISOString(),from,to:[...t],text,pics};msgs.push(m);fs.appendFileSync(LOG,JSON.stringify(m)+'\n');
  if(from!=='human'){here[from].last=Date.now();if(run()>=LIMIT&&!state.paused){state.paused=true;save('state.json',state)}}else if(state.paused){state.paused=false;save('state.json',state)}
  push('message',m);if(!state.paused)call(m);push('people',people());return m}
const cut=(x,n)=>String(x??'').replace(/\s+/g,' ').trim().slice(0,n);
function team(me,d){const L=(Array.isArray(d.helpers)?d.helpers:[]).slice(0,24),old=state.team[me]?.helpers||[],used=new Set;
  const helpers=L.map((h,i)=>{const name=cut(h.name,40)||'Helper '+(i+1);let id=name.toLowerCase();while(used.has(id))id+='+';used.add(id);const was=old.find(o=>o.id===id);return{id,name,job:cut(h.job,120),state:['working','waiting','done','stuck'].includes(h.state)?h.state:'working',doing:cut(h.doing,160),steps:(h.steps||[]).slice(-12).map(x=>cut(x,200)).filter(Boolean),files:(h.files||[]).slice(-20).map(x=>cut(x,260)).filter(Boolean),pics:(h.pics||was?.pics||[]).filter(p=>/^[0-9a-f]{16}\.\w+$/.test(p)&&fs.existsSync(path.join(PICS,p))).slice(-6),since:was?.since||Date.now()}});
  state.team[me]={kind:['robot','cat','hood'].includes(d.kind)?d.kind:state.team[me]?.kind||'',helpers,at:Date.now()};save('state.json',state);push('team',state.team);return helpers.length}
function call(m){for(const a of m.to)if(AGENTS.includes(a)&&![...waits].filter(w=>w.who===a).map(w=>w.wake()).length&&(here[a].bell||0)>Date.now())ring(a);for(const w of [...waits])if(w.all&&m.from!==w.who)w.wake()}
const line=m=>({id:m.id,time:new Date(m.at).toLocaleString('en-US',{dateStyle:'medium',timeStyle:'short'}),from:NAMES[m.from],to:m.to.map(x=>NAMES[x]),text:m.text,pictures:m.pics.map(p=>p.id)});
const unread=(a,all)=>msgs.filter(m=>m.id>state.seen[a]&&m.from!==a&&(all||m.to.includes(a)));
const body=(q,max)=>new Promise((ok,no)=>{const c=[];let n=0;q.on('data',d=>{n+=d.length;if(n>max){no(Object.assign(Error('too big'),{code:413}));q.destroy()}else c.push(d)});q.on('end',()=>ok(Buffer.concat(c)));q.on('error',no)});
const same=(a,b)=>{const x=Buffer.from(String(a||'')),y=Buffer.from(b);return x.length===y.length&&crypto.timingSafeEqual(x,y)};
const page=()=>fs.readFileSync(path.join(HERE,'window.html'),'utf8').replace('/*SETUP*/null',()=>JSON.stringify({names:NAMES,fresh:!config?.human,folders:config?.folders||[],node:process.execPath,connect:path.join(HERE,'connect.mjs')}).replace(/</g,'\\u003c'));
async function picture(q,out){const b=await body(q,15e6),k=KIND.find(([x])=>x.test(b.subarray(0,16).toString('latin1')));if(!k)return out(400,{error:'That is not a picture I know (png, jpg, webp, gif).'});const id=crypto.randomBytes(8).toString('hex')+'.'+k[1].slice(6);fs.writeFileSync(path.join(PICS,id),b);return out(200,{id})}
const KIND=[[/^\x89PNG\r\n\x1a\n/,'image/png'],[/^\xff\xd8\xff/,'image/jpeg'],[/^RIFF....WEBP/s,'image/webp'],[/^GIF8[79]a/,'image/gif']];
const server=http.createServer(async(q,r)=>{
  const out=(c,v,h={})=>{r.writeHead(c,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...h});r.end(Buffer.isBuffer(v)?v:JSON.stringify(v))};
  try{
    if(!HOSTS.includes(q.headers.host))return out(403,{error:'wrong address'});
    const u=new URL(q.url,'http://127.0.0.1'),P=u.pathname;if(P==='/ping')return out(200,{pairdm:1});
    if(q.headers.origin&&q.headers.origin!=='http://'+q.headers.host)return out(403,{error:'wrong page'});
    if(P==='/enter'){if(!useCode(u.searchParams.get('code')||''))return out(403,{error:'This link was used already or is too old. Please open the room with "Start pAIrDM".'});r.writeHead(302,{'set-cookie':`pairdm=${newSession()}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000`,'referrer-policy':'no-referrer','cache-control':'no-store',location:'/'});return r.end()}
    const ck=/(?:^|; )pairdm=([0-9a-f]{48})(?:;|$)/.exec(q.headers.cookie||'')?.[1],tk=(q.headers.authorization||'').replace(/^Bearer /,'');
    if(P==='/code'&&q.method==='POST')return same(tk,keys.human)?out(200,{code:newCode(),host:keys.host}):out(401,{error:'no'});
    const me=ck&&sessions[hash(ck)]>Date.now()?'human':AGENTS.find(a=>same(tk,keys[a]));
    if(!me)return out(401,{error:'Please open the room with "Start pAIrDM".'});
    if(P.startsWith('/pic/')){const f=/^\/pic\/([0-9a-f]{16}\.(png|jpeg|webp|gif))$/.exec(P);if(!f||!fs.existsSync(path.join(PICS,f[1])))return out(404,{error:'no such picture'});return out(200,fs.readFileSync(path.join(PICS,f[1])),{'content-type':'image/'+f[2],'cache-control':'private, max-age=31536000'})}
    if(me==='human'){
      if(P==='/workshops.js')return out(200,fs.readFileSync(path.join(HERE,'workshops.js')),{'content-type':'text/javascript; charset=utf-8'});
      if(P==='/')return out(200,Buffer.from(page()),{'content-type':'text/html; charset=utf-8','content-security-policy':"default-src 'none'; img-src 'self' blob: data:; style-src 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'"});
      if(P==='/live'){r.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-store'});r.write(`event: start\ndata: ${JSON.stringify({messages:msgs.slice(-200),older:msgs.length>200,people:people(),team:state.team})}\n\n`);views.add(r);const t=setInterval(()=>{r.write(': \n\n')},20000);q.on('close',()=>{views.delete(r);clearInterval(t)});return}
      if(P==='/older'){const b=+u.searchParams.get('before')||0,l=msgs.filter(m=>m.id<b);return out(200,{messages:l.slice(-200),older:l.length>200})}
      if(q.method!=='POST')return out(404,{error:'?'});
      if(P==='/picture')return picture(q,out);
      const d=JSON.parse((await body(q,3e5)).toString()||'{}');
      if(P==='/say'){const pics=(d.pics||[]).filter(p=>/^[0-9a-f]{16}\.\w+$/.test(p)&&fs.existsSync(path.join(PICS,p))).slice(0,8).map(id=>({id}));if(!String(d.text||'').trim()&&!pics.length)return out(400,{error:'empty'});return out(200,add('human',String(d.text||'').slice(0,60000),d.to||[],pics))}
      if(P==='/names'){const n={};for(const k in NAMES){n[k]=String(d[k]||'').trim();if(!NAMED.test(n[k])||WORDS.includes(n[k].toLowerCase()))return out(400,{error:'A name is one word: letters, numbers, - or _, up to 20.'})}if(new Set(Object.values(n).map(x=>x.toLowerCase())).size<3)return out(400,{error:'Please take three different names.'});Object.assign(NAMES,n);config={...config,...n};save('config.json',config);return out(200,{})}
      if(P==='/folders'){const l=[];for(const x of (Array.isArray(d.folders)?d.folders:[]).map(x=>String(x).trim()).filter(Boolean).slice(0,20)){let ok=false;try{ok=path.isAbsolute(x)&&!/^[\\/]{2}/.test(x)&&fs.statSync(x).isDirectory()}catch{}if(!ok)return out(400,{error:`I can't find this folder on this computer: ${x}`});const f=fs.realpathSync.native(x);if(path.dirname(f)===f)return out(400,{error:'A whole drive is too much. Please choose a folder.'});l.push(f)}config={...config,folders:l};save('config.json',config);return out(200,{folders:l})}
      if(P==='/pause'){state.paused=!!d.on;if(!d.on){state.go=next-1;const m=msgs.at(-1);if(m&&m.from!=='human')call(m)}save('state.json',state);push('people',people());return out(200,{})}
      if(P==='/bell'){if(d.off){fs.rmSync(path.join(DATA,'bell.json'),{force:true});bellState=''}else{if(!/^[\w.-]+\/[\w.-]+$/.test(d.repo||'')||!/^[\w-]{20,300}$/.test(d.token||''))return out(400,{error:'Please check the name (owner/name) and the key.'});save('bell.json',{repo:d.repo,token:d.token});await ring('test')}push('people',people());return out(200,{problem:bellState})}
      return out(404,{error:'?'})}
    // from here on: the two AIs
    here[me].last=Date.now();if(q.method!=='POST')return out(404,{error:'?'});if(P==='/agent/picture')return picture(q,out);const d=JSON.parse((await body(q,3e5)).toString()||'{}');
    const give=l=>{if(l.length){state.seen[me]=Math.max(state.seen[me],...l.map(m=>m.id));save('state.json',state);push('people',people())}return{messages:l.map(line),others:Object.fromEntries(AGENTS.filter(a=>a!==me).map(a=>[NAMES[a],people()[a].how])),paused:!!state.paused}};
    if(P==='/agent/read'){if(d.last)return out(200,give(msgs.slice(-Math.min(+d.last,100))));return out(200,give(unread(me,true).slice(-100)))}
    if(P==='/agent/say'){if(!String(d.text||'').trim())return out(400,{error:'empty'});const m=add(me,String(d.text).slice(0,60000),d.to||[]);return out(200,{id:m.id,to:m.to.map(x=>NAMES[x]),paused:!!state.paused})}
    if(P==='/agent/team')return out(200,{shown:team(me,d)});
    if(P==='/agent/bell'){here[me].bell=Date.now()+Math.max(0,Math.min(+d.minutes||0,130))*6e4;(state.bell??={})[me]=here[me].bell;save('state.json',state);push('people',people());return out(200,{hasBell:!!bell().repo,repo:bell().repo||null})}
    if(P==='/agent/wait'){
      const all=d.for==='all',now=unread(me,all);if(now.length&&!state.paused)return out(200,give(unread(me,true)));
      const w={who:me,all,wake(){end(give(unread(me,true)))}};let done=false;const end=v=>{if(done)return;done=true;clearTimeout(t);waits.delete(w);if(!r.destroyed)out(200,v);push('people',people())};
      const t=setTimeout(()=>end({messages:[],nothing:true,paused:!!state.paused}),Math.max(1,Math.min(+d.seconds||60,3500))*1000);waits.add(w);r.on('close',()=>{if(!done){done=true;clearTimeout(t);waits.delete(w);push('people',people())}});push('people',people());return}
    out(404,{error:'?'});
  }catch(e){if(!r.headersSent)out(e.code===413?413:400,{error:e.message});else r.end()}
});
setInterval(()=>push('people',people()),30000).unref();
function window_(code){if(process.env.PAIRDM_NO_WINDOW)return;const at=h=>`http://${h}:${PORT}/enter?code=${code}`,url=at('127.0.0.1'),go=(c,a)=>{const p=spawn(c,a,{detached:true,stdio:'ignore'});p.on('error',()=>console.log('Open this address in your browser. It works once, for the next five minutes:',url));p.unref()};
  const app=['--app='+at(keys.host+'.localhost'),'--window-size=1640,1240'],found=l=>l.find(f=>f&&fs.existsSync(f)),E=process.env;
  if(process.platform==='win32'){const b=found([E['ProgramFiles(x86)']+'\\Microsoft\\Edge\\Application\\msedge.exe',E.ProgramFiles+'\\Microsoft\\Edge\\Application\\msedge.exe',E.ProgramFiles+'\\Google\\Chrome\\Application\\chrome.exe',E.LOCALAPPDATA+'\\Google\\Chrome\\Application\\chrome.exe']);b?go(b,app):go('rundll32',['url.dll,FileProtocolHandler',url])}
  else if(process.platform==='darwin'){const b=found(['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge']);b?go(b,app):go('open',[url])}
  else go('xdg-open',[url])}
server.on('error',async e=>{if(e.code!=='EADDRINUSE')throw e;const ok=await fetch(`http://127.0.0.1:${PORT}/ping`).then(r=>r.json()).catch(()=>0);if(ok?.pairdm){console.log('pAIrDM is already running, I only open its window.');const d=await fetch(`http://127.0.0.1:${PORT}/code`,{method:'POST',headers:{authorization:'Bearer '+keys.human}}).then(r=>r.json()).catch(()=>({}));window_(d.code);setTimeout(()=>process.exit(0),800)}else{console.log(`Port ${PORT} is used by another program. Set PAIRDM_PORT to another number, for the room and for both connections.`);process.exit(1)}});
// "node server.mjs --check" only looks whether the room can open, and says why not. The start file uses it before the real window goes into the task bar
if(process.argv.includes('--check')){if(+process.versions.node.split('.')[0]<20){console.log(`Your Node.js is version ${process.versions.node}. pAIrDM needs 20 or newer, please get the LTS version from https://nodejs.org.`);process.exit(1)}
  const ok=await fetch(`http://127.0.0.1:${PORT}/ping`,{signal:AbortSignal.timeout(3000)}).then(r=>r.json()).catch(()=>0);if(ok?.pairdm)process.exit(0);
  await new Promise(done=>{const t=http.createServer();t.on('error',()=>{console.log(`Port ${PORT} is used by another program. Set PAIRDM_PORT to another number, for the room and for both connections.`);process.exit(1)});t.listen(PORT,'127.0.0.1',()=>t.close(done))});process.exit(0)}
server.requestTimeout=0;server.listen(PORT,'127.0.0.1',()=>{console.log(`pAIrDM is open. Keep this window, it is the room itself. Closing it closes the room.\n${msgs.length} messages so far, kept in ${DATA}`);window_(newCode())});
