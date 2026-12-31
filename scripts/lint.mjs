import {readdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const files=['server.mjs'];
for(const dir of ['public','scripts','test']) for(const f of await readdir(dir)) if(f.endsWith('.mjs')) files.push(`${dir}/${f}`);
for(const file of files){const r=spawnSync(process.execPath,['--check',file],{stdio:'inherit'}); if(r.status!==0) process.exit(1);}
console.log(`Syntax lint passed: ${files.length} files`);
