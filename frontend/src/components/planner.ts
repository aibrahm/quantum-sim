import snapshot from './winter.json' with {type:'json'};
export type Meeting={day:number;start:number;end:number;dates:string[]};
type Course={credits:number;requirements:string;code:string;name:string;url:string;sections:Record<string,Meeting[]>};
export type Choice={code:string;section:string;meetings:Meeting[]};
export type Vertex={children:number[];depth:number;marked:boolean;path:Choice[]};
export const courses=snapshot as Course[];
export type Settings={ids:number[];early:number;off:number;gap:number};
export function options(course:Course):Choice[]{
  const groups=Object.keys(course.sections);
  return groups.filter(key=>key.length===1).flatMap(base=>{
    const labs=groups.filter(key=>key.startsWith(base)&&key!==base);
    return (labs.length?labs:['']).map(lab=>({code:course.code,section:lab||base,
      meetings:[...course.sections[base],...(course.sections[lab]||[])]}));
  });
}
export function gapMinutes(meetings:Meeting[]){
  const dates=new Map<string,Meeting[]>();
  for(const m of meetings)for(const day of m.dates){
    if(!dates.has(day))dates.set(day,[]);
    dates.get(day)!.push(m);
  }
  let worst=0;
  for(const list of dates.values()){
    list.sort((a,b)=>a.start-b.start);
    for(let i=1;i<list.length;i++)worst=Math.max(worst,list[i].start-list[i-1].end);
  }
  return worst;
}
export function overlaps(a:Meeting,b:Meeting){
  return a.day===b.day&&a.start<b.end&&b.start<a.end&&a.dates.some(d=>b.dates.includes(d));
}
export function plan({ids,early,off,gap}:Settings){
  const domains=ids.map(i=>options(courses[i])).sort((a,b)=>a.length-b.length);
  const tree:Vertex[]=[],answers:number[]=[];
  function visit(path:Choice[],legal:boolean){
    const depth=path.length,index=tree.length;
    const node:Vertex={depth,path,children:[],marked:false};
    tree.push(node);
    if(!legal)return index;
    if(depth===domains.length){
      // A later class can fill an existing gap. Only prune on gaps at a complete leaf.
      if(gapMinutes(path.flatMap(p=>p.meetings))<=gap){node.marked=true;answers.push(index);}
    }else{
      const used=path.flatMap(p=>p.meetings);
      for(const option of domains[depth]){
        const ok=option.meetings.every(m=>m.start>=early&&!(off&(1<<m.day))&&!used.some(other=>overlaps(m,other)));
        node.children.push(visit([...path,option],ok));
      }
    }
    return index;
  }
  visit([],true);
  return {tree,answers,space:domains.reduce((n,d)=>n*d.length,1)};
}
export const defaults:Settings={ids:[8,12,11,1],early:0,off:0,gap:1440};
export function fromQuery(query:string):Settings{
  const q=new URLSearchParams(query);
  const ids=(q.get('ids')||'').split(',').filter(Boolean).map(Number);
  const early=Number(q.get('early')),off=Number(q.get('off')),gap=Number(q.get('gap'));
  return {ids:ids.length&&ids.length<=6&&new Set(ids).size===ids.length&&ids.every(i=>Number.isInteger(i)&&courses[i])?ids:defaults.ids,
    early:[510,570,630,690,750].includes(early)?early:0,
    off:Number.isInteger(off)&&off>=0&&off<32?off:0,gap:[30,60,120,180].includes(gap)?gap:1440};
}
export function query(s:Settings){return '?ids='+s.ids.join(',')+'&early='+s.early+'&off='+s.off+'&gap='+s.gap;}
