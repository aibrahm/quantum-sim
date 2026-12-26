// Exam A is fixed to the morning to break the global slot symmetry.
export const pairs = ['AB','BC','CD','DE','EF','AC'];
export const exams = 'ABCDEF';
export const candidates = Array.from({length:32},(_,i)=>i);
export const slot = (id:number,i:number)=>((id<<1)>>i)&1;
const edges = (mask:number)=>pairs.filter((_,i)=>mask&(1<<i))
  .map(pair=>[exams.indexOf(pair[0]),exams.indexOf(pair[1])]);

export function analyse(mask:number) {
  const graph=edges(mask);
  const valid=candidates.filter(id=>graph.every(([a,b])=>slot(id,a)!==slot(id,b)));
  // Independent linear-time two-colouring baseline, including disconnected components.
  const adj=Array.from(exams,()=>[] as number[]);
  graph.forEach(([a,b])=>{adj[a].push(b);adj[b].push(a);});
  const colours:number[]=Array(6).fill(-1);
  let checks=0;
  for(let i=0;i<6;i++){
    if(colours[i]!==-1) continue;
    const queue=[i];
    colours[i]=0;
    for(const v of queue)for(const w of adj[v]){
      checks++;
      if(colours[w]===colours[v])return {valid,checks,solution:null};
      if(colours[w]===-1){colours[w]=1-colours[v];queue.push(w);}
    }
  }
  return {valid,checks,solution:colours.reduce((n,c,i)=>n+(c<<i),0)>>1};
}

export function chances(count:number,k:number){
  const angle=Math.asin(Math.sqrt(count/32));
  let miss=1;
  for(let j=0;j<k;j++)miss*=Math.max(0,32-count-j)/(32-j);
  return {quantum:Math.sin((2*k+1)*angle)**2,random:1-miss};
}

// AND of m parity constraints as a signed sum of XORs, modulo global phase.
// Combine equal masks before synthesis. No lookup table of solutions is used.
function polynomial(masks:number[]){
  const angles=candidates.map(()=>0);
  for(let s=1;s<2**masks.length;s++){
    let parity=0,sign=-1;
    masks.forEach((m,i)=>{if(s&(1<<i)){parity^=m;sign=-sign;}});
    angles[parity]+=sign*Math.PI/2**(masks.length-1);
  }
  return angles;
}
export function compileSearch(mask:number,k:number){
  const wires=[0,1,2,3,4];
  const constraints=edges(mask).map(([a,b])=>((1<<a)|(1<<b))>>1);
  const oracle=polynomial(constraints),reflection=polynomial(wires.map(i=>1<<i));
  const lines=['// Morning = 0. Wires 0 through 4 represent B through F.',
    '// Conflicts: '+pairs.filter((_,i)=>mask&(1<<i)).join(', '),'let r0 = qreg(5) in'];
  let gates=0,cx=0;
  let expr='r0';
  function flush(){
    if(expr==='r'+gates)return;
    lines.push('let r'+gates+' = '+expr+' in');
    expr='r'+gates;
  }
  function emit(op:string,args:string){
    expr='q'+op+'('+expr+', '+args+')';
    gates++;
    if(gates%10===0)flush();
    if(op==='cx')cx++;
  }
  function layer(op:string){wires.forEach(i=>emit(op,String(i)));}
  // Visit parities in Gray order so adjacent rotations reuse the computed XOR.
  function diagonal(angles:number[]){
    for(const target of wires){
      let previous=0;
      function change(next:number){
        for(let j=0;j<target;j++)if((previous^next)&(1<<j))emit('cx',j+', '+target);
        previous=next;
      }
      for(let j=0;j<1<<target;j++){
        const gray=j^(j>>1),angle=angles[(1<<target)|gray];
        if(Math.abs(angle)<1e-12)continue;
        change(gray);
        emit('rz',target+', '+angle.toFixed(16));
      }
      change(0);
    }
  }
  layer('h');
  for(let i=0;i<k;i++){
    flush();
    lines.push('// Conflict oracle');
    diagonal(oracle);
    flush();
    lines.push('// Reflection about the uniform state, up to global phase');
    layer('h');layer('x');diagonal(reflection);layer('x');layer('h');
  }
  flush();
  return {source:lines.join('\n')+'\nqprobs(r'+gates+')',gates,cx};
}

// The playground prints a scalar. Only the final audit uses an enumerated vector.
export function auditSource(source:string,valid:number[]){
  const indicator=candidates.map(id=>valid.includes(id)?'1.0':'0.0').join(', ');
  return source.replace(/qprobs\(r\d+\)$/,p=>
    '// Audit after simulation: sum probabilities over all valid outputs.\n'+
    'let probabilities = '+p+' in\ndot(probabilities, ['+indicator+'])');
}
