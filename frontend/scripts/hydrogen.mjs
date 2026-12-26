// node --experimental-strip-types scripts/hydrogen.mjs > sweep.json
import {experiment,readResult,uncertainty} from '../src/components/hydrogen.ts';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({console,TextEncoder,TextDecoder,performance});
ctx.self=ctx;
vm.runInContext(readFileSync(new URL('../public/bagl-runtime/bagl.js',import.meta.url),'utf8'),ctx);
const rows=JSON.parse(readFileSync(new URL('../src/components/hydrogen.json',import.meta.url)));
assert.equal(rows.length,54);
const sweep=rows.map((row,i)=>{
  assert.equal(row[0],(20+i*5)/100);
  const profile=[];
  let angle=0;
  for(let step=0;step<=32;step++){
    const model=experiment(angle,row);
    const result=ctx.bagl.run(model.source);
    assert.ok(result.ok,result.error);
    const {energy,slope,next}=readResult(JSON.stringify(result.vector),angle,model);
    profile.push({angle,energy,slope});
    if(Math.abs(slope)<1e-8){
      assert.ok(Math.abs(energy-model.exact)<1e-10);
      return {r:row[0],exact:model.exact,profile,allocation:uncertainty(row,angle,2000)};
    }
    angle=next;
  }
  throw Error('Convergence failed for '+row[0]);
});
console.log(JSON.stringify(sweep));
