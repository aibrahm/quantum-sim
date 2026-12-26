// Independent X and Z faults on q0 after preparation. The two channels commute
// as density-matrix maps. Only the X fault moves a state into the even sector.
export interface Setup {bit:number;phase:number;calibration:number;shots:number;seed:number}
export const methods=['Unfiltered','Odd parity','Parity + calibration'];
export function preparation(row:number[]){
  const [,g,z0,z1,zz,xx,yy]=row;
  const angle=-Math.atan2(xx+yy,z0-z1);
  const exact=g-zz-Math.hypot(z0-z1,xx+yy);
  return {angle,exact};
}

export function program(row:number[], bit:number,phase:number,bell:boolean){
  const {angle}=preparation(row);
  // The first output bit of the Bell analyser reads ZZ, the second reads XX.
  return `// H2, R = ${row[0].toFixed(2)} A. Probabilities in the ${bell?'Bell':'computational'} basis
let psi = qcx(qry(qx(qreg(2), 0), 1, ${angle.toFixed(15)}), 1, 0) in
let px = ${bit.toFixed(5)} in
let pz = ${phase.toFixed(5)} in
let x = qx(psi, 0) in
let z = qz(psi, 0) in
let xz = qz(x, 0) in
let clean = qprobs(${bell?'qh(qcx(psi, 0, 1), 0)':'psi'}) in
let flipped = qprobs(${bell?'qh(qcx(x, 0, 1), 0)':'x'}) in
let phased = qprobs(${bell?'qh(qcx(z, 0, 1), 0)':'z'}) in
let both = qprobs(${bell?'qh(qcx(xz, 0, 1), 0)':'xz'}) in
(1.0 - px) * ((1.0 - pz) * clean + pz * phased)
+ px * ((1.0 - pz) * flipped + pz * both)`;
}

export function qasm(row:number[],bell:boolean){
  return `OPENQASM 2.0;
include "qelib1.inc";
// Ideal preparation at R = ${row[0].toFixed(2)} A. Record counts in c[1] c[0] order.
qreg q[2];
creg c[2];
x q[0];
ry(${preparation(row).angle.toFixed(15)}) q[1];
cx q[1],q[0];
barrier q;
${bell?'cx q[0],q[1];\nh q[0];\n':''}measure q -> c;
`;
}

// Shared raw counts for all estimators. The Bell analyser jointly resolves
// XX and ZZ. YY = -XX ZZ, including on rejected even-parity outcomes.
export function estimate(row:number[],z:number[],bell:number[],calibration:number){
  const [,g,z0,z1,zz,xx,yy]=row;
  const nz=z[1]+z[2], nb=bell[2]+bell[3];
  if(!nz||!nb) throw Error('No odd outcomes in one basis. Increase the shot count.');
  const total=(a:number[])=>a.reduce((x,y)=>x+y,0);
  const diag=(z[0]-z[3])*(z0+z1)+(z[2]-z[1])*(z0-z1)+(z[0]+z[3]-nz)*zz;
  const off=(bell[0]-bell[1])*(xx-yy)+(bell[2]-bell[3])*(xx+yy);
  const dz=g-zz+(z0-z1)*(z[2]-z[1])/nz;
  const dx=(xx+yy)*(bell[2]-bell[3])/nb;
  return {values:[g+diag/total(z)+off/total(bell),dz+dx,dz+dx/(1-2*calibration)],kept:nz+nb};
}

// Mulberry32 supplies reproducible synthetic measurements, independent of UI timing.
function randomStream(seed:number){
  let state=seed;
  return ()=>{
    state=(state+0x6D2B79F5)|0;
    let t=Math.imul(state^(state>>>15),1|state);
    t^=t+Math.imul(t^(t>>>7),61|t);
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
export function simulate(row:number[],setup:Setup,z:number[],bell:number[],repeats=500){
  for(const probs of [z,bell]){
    if(probs.length!==4||probs.some(x=>!Number.isFinite(x)||x<0)||Math.abs(probs.reduce((x,y)=>x+y,0)-1)>1e-10)
      throw Error('Invalid basis probabilities.');
  }
  const rng=randomStream(setup.seed);
  const {exact}=preparation(row);
  const draw=(p:number[])=>{
    const counts=[0,0,0,0];
    const a=p[0],b=a+p[1],c=b+p[2];
    for(let i=0;i<setup.shots/2;i++){
      const x=rng(); counts[x<a?0:x<b?1:x<c?2:3]++;
    }
    return counts;
  };
  const trials=Array.from({length:repeats},()=>{
    const computational=draw(z), joint=draw(bell);
    return {...estimate(row,computational,joint,setup.calibration),computational,joint};
  });
  const expected=estimate(row,z,bell,setup.calibration);
  const stats=methods.map((name,j)=>{
    const errors=trials.map(t=>1000*(t.values[j]-exact)).sort((a,b)=>a-b);
    return {name,errors,limit:1000*(expected.values[j]-exact),
      bias:errors.reduce((a,v)=>a+v,0)/repeats,
      rmse:Math.sqrt(errors.reduce((a,v)=>a+v*v,0)/repeats),
      low:errors[Math.floor(.05*repeats)],high:errors[Math.ceil(.95*repeats)-1]};
  });
  return {stats,trials,exact,retained:trials.reduce((a,v)=>a+v.kept,0)/(repeats*setup.shots)};
}
