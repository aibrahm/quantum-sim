import { useEffect, useState } from 'react';
import { parseCircuit } from './qasm';
import { useCircuitStore } from '../stores/circuitStore';
import {compileCircuit, playground, runBagl} from './bagl';
import { Picker } from './Picker';

// All gates in the browser palette have real matrices. Bit zero is the rightmost bit.
function circuitState({ nQubits, operations }: ReturnType<typeof useCircuitStore.getState>) {
  const amplitudes: number[] = Array(2 ** nQubits).fill(0);
  amplitudes[0] = 1;
  for (const { gate } of operations) {
    if (!gate || !['H', 'X', 'Z', 'CX'].includes(gate.gate_name)) throw new Error('Unsupported browser gate');
    const [first, second] = gate.qubits;
    const mask = 1 << (second ?? first);
    for (let zero = 0; zero < amplitudes.length; zero++) {
      if (zero & mask || (second !== undefined && !(zero & (1 << first)))) continue;
      const one = zero | mask;
      const a = amplitudes[zero], b = amplitudes[one];
      if (gate.gate_name === 'H') {
        amplitudes[zero] = (a + b) * Math.SQRT1_2;
        amplitudes[one] = (a - b) * Math.SQRT1_2;
      } else if (gate.gate_name === 'Z') {
        amplitudes[one] = -b;
      } else {
        amplitudes[zero] = b;
        amplitudes[one] = a;
      }
    }
  }
  const probabilities = amplitudes.map(a => a * a);
  return { nQubits, amplitudes, probabilities };
}

export function Prediction() {
  const state = useCircuitStore();
  const {operations, nQubits, setResult} = state;
  const [cursor, seek] = useState<number|null>(null);
  const [noise, setNoise] = useState(0);
  const [message, report] = useState('');
  const [draft, edit] = useState<string|null>(null);
  const step = cursor ?? operations.length;
  const {probabilities, amplitudes} = circuitState({...state,operations:operations.slice(0,step)});
  // Independent classical readout flips, applied after the ideal evolution.
  const observed = probabilities.slice();
  for (let mask=1; mask<observed.length; mask*=2) {
    for(let i=0;i<observed.length;i++) if (!(i & mask)){
      const shift=(observed[i]-observed[i|mask])*noise/100;
      observed[i]-=shift;
      observed[i|mask]+=shift;
    }
  }
  const qasm = ['OPENQASM 2.0;', 'include "qelib1.inc";', 'qreg q['+nQubits+'];',
    ...operations.map(({gate:g})=>g!.gate_name.toLowerCase()+' '+g!.qubits.map(q=>'q['+q+']').join(',')+';')].join('\n');
  function load(text:string){
    try {
      const {n,gates}=parseCircuit(text);
      state.setNQubits(n);
      for(const {name,wires} of gates) state.addGate(name,wires);
      edit(null); report('');
    } catch(e){ report((e as Error).message); }
  }
  useEffect(()=>{
    if(location.hash.startsWith('#qasm=')){
      try {load(decodeURIComponent(location.hash.slice(6)));}
      catch {report('Invalid circuit link.');}
    }
  },[]);
  useEffect(()=>{seek(null);edit(null);},[operations]);
  async function share(){
    const url=location.origin+location.pathname+'#qasm='+encodeURIComponent(qasm);
    try {await navigator.clipboard.writeText(url); report('Link copied');}
    catch {report(url);}
  }
  const percent=(p:number)=>Number((100*p).toFixed(2))+'%';
  return <section className="trace">
    <div className="trace-tools">
      <label>Step {step} of {operations.length} ({operations[step-1]?.gate?.gate_name ?? 'Start'})
        <input type="range" min="0" max={operations.length} value={step} onChange={e=>{seek(+e.target.value);setResult(null);}}/>
      </label>
      <label>Readout error {noise}%
        <input type="range" min="0" max="50" value={noise} onChange={e=>setNoise(+e.target.value)}/>
      </label>
      <a className="underline underline-offset-4" href={playground(compileCircuit(nQubits,operations.slice(0,step)))} target="_blank" rel="noreferrer">Edit step in Bagl</a>
      <button onClick={share}>Copy link</button>
      <button aria-expanded={draft!==null} onClick={()=>{edit(draft===null?qasm:null); report('');}}>OpenQASM</button>
    </div>
    {draft!==null && <div><textarea aria-label="OpenQASM 2" rows={6} maxLength={8192} value={draft} onChange={e=>edit(e.target.value)}/>
      <button onClick={()=>load(draft)}>Import circuit</button></div>}
    <p role="status" className="break-all">{message}</p>
    <div className="wave wave-heading"><span>State</span><span>Amplitude</span><span>Phase</span><span>Ideal</span><span>Readout</span></div>
    {amplitudes.map((a,i)=><div className="wave" data-zero={a===0 || undefined} key={i}>
      <code>|{i.toString(2).padStart(nQubits,'0')}⟩</code>
      <span className="signed"><i style={{left:(50+Math.min(a,0)*50)+'%',width:Math.abs(a)*50+'%',background:a<0?'#b54d20':'var(--interactive)'}}/>{a.toFixed(3)}</span>
      <span>{!a?'—':a<0?'π':'0'}</span><span>{percent(probabilities[i])}</span><span>{percent(observed[i])}</span>
    </div>)}
    <p className="text-sm mt-3">The table shows the selected step. Run measures the full circuit in Bagl.</p>
  </section>;
}

