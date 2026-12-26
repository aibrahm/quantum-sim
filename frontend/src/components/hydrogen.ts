// O’Malley et al., Phys. Rev. X 6, 031007 (2016), Table I.
// Row: R (Å), I, Z0, Z1, ZZ, XX, YY (hartree). q0 is the rightmost bit.
const literal = (v:number) => v.toFixed(15).replace(/0+$/,'').replace(/\.$/,'.0');

export function experiment(angle:number, row:number[]) {
  const [r,g,z0,z1,zz,xx,yy]=row;
  const a=g-zz, d=z0-z1, b=xx+yy;
  const scale=Math.hypot(d,b);
  const exact=Math.min(a-scale,g+zz-Math.hypot(z0+z1,xx-yy));
  const source=`// H2, R = ${r.toFixed(2)} angstrom. O'Malley et al., Table I.
let energy = fn theta ->
  let psi = qcx(qry(qx(qreg(2), 0), 1, theta), 1, 0) in
  ${literal(g)}
${['IZ','ZI','ZZ','XX','YY'].map((p,i)=>`  + (${literal(row[i+2])}) * qexpect(psi, "${p}")`).join('\n')}
in
let slope = fn t ->
  0.5 * (energy (t + 1.5707963267948966) - energy (t - 1.5707963267948966))
in
let t = ${literal(angle)} in
[energy t, slope t, t - ${literal(0.8/scale)} * slope t]`;
  const energy=(t:number)=>a-d*Math.cos(t)+b*Math.sin(t);
  const shift=d*Math.sin(angle)+b*Math.cos(angle);
  return {source,energy,shift,exact,scale,d,b};
}

export function readResult(value:string,angle:number,model:ReturnType<typeof experiment>) {
  const [energy,slope,next]=JSON.parse(value);
  // Compare full precision results before using the next angle.
  if(![energy,slope,next].every(Number.isFinite)||
     Math.abs(energy-model.energy(angle))>1e-11||Math.abs(slope-model.shift)>1e-11||
     Math.abs(next-(angle-0.8*model.shift/model.scale))>1e-11)
    throw Error('Bagl and the independent analytic calculation disagree. Stopped.');
  return {energy,slope,next} as {energy:number;slope:number;next:number};
}

// In the odd sector ZZ=-1, Z1=-Z0 and YY=XX. Two independent bases suffice.
export function uncertainty(row:number[],angle:number,shots:number) {
  const {d,b}=experiment(angle,row);
  const z=Math.abs(d*Math.sin(angle)), x=Math.abs(b*Math.cos(angle));
  function split(fraction:number) {
    const nz=Math.max(1,Math.min(shots-1,Math.round(shots*fraction)));
    return {nz,nx:shots-nz,se:1000*Math.sqrt(z*z/nz+x*x/(shots-nz))};
  }
  return [split(0.5),split(d/(d+b)),split(z+x ? z/(z+x) : 0.5)];
}
