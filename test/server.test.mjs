import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer,redisPing} from '../server.mjs';
import {once} from 'node:events';
test('HTTP home, status and 404',async()=>{const s=createServer().listen(0,'127.0.0.1'); await once(s,'listening'); try{const url=`http://127.0.0.1:${s.address().port}`; const home=await fetch(url); assert.equal(home.status,200); assert.match(await home.text(),/TaskFlow/); const status=await (await fetch(url+'/api/status')).json(); assert.ok(status.hostname); assert.equal((await fetch(url+'/missing')).status,404);}finally{await new Promise(r=>s.close(r));}});
test('Redis optional without host',async()=>assert.equal(await redisPing(''),'not configured'));
