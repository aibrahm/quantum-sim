// Montanaro (arXiv:1509.02374), Algorithm 2 and §2.2 subtree search.
// A basis state represents a vertex, not a complete assignment.
export type Node={depth:number;children:number[];marked:boolean};
export function subtree(tree:Node[],root:number){
  const order=[root], nodes:Node[]=[];
  for(const i of order){
    const v=tree[i];
    nodes.push({depth:v.depth-tree[root].depth,marked:v.marked,
      children:v.children.map(child=>order.push(child)-1)});
  }
  return nodes;
}

export function step(tree:Node[],height:number,v:Float64Array){
  // Even stars first, then odd. The odd reflection fixes the root.
  for(let parity=0;parity<2;parity++){
    for(let i=0;i<tree.length;i++){
      const node=tree[i];
      if(node.marked||node.depth%2!==parity)continue;
      const w=i===0?Math.sqrt(height):1;
      let dot=v[i];
      for(const j of node.children)dot+=w*v[j];
      const scale=2*dot/(1+node.children.length*w*w);
      v[i]-=scale;
      for(const j of node.children)v[j]-=scale*w;
    }
  }
}

// The zero-frequency Fourier bin of phase estimation equals the vector mean
// of U^t|root> over 0 <= t < M. Its squared norm gives the exact probability.
export function phase(tree:Node[]){
  const height=Math.max(1,...tree.map(v=>v.depth));
  const M=2**Math.ceil(Math.log2(8*Math.sqrt(tree.length*height)));
  const v=new Float64Array(tree.length),sum=v.slice();
  v[0]=1;
  for(let t=0;t<M;t++){
    for(let i=0;i<v.length;i++)sum[i]+=v[i];
    if(t<M-1)step(tree,height,v);
  }
  const probability=Math.min(1,sum.reduce((s,x)=>s+x*x,0)/(M*M));
  return {probability,M,height};
}
export function searchWalk(tree:Node[],seed=3155){
  const rounds=256;
  let calls=0,steps=0;
  function detect(i:number){
    const {probability,M,height}=phase(subtree(tree,i));
    let hits=0;
    for(let r=0;r<rounds;r++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      if(seed/4294967296<probability)hits++;
    }
    calls++;
    steps+=(M-1)*rounds;
    return {probability,M,height,hits,yes:hits>=3*rounds/8};
  }
  const root=detect(0);
  let answer:number|null=root.yes?0:null;
  while(answer!==null&&!tree[answer].marked){
    const node:Node=tree[answer];
    answer=null;
    for(const child of node.children){
      if(tree[child].marked||(tree[child].children.length&&detect(child).yes)){
        answer=child;break;
      }
    }
  }
  return {root,answer,steps,calls,rounds};
}

// Independent dense Bagl execution of the zero bin via repeated doubling.
// S(2m) = (S(m) + U^m S(m))/2, where S is the mean state.
export function baglWalk(tree:Node[],height:number,M:number){
  const columns=tree.map((_,i)=>{
    const v=new Float64Array(tree.length);v[i]=1;step(tree,height,v);return v;
  });
  const rows=tree.map((_,j)=>'['+columns.map(col=>col[j].toFixed(15)).join(', ')+']');
  let s='// Winter 2027. U = RB RA. Each row represents a partial timetable.\nlet u0 = [\n'+rows.join(',\n')+'\n] in\n';
  s+='let v0 = ['+tree.map((_,i)=>i?'0.0':'1.0').join(', ')+'] in\n';
  const L=Math.log2(M);
  for(let i=0;i<L;i++){
    s+='let v'+(i+1)+' = (v'+i+' + dot(u'+i+', v'+i+')) * 0.5 in\n';
    if(i<L-1)s+='let u'+(i+1)+' = dot(u'+i+', u'+i+') in\n';
  }
  return s+'dot(v'+L+', v'+L+')';
}

// Synthetic stress test. Each course has two slots on a separate day.
// Both options of the final course clash with a fixed commitment.
export function lateFailure(n:number):Node[]{
  const tree:Node[]=[];
  function add(depth:number){
    const i=tree.length;
    tree.push({depth,children:[],marked:false});
    if(depth<n)tree[i].children=[add(depth+1),add(depth+1)];
    return i;
  }
  add(0);return tree;
}
