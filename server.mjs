import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const files={'/':'index.html','/index.html':'index.html','/app.mjs':'app.mjs','/firebase-config.mjs':'firebase-config.mjs'};
export function redisPing(host=process.env.REDIS_HOST, password=process.env.REDIS_PASSWORD){
  if(!host) return Promise.resolve('not configured');
  return new Promise(resolve=>{
    const s=net.createConnection({host,port:6379}); let response='';
    const done=value=>{s.destroy();resolve(value);};
    s.setTimeout(2000);s.on('timeout',()=>done('unavailable'));s.on('error',()=>done('unavailable'));
    const command=(...args)=>`*${args.length}\r\n${args.map(x=>`$${Buffer.byteLength(x)}\r\n${x}\r\n`).join('')}`;
    s.on('connect',()=>s.write((password?command('AUTH',password):'')+command('PING')));
    s.on('data',chunk=>{response+=chunk; if(response.includes('+PONG\r\n')) done('connected'); else if(response.includes('-ERR')||response.includes('-WRONGPASS')||response.includes('-NOAUTH')) done('auth error');});
    s.on('end',()=>done('unavailable'));
  });
}
export function createServer(){return http.createServer(async(req,res)=>{
  const path=(req.url||'/').split('?')[0];
  if(path==='/api/status'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify({hostname:os.hostname(),redis:await redisPing()}));}
  if(!Object.hasOwn(files,path)){res.writeHead(404);return res.end('Not found');}
  try{const data=await readFile(new URL(`./public/${files[path]}`,import.meta.url));res.writeHead(200,{'Content-Type':path.endsWith('.mjs')?'text/javascript; charset=utf-8':'text/html; charset=utf-8'});res.end(data);}catch{res.writeHead(500);res.end('Read error');}
});}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) createServer().listen(Number(process.env.PORT||8080),'0.0.0.0',()=>console.log('Listening on port '+(process.env.PORT||8080)));
