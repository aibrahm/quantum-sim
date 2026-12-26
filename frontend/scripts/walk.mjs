import {plan,courses,options,overlaps} from '../src/components/planner.ts';
import {step,phase,searchWalk,baglWalk} from '../src/components/walk.ts';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({console,TextEncoder,TextDecoder,performance});
ctx.self=ctx;
vm.runInContext(readFileSync(new URL('../public/bagl-runtime/bagl.js',import.meta.url),'utf8'),ctx);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,[a,b].join(' vs '));
const settings={ids:[8,12,11,1],early:0,off:0,gap:1440};
const sample=plan(settings);
const run=searchWalk(sample.tree);
const src=baglWalk(sample.tree,run.root.height,run.root.M);
const result=ctx.bagl.run(src);
console.log(sample.tree.length,run,result.value,result.error);
assert.ok(result.ok);
near(Number(result.value),run.root.probability);
import {lateFailure} from '../src/components/walk.ts';
assert.equal(sample.answers.length,4);
assert.equal(run.answer,sample.answers[0]);
assert.equal(courses.length,19);
for(const course of courses)for(const choice of options(course)){
  for(const [i,a] of choice.meetings.entries()){
    assert.ok(a.day<5&&a.start>=510&&a.end<=1170);
    assert.ok(a.dates.every(d=>(new Date(d).getUTCDay()-1)===a.day));
    assert.ok(!choice.meetings.slice(i+1).some(b=>overlaps(a,b)));
  }
}
// Independent enumeration of the Cartesian product, with conflicts checked
// on individual calendar dates rather than by merging weekly intervals.
function brute(s){
  const rows=s.ids.reduce((list,i)=>list.flatMap(row=>options(courses[i]).map(o=>[...row,o])),[[]]);
  return rows.filter(row=>{
    const slots=new Map();
    for(const c of row)for(const m of c.meetings){
      if(m.start<s.early||s.off&(1<<m.day))return false;
      for(const d of m.dates){
        if(!slots.has(d))slots.set(d,[]);
        slots.get(d).push(m);
      }
    }
    for(const list of slots.values()){
      list.sort((a,b)=>a.start-b.start);
      for(let i=1;i<list.length;i++){
        const gap=list[i].start-list[i-1].end;
        if(gap<0||gap>s.gap)return false;
      }
    }
    return true;
  });
}
let count=0,sat=0;
function verify(s){
  const {tree,answers}=plan(s);
  const key=row=>row.map(o=>o.code+o.section).sort().join();
  assert.deepEqual(answers.map(i=>key(tree[i].path)).sort(),brute(s).map(key).sort());
  const v=Float64Array.from(tree,(_,i)=>Math.sin(2*i+1));
  const norm=()=>v.reduce((a,b)=>a+b*b,0);
  const before=norm();
  step(tree,s.ids.length,v);
  near(before,norm());
  const {root,answer}=searchWalk(tree);
  assert.ok(answers.length?answer!==null&&answers.includes(answer):answer===null);
  assert.ok(answers.length?root.probability>=.5-1e-9:root.probability<.25);
  count++;sat+=Number(answers.length>0);
}
function enumerate(ids,start){
  if(ids.length)verify({...settings,ids});
  if(ids.length<4)for(let i=start;i<courses.length;i++)enumerate([...ids,i],i+1);
}
enumerate([],0);
for(let off=0;off<32;off++)for(const early of [0,570,630])for(const gap of [60,180,1440])
  verify({...settings,early,gap,off});
console.log({count,sat});
for(let n=3;n<=12;n++){
  const tree=lateFailure(n),{M,probability}=phase(tree);
  assert.ok(probability<.25);
  console.log([n,tree.length,M-1,256*(M-1),probability].join(','));
}
