import {writeFileSync} from 'node:fs';
import {plan,defaults} from '../src/components/planner.ts';
import {phase,lateFailure,baglWalk} from '../src/components/walk.ts';
const rows=Array.from({length:10},(_,i)=>{
  const tree=lateFailure(i+3),{M,probability}=phase(tree);
  return {size:tree.length,M,probability};
});
writeFileSync('src/components/stress.json',JSON.stringify(rows,null,2)+'\n');
const {tree}=plan(defaults),{height,M}=phase(tree);
writeFileSync('winter.bagl',baglWalk(tree,height,M)+'\n');
