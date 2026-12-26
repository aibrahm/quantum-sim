import {program,simulate,estimate,qasm} from "../src/components/noise.ts";
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({console,TextEncoder,TextDecoder,performance});
ctx.self=ctx;
vm.runInContext(readFileSync(new URL('../public/bagl-runtime/bagl.js',import.meta.url),'utf8'),ctx);
const rows=JSON.parse(readFileSync(new URL('../src/components/hydrogen.json',import.meta.url)));
assert.equal(rows.length,54);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} vs ${b}`);
console.log('angstrom,pX,pZ,calibration,shots,seed,method,limit_mHa,bias_mHa,rmse_mHa,retained');
for(const row of rows){
  const [r,g,a,b,c,d,e]=row;
  const gap=Math.hypot(a-b,d+e);
  const exact=g-c-gap;
  assert.ok(exact<=g+c-Math.hypot(a+b,d-e));
  assert.ok(qasm(row,true).includes('h q[0]'));
  for(const [bit,phase] of [[0,0],[.06,0],[0,.08],[.06,.08],[.25,.25]]){
    const [z,bell]=[false,true].map(joint=>{
      const out=ctx.bagl.run(program(row,bit,phase,joint));
      assert.ok(out.ok,out.error);
      return Array.from(out.vector);
    });
    // Direct Pauli expectations from the lower eigenvector of the odd block.
    const u=(a-b)/gap,v=(1-2*phase)*(d+e)/gap;
    const p=bit,h=1-bit;
    [p*(1+u),h*(1+u),h*(1-u),p*(1-u)].forEach((x,i)=>near(x/2,z[i]));
    [p*(1-v),p*(1+v),h*(1-v),h*(1+v)].forEach((x,i)=>near(x/2,bell[i]));
    const {values,kept}=estimate(row,z,bell,phase);
    near(kept,2*h);
    near(values[0],g-((1-2*p)*a-b)*u-(1-2*p)*c-(d+(1-2*p)*e)*v);
    near(values[1],exact+2*phase*(d+e)**2/gap);
    near(values[2],exact);
    if(bit!==.06||phase!==.08)continue;
    for(const calibration of [.08,.20]){
      const setup={bit,phase,calibration,shots:2000,seed:3155};
      const run=simulate(row,setup,z,bell);
      for(const [i,s] of run.stats.entries()){
        near(s.limit,(estimate(row,z,bell,calibration).values[i]-exact)*1000);
        assert.ok(s.rmse>=Math.abs(s.bias));
        console.log([r,bit,phase,calibration,setup.shots,setup.seed,s.name,s.limit,s.bias,s.rmse,i?run.retained:1].join(','));
      }
    }
  }
}
