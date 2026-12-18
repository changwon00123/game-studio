import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync, readFileSync,existsSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=dirname(dirname(fileURLToPath(import.meta.url)));
const walk=p=>readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(p,e.name)):[join(p,e.name)]);
test('all local relative imports, entry modules and stylesheets resolve in the standalone deployment',()=>{
 const js=[...walk(join(dir,'js')),...walk(join(dir,'data'))].filter(f=>f.endsWith('.js'));
 const files=[...js,join(dir,'index.html'),join(dir,'admin.html')];
 let count=0;
 for(const f of files){
  const s=readFileSync(f,'utf8');
  const pattern=/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*|\bhref\s*=\s*)(['"])((?:\.{1,2}\/|css\/)[^'"]+\.(?:js|css))(?:\?[^'"]*)?\1/g;
  for(const m of s.matchAll(pattern)){count++;assert.ok(existsSync(resolve(dirname(f),m[2])),f+' references missing '+m[2]);}
 }
 assert.ok(count>75,'dependency audit must cover the dependency graph');
});
