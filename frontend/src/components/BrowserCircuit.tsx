import { useCircuitStore } from '../stores/circuitStore';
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
  const { nQubits, probabilities } = circuitState(useCircuitStore());
  return <figure className="prediction">
    <figcaption>Expected probabilities</figcaption>
    {probabilities.map((p, i) => p > 1e-12 && (
      <div key={i}>
        <code>|{i.toString(2).padStart(nQubits, '0')}⟩</code>
        <span aria-hidden="true"><i style={{width: `${100 * p}%`}} /></span>
        <strong>{Number((100 * p).toFixed(3))}%</strong>
      </div>
    ))}
  </figure>;
}

export function runBrowserCircuit() {
  const { shots, setAmplitudes, setResult, setProbabilities } = useCircuitStore.getState();
  const start = performance.now();
  const { nQubits, amplitudes, probabilities } = circuitState(useCircuitStore.getState());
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
  return <div className="run-bar">
    <button className="btn-primary" onClick={runBrowserCircuit}>Run</button>
    <label className="flex items-center gap-2">Shots
      <Picker label="Shots" value={String(shots)} onChange={v => setShots(Number(v))}
        options={{ 100: '100', 1024: '1,024', 4096: '4,096', 10000: '10,000' }} />
    </label>
    <button className="btn-secondary justify-self-end" disabled={!operations.length} onClick={clearOperations}>Clear</button>
  </div>;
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
