import {useEffect,useState} from 'react';
import rows from './hydrogen.json';
import {experiment,readResult,uncertainty} from './hydrogen';
import {playground,runBagl} from './bagl';

const xs=(i:number)=>46+474*i/(rows.length-1);
const ys=(e:number)=>22+182*(.25-e)/1.45;
const curve=(exact:boolean)=>rows.map((r,i)=>{
  const m=experiment(0,r);
  return xs(i)+','+ys(exact?m.exact:m.energy(0));
}).join(' ');
const hf=curve(false), ref=curve(true);
const names=['Equal','By coefficient','By variance'];

export function Hydrogen(){
  const [index,select]=useState(11);
  const [angles,setAngles]=useState([0]);
  const [shots,budget]=useState(2000);
  const [auto,play]=useState(false);
  const [error,fail]=useState('');
  const [result,show]=useState<{next:number;slope:number;energy:number}|null>(null);
  const row=rows[index],angle=angles[angles.length-1], model=experiment(angle,row);
  const {source,exact}=model;
  const done=result!==null && Math.abs(result.slope)<1e-8;
  const step=angles.length-1;
  function reset(i:number){
    play(false); select(i);setAngles([0]);fail('');show(null);
  }
  function advance(next:number){
    show(null);
    setAngles(prev=>[...prev,next]);
  }
  useEffect(()=>{
    const ctl=new AbortController();
    runBagl(source,ctl.signal).then(raw=>{
      if(ctl.signal.aborted) return;
      const reading=readResult(raw,angle,experiment(angle,rows[index]));
      show(reading);
      if(Math.abs(reading.slope)<1e-8) play(false);
    }).catch(e=>{if(!ctl.signal.aborted){fail(e.message);play(false);}});
    return ()=>ctl.abort();
  },[source,index,angle,angles]);
  useEffect(()=>{
    if(!auto || !result || done) return;
    if(step>=32){play(false);fail('Iteration limit reached.');return;}
    const timer=setTimeout(()=>advance(result.next),225);
    return ()=>clearTimeout(timer);
  },[auto,result,done,step]);
  return <main className="h2lab">
    <div className="instrument"><div className="h2top">
      <div>
        <h2>Hydrogen, two qubits</h2>
        <p>Change the distance between the nuclei. Minimise the energy of the molecule with a circuit written in Bagl.</p>
        <label>Bond length <strong>{row[0].toFixed(2)} Å</strong>
          <input type="range" min="0" max={rows.length-1} value={index} onChange={e=>reset(+e.target.value)}/>
        </label>
        <div className="controls">
          <button className="btn-primary" disabled={done||!!error} onClick={()=>play(!auto)}>{done?'Converged':auto?'Pause':'Optimise'}</button>
          <button disabled={auto||!result||done||!!error} onClick={()=>result && advance(result.next)}>Step</button>
          <button onClick={()=>reset(index)}>Reset</button>
        </div>
        {error && <p role="alert">{error}</p>}
      </div>
      <figure>
        <svg viewBox="0 0 542 246" role="img" aria-label="Hydrogen energy in hartree against bond length in angstroms">
          {[0,-.5,-1].map(e=><g key={e}><text x="35" y={ys(e)+5} textAnchor="end">{e}</text><path d={'M46 '+ys(e)+'H520'} stroke="#50495e"/></g>)}
          {[0,11,26,41,53].map(i=><text key={i} x={xs(i)} y="232" textAnchor="middle">{rows[i][0].toFixed(2)}</text>)}
          <polyline points={hf} fill="none" stroke="#c2b7d8" strokeWidth="2" strokeDasharray="5 5"/>
          <polyline points={ref} fill="none" stroke="#ff995e" strokeWidth="2.6"/>
          <path d={'M'+xs(index)+' 12V209'} stroke="#fff" opacity=".4"/>
          {angles.map((v,i)=><circle key={i} cx={xs(index)} cy={ys(model.energy(v))} r={i===step?5:2.5} fill="white" opacity={i===step?1:.5}/>)}
        </svg>
        <figcaption>Energy (Ha) versus distance (Å)　<span>— Exact</span>　┄ Hartree–Fock　● Circuit</figcaption>
      </figure>
    </div></div>
    <div className="h2body">
      <section><h3>Step {step} <span className="angle-value">θ = {angle.toFixed(5)} rad</span></h3>
        <dl>{[['Bagl energy',result?result.energy.toFixed(6)+' Ha':'…'],['Exact ground energy',exact.toFixed(6)+' Ha'],['Energy error',result?(Math.abs(result.energy-exact)*1000).toFixed(4)+' mHa':'…'],['Parameter-shift derivative',result?result.slope.toPrecision(4):'…']].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <p>X on q0 prepares |01⟩. A Y rotation on q1 followed by CX from q1 to q0 mixes |01⟩ and |10⟩. Bagl evaluates six Hamiltonian terms and shifts θ by ±π/2 to compute the derivative.</p>
        <details><summary>Inspect the Bagl program</summary><pre>{source}</pre></details>
        <a href={playground(source)} target="_blank" rel="noreferrer">Run this step in Bagl</a>
      </section>
      <section><h3>How should we spend the shots?</h3>
        <label>Measurement budget <strong>{shots.toLocaleString('en-US')}</strong>
          <input type="range" min="200" max="10000" step="200" value={shots} onChange={e=>budget(+e.target.value)}/>
        </label>
        <table><thead><tr><th>Allocation</th><th>Z</th><th>X</th><th>SE (mHa)</th></tr></thead>
          <tbody>{uncertainty(row,angle,shots).map(({nz,nx,se},i)=><tr key={i}><td>{names[i]}</td><td>{nz}</td><td>{nx}</td><td>{se.toFixed(3)}</td></tr>)}</tbody>
        </table>
        <p>Predicted standard error for independent measurements of this state. The variance rule uses ideal probabilities and reserves at least one shot per basis. The optimiser uses exact expectations.</p>
        <p>Model coefficients from <a href="https://arxiv.org/abs/1512.06860" target="_blank" rel="noreferrer">O’Malley et al. (2016), Table I</a>. The curves connect 54 tabulated geometries. No hardware data are plotted.</p>
      </section>
    </div>
  </main>;
}
