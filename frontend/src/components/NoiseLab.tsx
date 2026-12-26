import {useEffect,useMemo,useState} from 'react';
import rows from './hydrogen.json';
import {playground,runBagl} from './bagl';
import {simulate,program,qasm} from './noise';

type Run=ReturnType<typeof simulate>;
function save(name:string,text:string){
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([text],{type:name.endsWith('csv')?'text/csv':'text/plain'}));
  link.download=name;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),5000);
}

function Distribution({stats}:{stats:Run['stats']}){
  const lo=Math.min(-2,...stats.map(s=>s.low)),hi=Math.max(2,...stats.map(s=>s.high));
  const unit=Math.ceil((hi-lo)/20)*5;
  const min=Math.floor(lo/unit)*unit,max=Math.ceil(hi/unit)*unit;
  const x=(v:number)=>24+396*(v-min)/(max-min);
  return <svg viewBox="0 0 448 270" role="img" aria-label="Central 90 percent of energy errors in millihartree. Dots show mean errors.">
    <line x1={x(0)} x2={x(0)} y1="6" y2="232" stroke="#a59caf" strokeDasharray="3 5"/>
    {stats.map((s,i)=><g key={s.name} transform={`translate(0 ${74*i})`}>
      <text x="24" y="24">{s.name}</text>
      <text x="420" y="24" textAnchor="end">{s.bias>0?'+':''}{s.bias.toFixed(1)} mHa</text>
      <line x1="24" x2="420" y1="48" y2="48" stroke="#51495d"/>
      <line x1={x(s.low)} x2={x(s.high)} y1="48" y2="48" stroke={['#b3a1d7','#ece5da','#ff995e'][i]} strokeWidth="9" strokeLinecap="round"/>
      <circle cx={x(s.bias)} cy="48" r="5" fill="#241f30" stroke="white" strokeWidth="2"/>
    </g>)}
    {Array.from({length:Math.round((max-min)/unit)+1},(_,i)=>min+i*unit).map(v=>
      <text key={v} x={x(v)} y="251" textAnchor="middle">{v}</text>)}
  </svg>;
}

