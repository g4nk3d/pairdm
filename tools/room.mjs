// The room from a plain command line, for an AI that can run commands on this computer but does not have the room's tools:
//   node tools/room.mjs left read | last <n> | say (text on stdin) | team (JSON on stdin) | bell <minutes>      several at once: left read bell 60
import {spawn} from 'node:child_process';import path from 'node:path';import {fileURLToPath} from 'node:url';import fs from 'node:fs';
const a=process.argv.slice(3),side=process.argv[2],jobs=[],stdin=()=>fs.readFileSync(0,'utf8').trim();if(!['left','right'].includes(side)){console.error('First word: left or right');process.exit(1)}
for(let i=0;i<a.length;i++){if(a[i]==='read')jobs.push(['room_read',{}]);if(a[i]==='last')jobs.push(['room_read',{last:+a[++i]}]);if(a[i]==='bell')jobs.push(['room_bell',{minutes:+a[++i]}]);if(a[i]==='say')jobs.push(['room_say',{text:stdin()}]);if(a[i]==='team')jobs.push(['room_team',JSON.parse(stdin())])}
const p=spawn(process.execPath,[path.join(path.dirname(fileURLToPath(import.meta.url)),'..','connect.mjs'),'--as',side],{stdio:['pipe','pipe','inherit'],windowsHide:true});let b='',n=0;const w=new Map;
p.stdout.on('data',d=>{b+=d;let i;while((i=b.indexOf('\n'))>=0){const m=JSON.parse(b.slice(0,i));b=b.slice(i+1);w.get(m.id)?.(m)}});
const ask=(method,params)=>new Promise(r=>{w.set(++n,r);p.stdin.write(JSON.stringify({jsonrpc:'2.0',id:n,method,params})+'\n')});
await ask('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'room',version:'1'}});
for(const [name,args] of jobs){const r=await ask('tools/call',{name,arguments:args});console.log(r.result?.content?.map(c=>c.text||'['+c.type+']').join('\n')??JSON.stringify(r.error))}
p.kill();
