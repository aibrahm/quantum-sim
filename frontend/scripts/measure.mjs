// node --experimental-strip-types scripts/measure.mjs sweep.json
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({console,TextEncoder,TextDecoder,performance});
ctx.self=ctx;
vm.runInContext(readFileSync(new URL('../public/bagl-runtime/bagl.js',import.meta.url),'utf8'),ctx);
const rows=JSON.parse(readFileSync(new URL('../src/components/hydrogen.json',import.meta.url)));
const sweep=JSON.parse(readFileSync(process.argv[2]));
const repeats=500;
console.log('R,method,shotsZ,shotsX,predictedSE_mHa,observedRMSE_mHa,bias_mHa');
for(const i of [11,26,53]){
  const {r,profile,exact,allocation}=sweep[i];
  const [,g,z0,z1,zz,xx,yy]=rows[i];
  const angle=profile.at(-1).angle;
  for(const [j,{nz,nx,se}] of allocation.slice(0,2).entries()){
    let sum=0,sum2=0;
    for(let k=0;k<repeats;k++){
      const seed=2*((2*i+j)*repeats+k);
      const result=ctx.bagl.run(`let psi = qcx(qry(qx(qreg(2),0),1,${angle}),1,0) in
        let z = qcounts(psi,${nz},${seed}) in
        let x = qcounts(qh(qh(psi,0),1),${nx},${seed+1}) in
        [dot(z,[1.0,-1.0,1.0,-1.0]), dot(x,[1.0,-1.0,-1.0,1.0])]`);
      assert.ok(result.ok,result.error);
      const [z,x]=result.vector;
      const err=1000*(g-zz+(z0-z1)*z/nz+(xx+yy)*x/nx-exact);
      sum+=err;sum2+=err*err;
    }
    console.log([r,j?'coefficient':'equal',nz,nx,se,Math.sqrt(sum2/repeats),sum/repeats].join(','));
  }
}