export function NoiseLab(){
  const [index,setIndex]=useState(26),[bit,setBit]=useState(6),[phase,setPhase]=useState(8);
  const [assumed,setAssumed]=useState<number|null>(null),[shots,setShots]=useState(2000),[seed,setSeed]=useState(3155);
  const row=rows[index], calibration=assumed??phase;
  const sources=useMemo(()=>[false,true].map(b=>program(row,bit/100,phase/100,b)),[row,bit,phase]);
  const [basis,setBasis]=useState<{sources:string[];probs?:number[][];error?:string}>();
  useEffect(()=>{
    const controller=new AbortController();
    const timer=setTimeout(()=>{
      Promise.all(sources.map(async s=>JSON.parse(await runBagl(s,controller.signal))))
        .then(probs=>{if(!controller.signal.aborted)setBasis({sources,probs});})
        .catch(e=>{if(!controller.signal.aborted)setBasis({sources,error:e.message});});
    },75);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[sources]);
  const {run,error}=useMemo(()=>{
    if(basis?.sources!==sources||!basis.probs)return {error:basis?.sources===sources?basis.error:undefined};
    try{
      return {run:simulate(row,{bit:bit/100,phase:phase/100,calibration:calibration/100,shots,seed},basis.probs[0],basis.probs[1])};
    }catch(e){return {error:String(e)};}
  },[row,basis,sources,bit,phase,calibration,shots,seed]);
  function exportTrials(){
    if(!run)return;
    const header='angstrom,pX,pZ,assumed_pZ,shots,seed,trial,exact_Ha,z00,z01,z10,z11,b00,b01,b10,b11,kept,raw_Ha,odd_Ha,corrected_Ha';
    save('hydrogen-'+seed+'.csv',[header,...run.trials.map((t,i)=>[row[0],bit/100,phase/100,calibration/100,shots,seed,i+1,run.exact,...t.computational,...t.joint,t.kept,...t.values].join(','))].join('\n'));
  }
  const slider=(label:string,value:number,set:(n:number)=>void,max:number,display:string,step=1,min=0)=>
    <label>{label}<strong>{display}</strong><input type="range" aria-label={label} aria-valuetext={display} min={min} max={max} step={step} value={value} onChange={e=>set(+e.target.value)}/></label>;
  return <main className="h2lab noise">
    <div className="instrument"><div className="h2top">
      <section><h2>Which errors survive?</h2>
        <p>Hydrogen’s two qubits should disagree when measured in the computational basis. A bit flip spoils that pattern. A phase flip leaves it intact.</p>
        {slider('Bond length',index,setIndex,rows.length-1,row[0].toFixed(2)+' Å')}
        {slider('Bit flip (X)',bit,setBit,25,bit+'%')}
        {slider('Phase flip (Z)',phase,setPhase,25,phase+'%')}
      </section>
      <figure>{run?<Distribution stats={run.stats}/>:<div role="status">{error||'Running Bagl…'}</div>}
        <figcaption>Energy error in millihartree over 500 simulated trials<br/>Dots mark the mean. Bars span the central 90% of trials.</figcaption>
      </figure>
    </div></div>
    <div className="h2body">
      <section><h3>Same shots, three estimates</h3>
        {slider('Shots per trial',shots,setShots,10000,shots.toLocaleString('en-US'),200,200)}
        <table><thead><tr><th>Method</th><th>Kept</th><th>Bias</th><th>RMSE</th></tr></thead>
          <tbody>{run?.stats.map((s,i)=><tr key={s.name}><td>{s.name}</td><td>{i?(100*run.retained).toFixed(1)+'%':'100%'}</td><td>{s.bias.toFixed(1)}</td><td>{s.rmse.toFixed(1)}</td></tr>)}</tbody></table>
        <p>Bias measures the average signed error. Root mean square error (RMSE) also counts the scatter. Both use mHa relative to the exact model energy{run?' of '+run.exact.toFixed(5)+' Ha':''}.</p>
        <button onClick={()=>setSeed(seed+1)}>Resample</button> <button disabled={!run} onClick={exportTrials}>Download counts (CSV)</button>
        <p>Seed {seed}. Half the shots measure in each basis.</p>
      </section>
      <section><h3>What if the calibration drifts?</h3>
        {slider('Assumed phase flip rate',calibration,setAssumed,25,calibration+'%')}
        <button onClick={()=>setAssumed(20)}>Assume 20%</button> <button onClick={()=>setAssumed(null)}>Track actual rate</button>
        <p>Parity filtering rejects bit flips. To undo phase damping we divide the measured XX and YY correlations by { (1-2*calibration/100).toFixed(2) }. That also amplifies sampling noise.</p>
        <p aria-live="polite">{run&&<>With unlimited shots, the corrected estimate would still have a signed error of {Math.abs(run.stats[2].limit)<.05?'0.0':run.stats[2].limit.toFixed(1)} mHa.</>}</p>
        <details><summary>Model and measurement circuits</summary>
          <p>We fix the angle at the analytic minimum of the odd sector of the <a href="https://doi.org/10.1103/PhysRevX.6.031007">two-qubit H₂ model</a>. Bagl mixes four branches after preparation. X and Z occur independently on qubit zero. All other gates and readout are ideal.</p>
          <p>The Bell circuit measures XX and ZZ together, giving YY = −XX × ZZ. We keep ZZ = −1 in both bases. Calibration is supplied separately and costs no shots in this model.</p>
          {sources.map((s,i)=><p className="basis-actions" key={i}><b>{i?'Bell':'Computational'}</b><a href={playground(s)}>Open in Bagl</a><button onClick={()=>save(i?'bell.qasm':'z.qasm',qasm(row,!!i))}>Ideal QASM</button></p>)}
        </details>
      </section>
    </div>
  </main>;
}
