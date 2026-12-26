import {useEffect,useMemo,useState} from 'react';
import {auditSource,analyse,candidates,chances,compileSearch,exams,pairs,slot} from './search';
import {playground,runBagl} from './bagl';

const percent=(v:number)=>(100*v).toFixed(2)+'%';
function initialMask(){
  const s=new URLSearchParams(location.search).get('mask');
  return s&&/^\d+$/.test(s)&&+s<64?+s:31;
}
export function SearchLab(){
  const [mask,setMask]=useState(initialMask),[k,setK]=useState(4);
  const {valid,solution,checks}=useMemo(()=>analyse(mask),[mask]);
  const circuit=useMemo(()=>compileSearch(mask,k),[mask,k]);
  const [result,setResult]=useState<{source:string;success?:number;error?:string}>();
  useEffect(()=>{
    const controller=new AbortController();
    const source=circuit.source;
    runBagl(source,controller.signal).then(raw=>{
      const p=JSON.parse(raw);
      const success=valid.reduce((s,id)=>s+p[id],0);
      if(p.length!==32||!Number.isFinite(success)||Math.abs(success-chances(valid.length,k).quantum)>1e-8)
        throw Error('Circuit disagrees with theory.');
      if(!controller.signal.aborted)setResult({source,success});
    }).catch(e=>{if(!controller.signal.aborted)setResult({source,error:e.message});});
    return ()=>controller.abort();
  },[circuit,k,valid]);
  const current=result?.source===circuit.source?result:undefined;
  const list=(s:number)=>Array.from(exams).filter((_,i)=>solution!==null&&slot(solution,i)===s).join(', ')||'None';
  const points=candidates.slice(0,7);
  const x=(i:number)=>51+58*i,y=(p:number)=>208-176*p;
  const probability=(i:number,quantum:boolean)=>quantum?chances(valid.length,i).quantum:chances(valid.length,i+1).random;
  const offline=location.pathname.endsWith('.html')&&!location.pathname.startsWith('/quantum/');
  return <main className="h2lab noise schedule">
    <div className="instrument"><div className="h2top">
      <section><h2>Six exams, two slots</h2>
        <p>Can you fit every exam into one day? A starts in the morning. Select pairs that share students and must sit at different times.</p>
        <div className="conflicts">{pairs.map((pair,i)=><button key={pair} aria-pressed={!!(mask&(1<<i))} onClick={()=>{
          const next=mask^(1<<i);
          setMask(next);
          if(!offline)history.replaceState(null,'','?mask='+next+'#search');
        }}>{pair.split('').join('–')}</button>)}</div>
        <label>Grover iterations<strong>{k}</strong><input aria-label="Grover iterations" type="range" min="0" max="6" value={k} onChange={e=>setK(+e.target.value)}/></label>
        <p aria-live="polite">Chance of a valid timetable<strong>{current?.success!==undefined?percent(current.success):current?.error||'Running…'}</strong></p>
      </section>
      <figure>
        <svg viewBox="0 0 432 262" role="img" aria-label="Chance of finding a valid schedule by number of Grover iterations, compared with random search">
          {[0,.5,1].map(p=><g key={p}><text x="42" y={y(p)+5} textAnchor="end">{100*p}%</text><path d={`M51 ${y(p)}h348`} stroke="#534b60"/></g>)}
          <path d={`M${x(k)} 20v197`} stroke="#aba3b4" strokeDasharray="3 4"/>
          {[false,true].map(q=><g key={String(q)} fill={q?'#ff995e':'#bab0e8'}>
            <polyline points={points.map(i=>x(i)+','+y(probability(i,q))).join(' ')} stroke="currentColor" color={q?'#ff995e':'#bab0e8'} strokeWidth="2.5" fill="none"/>
            {points.map(i=><circle key={i} cx={x(i)} cy={y(probability(i,q))} r={k===i?6:3.5}><title>{percent(probability(i,q))}</title></circle>)}
          </g>)}
          {points.map(i=><text key={i} x={x(i)} y="235" textAnchor="middle">{i}</text>)}
        </svg>
        <figcaption><span>Grover</span> and <span style={{color:'#bab0e8'}}>random search</span> by iteration</figcaption>
      </figure>
    </div></div>
    <div className="h2body">
      <section><h3>{valid.length} of 32 timetables work</h3>
        {solution===null?<p>A, B and C all conflict. Two slots cannot cover a triangle. More iterations won’t help.</p>:<dl><div><dt>Morning</dt><dd>{list(0)}</dd></div><div><dt>Afternoon</dt><dd>{list(1)}</dd></div></dl>}
        <p>A classical graph traversal {solution===null?'found the contradiction':'found this example'} in {checks} neighbour checks. Each conflict forces the other exam into the opposite slot.</p>
        {!offline&&<a href={'/csp-solver/visualize.html?mask='+mask+'#timetable'}>Solve this with CSP Solver →</a>}
        <p>Try adding A–C to the original chain, or remove E–F and watch the best stopping point move.</p>
      </section>
      <section><h3>What gets faster?</h3>
        <p>Grover uses {k} coherent checks and one final verification. With {k+1} distinct guesses, random search succeeds {percent(probability(k,false))} of the time. Both treat the timetable rules as a yes-or-no test.</p>
        <p>The graph solver can read the rules directly. It scales linearly here. A quantum query advantage alone tells us little about elapsed time.</p>
        <p>Bagl simulates {circuit.gates} gates on five qubits, including {circuit.cx} controlled X gates. The curves show theory. The percentage above comes from the simulated circuit.</p>
        {offline?<details><summary>Bagl program</summary><pre>{auditSource(circuit.source,valid)}</pre></details>:<a href={playground(auditSource(circuit.source,valid))}>Inspect the circuit in Bagl →</a>}
        <p><a href="https://arxiv.org/abs/quant-ph/0005055">Brassard et al. on amplitude amplification</a></p>
      </section>
    </div>
  </main>;
}
