import { Picker } from './Picker';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { StepControl } from './StepControl';
import { useMutation } from '@tanstack/react-query';
import { useCircuitStore } from '../stores/circuitStore';
import { createCircuit, runCircuit, exportOpenQASM, getStateVector } from '../api/client';

export function ControlPanel({ onRun }: { onRun: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const {
    nQubits,
    name,
    operations,
    shots,
    setShots,
    mode,
    setMode,
    recordSnapshots,
    setRecordSnapshots,
    circuitId,
    setCircuitId,
    setResult,
    setBlochVectors,
    setProbabilities,
    setAmplitudes,
    clearOperations,
    resetExecution,
    toOperationsPayload,
  } = useCircuitStore();

  const runMutation = useMutation({
    mutationFn: async () => {
      // Use toOperationsPayload to include initialization gates
      const circuit = await createCircuit(nQubits, name, toOperationsPayload());
      setCircuitId(circuit.id);

      const result = await runCircuit(circuit.id, {
        shots,
        mode,
        record_snapshots: recordSnapshots,
      });

      // Fetch exact amplitudes so the State view can show real phase.
      let stateVector = null;
      if (mode === 'statevector') {
        try {
          stateVector = await getStateVector(circuit.id);
        } catch {
          stateVector = null;
        }
      }

      return { result, stateVector };
    },
    onSuccess: ({ result, stateVector }) => {
      setResult(result);
      onRun();

      if (stateVector) {
        setAmplitudes(stateVector.amplitudes_real, stateVector.amplitudes_imag);
        setProbabilities(stateVector.probabilities);
        setBlochVectors(stateVector.bloch_vectors);
      } else if (result.snapshots.length > 0) {
        const lastSnapshot = result.snapshots[result.snapshots.length - 1];
        setBlochVectors(lastSnapshot.bloch_vectors);
        setProbabilities(lastSnapshot.probabilities);
      }
    },
    onError: (error) => {
      console.error('Error running circuit:', error);
      alert('ERROR: Check console');
    },
  });

  const exportMutation = useMutation({
    mutationFn: async () => {
      if (!circuitId) {
        const circuit = await createCircuit(nQubits, name, toOperationsPayload());
        setCircuitId(circuit.id);
        return exportOpenQASM(circuit.id);
      }
      return exportOpenQASM(circuitId);
    },
    onSuccess: (data) => {
      const blob = new Blob([data.qasm], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${name}.qasm`;
      a.click();
      URL.revokeObjectURL(url);
    },
  });

  const handleRun = () => {
    runMutation.mutate();
  };

  const handleReset = () => {
    resetExecution();
    setCircuitId(null);
  };

  const handleClear = () => {
    clearOperations();
    resetExecution();
    setCircuitId(null);
  };

  return (
    <div className="run-bar">
        <button
          onClick={handleRun}
          disabled={runMutation.isPending || operations.length === 0}
          className="btn-primary px-6 py-2"
        >
          {runMutation.isPending ? 'Running…' : 'Run'}
        </button>

      <label className="flex items-center gap-2">
        <span className="field-label">Shots</span>
        <Picker label="Shots" value={String(shots)} onChange={v => setShots(Number(v))}
          options={{ 100: '100', 1024: '1,024', 4096: '4,096', 10000: '10,000' }} />
      </label>

      <button className="toggle-options" aria-expanded={expanded} aria-controls="run-options"
        onClick={() => setExpanded(!expanded)}>
        Options <ChevronDown size={16} aria-hidden />
      </button>
      <div id="run-options" className="stepping" hidden={!expanded}>
        <div className="run-options flex items-center gap-3">
          <label className="flex items-center gap-2">
            <span className="field-label">Mode</span>
            <Picker label="Mode" value={mode}
              onChange={v => setMode(v === 'statevector' ? v : 'density_matrix')}
              options={{ statevector: 'State vector', density_matrix: 'Density matrix' }} />
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={recordSnapshots}
              onChange={(e) => setRecordSnapshots(e.target.checked)}
              className="w-4 h-4"
            />
            <span className="field-label">Snapshots</span>
          </label>
          <button
            onClick={handleReset}
            className="btn-secondary px-3 py-2"
            title="Reset"
          >
            Reset
          </button>

          <button
            onClick={handleClear}
            className="btn-danger px-3 py-2"
            title="Clear"
          >
            Clear
          </button>
          <button
            onClick={() => exportMutation.mutate()}
            disabled={exportMutation.isPending || operations.length === 0}
            className="btn-secondary px-3 py-2"
          >
            QASM
          </button>

          <span className="text-gray-70 tabular-nums">
            {operations.length} op{operations.length === 1 ? '' : 's'}
          </span>
        </div>
        <StepControl />
      </div>
    </div>
  );
}