export async function runBrowserCircuit() {
  const { shots, setAmplitudes, setResult, setProbabilities } = useCircuitStore.getState();
  const start = performance.now();
  const state=useCircuitStore.getState();
  const {nQubits,operations}=state;
  const raw=await runBagl(compileCircuit(nQubits,operations));
  if (useCircuitStore.getState().operations!==operations || useCircuitStore.getState().nQubits!==nQubits) return;
  const out:number[][]=JSON.parse(raw);
  const reference=circuitState(state).amplitudes;
  if (out.length!==reference.length || out.some(([a,b],i)=>!Number.isFinite(a)||b!==0||Math.abs(a-reference[i])>1e-6))
    throw Error('Bagl and the independent gate calculation disagree.');
  const norm=Math.hypot(...out.map(([x])=>x));
  const amplitudes=out.map(([x])=>x/norm);
  const probabilities=amplitudes.map(x=>x*x);
  const counts: Record<string, number> = {};
  for (let shot = 0; shot < shots; shot++) {
    let draw = Math.random();
    let index = 0;
    while (index < probabilities.length - 1 && draw >= probabilities[index]) draw -= probabilities[index++];
    const bits = index.toString(2).padStart(nQubits, '0');
    counts[bits] = (counts[bits] ?? 0) + 1;
  }
  setAmplitudes(amplitudes, amplitudes.map(() => 0));
  setProbabilities(probabilities);
  setResult({
    circuit_id: 'browser', counts, shots, snapshots: [],
    probabilities: Object.fromEntries(probabilities.map((p, i) => [i.toString(2).padStart(nQubits, '0'), p])),
    execution_time_ms: performance.now() - start,
  });
}

export function BrowserControls() {
  const { shots, setShots, clearOperations, operations } = useCircuitStore();
  const [running,setRunning]=useState(false);
  const [error,setError]=useState('');
  async function run(){
    setRunning(true); setError('');
    try { await runBrowserCircuit(); } catch(e){setError((e as Error).message);} finally {setRunning(false);}
  }
  return <><div className="run-bar">
    <button className="btn-primary" disabled={running} onClick={run}>{running?"Running…":"Run"}</button>
    <label className="flex items-center gap-2">Shots
      <Picker label="Shots" value={String(shots)} onChange={v => setShots(Number(v))}
        options={{ 100: '100', 1024: '1,024', 4096: '4,096', 10000: '10,000' }} />
    </label>
    <button className="btn-secondary justify-self-end" disabled={!operations.length} onClick={clearOperations}>Clear</button>
  </div>{error && <p role="alert">{error}</p>}</>;
}

export function BrowserPalette({ onAdd }: { onAdd: () => void }) {
  const { nQubits, addGate } = useCircuitStore();
  return <div className="quick-gates">
    {Array.from({ length: nQubits }, (_, q) =>
      <div key={q} className="flex items-center gap-3 flex-wrap">
        <strong>q{q}</strong>
        {(['H', 'X', 'Z'] as const).map(name =>
          <button key={name} aria-label={`Add ${name} to q${q}`} onClick={() => { addGate(name, [q]); onAdd(); }}>{name}</button>)}
        <button aria-label={`Add CX from q${q} to q${(q + 1) % nQubits}`}
          onClick={() => { addGate('CX', [q, (q + 1) % nQubits]); onAdd(); }}>CX → q{(q + 1) % nQubits}</button>
      </div>)}
  </div>;
}
