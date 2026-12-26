import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({console,TextEncoder,TextDecoder,performance});
ctx.self=ctx;
vm.runInContext(readFileSync(new URL('../public/bagl-runtime/bagl.js',import.meta.url),'utf8'),ctx);
import {analyse,chances,compileSearch,candidates} from '../src/components/search.ts';
for(const mask of [31,63,...candidates.filter(i=>i!==31),...candidates.slice(0,31).map(i=>i+32)]){
  const {valid,solution}=analyse(mask);
  assert.ok(solution===null?valid.length===0:valid.includes(solution));
  for(const k of [0,1,2,3,4,5,6]){
    const {source,gates,cx}=compileSearch(mask,k);
    const out=ctx.bagl.run(source);
    assert.ok(out.ok,out.error);
    assert.equal(out.vector.length,32);
    const {quantum,random}=chances(valid.length,k);
    for(const i of candidates){
      const expected=valid.includes(i)?quantum/valid.length:(1-quantum)/(32-valid.length);
      assert.ok(Math.abs(out.vector[i]-expected)<1e-9,[mask,k,i,out.vector[i],expected].join(','));
    }
    if(mask===31)console.log({k,gates,cx,quantum,random});
  }
}
console.log('448 circuits verified');
