import { Github } from "lucide-react";
import {Planner} from './components/Planner';
import {SearchLab} from './components/SearchLab';
import {NoiseLab} from './components/NoiseLab';
import { Hydrogen } from './components/HydrogenLab';
import { Prediction, BrowserControls, BrowserPalette } from './components/BrowserCircuit';
import { Picker } from './components/Picker';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CircuitBuilder } from './components/CircuitBuilder/CircuitBuilder';
import { GatePalette } from './components/CircuitBuilder/GatePalette';
import { BlochSphere } from './components/Visualizations/BlochSphere';
import { Histogram } from './components/Visualizations/Histogram';
import { StateVector } from './components/Visualizations/StateVector';
import { ControlPanel } from './components/ControlPanel';
import { AlgorithmsPanel } from './components/Algorithms';
import { ResearchPanel } from './components/Research';
import { ToolsPanel } from './components/Tools';
import { ShotMap } from './components/Visualizations/ShotMap';
import { bellPair, useCircuitStore } from './stores/circuitStore';
import { healthCheck } from './api/client';

const demo = import.meta.env.MODE === 'demo';
const Palette = demo ? BrowserPalette : GatePalette;

type RightPanelMode = 'visualize' | 'algorithms' | 'research' | 'tools';

function BackendStatus() {
  const { status } = useQuery({
    queryKey: ['health'],
    queryFn: healthCheck,
    refetchInterval: 15000,
    retry: false,
  });

  if (status === 'success') return null;
  return <span role="status" className="text-sm">{status === 'error' ? 'Offline' : 'Connecting…'}</span>;
}

function App() {
  const [lab,setLab]=useState(demo ? location.hash : '');
  useEffect(()=>{
    function change(){setLab(demo ? location.hash : '');}
    window.addEventListener('hashchange',change);
    return ()=>window.removeEventListener('hashchange',change);
  },[]);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [rightPanelMode, setRightPanelMode] = useState<RightPanelMode>('visualize');
  const [activeTab, setActiveTab] = useState<'shots' | 'histogram' | 'state' | 'bloch'>('shots');
  const { result, nQubits, operations, initialStates, setNQubits, addGate, resetExecution } = useCircuitStore();
  const preset = initialStates.some(s => s !== '0') ? 'custom'
    : !operations.length ? 'empty'
    : operations === bellPair || (nQubits === 2 && JSON.stringify(operations) === JSON.stringify(bellPair)) ? 'bell'
    : nQubits === 3 && operations.length === 3 && operations.every((op,i) =>
        op.gate?.gate_name === (i ? 'CX' : 'H') && op.gate.qubits.join() === ['0','0,1','1,2'][i]) ? 'ghz'
    : nQubits === 2 && operations.map(op=>op.gate?.gate_name+':'+op.gate?.qubits.join()).join() === 'H:0,Z:0,H:0' ? 'phase' : 'custom';

  function loadExample(value: string) {
    setNQubits(value === 'ghz' ? 3 : 2);
    resetExecution();
    if (value !== 'empty') {
      addGate('H', [0]);
      if (value !== 'phase') addGate('CX', [0, 1]);
      if (value === 'phase') { addGate('Z',[0]); addGate('H',[0]); }
      if (value === 'ghz') addGate('CX', [1, 2]);
    }
    setPaletteOpen(false);
    setRightPanelMode('visualize');
    setActiveTab('shots');
  }

  return (
    <div className="simulator min-h-screen font-sans">
      <div className="instrument">
      {/* Top bar */}
      <header className="px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <svg width="42" height="42" viewBox="-24 -24 48 48" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
            {Array.from({length: 10}, (_,i) => <ellipse key={i} rx="21" ry="8" transform={`rotate(${18*i})`} />)}
          </svg>
          <h1>Quantum Circuit Simulator</h1>
        </div>

        <div className="flex items-center gap-6">
          {/* Workspace views */}
          {demo ? <a className="demo-link" aria-label="Source code on GitHub" href="https://github.com/aibrahm/quantum-sim"><Github size={20} aria-hidden="true" /><span>GitHub</span></a> : <>
          <nav className="flex">
            {([
              { id: 'visualize', label: 'Circuit' },
              { id: 'algorithms', label: 'Algorithms' },
              { id: 'research', label: 'QSVT' },
              { id: 'tools', label: 'Tools' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                aria-pressed={rightPanelMode === tab.id}
                onClick={() => {
                  setRightPanelMode(tab.id);
                  if (tab.id !== 'visualize') {
                    document.getElementById('results')?.scrollIntoView();
                  }
                }}
                className={`relative px-3 text-sm transition-colors duration-[70ms] ${
                  rightPanelMode === tab.id
                    ? 'text-gray-100'
                    : 'text-gray-70 hover:text-gray-100'
                }`}
              >
                {tab.label}
                {rightPanelMode === tab.id && (
                  <span className="absolute inset-x-0 bottom-0 h-px bg-current" />
                )}
              </button>
            ))}
          </nav>

          {/* Backend status */}
          <BackendStatus /></>}
        </div>
      </header>

      {demo && <nav className="lab-nav" aria-label="Experiments">
        <a href="#circuit" aria-current={lab!=='#planner'&&lab!=='#search'&&lab!=='#noise'&&lab!=='#hydrogen'?'page':undefined}>Circuit</a>
        <a href="#planner" aria-current={lab==='#planner'||lab==='#search'?'page':undefined}>Planner</a>
        <a href="#hydrogen" aria-current={lab==='#hydrogen'?'page':undefined}>Hydrogen</a>
        <a href="#noise" aria-current={lab==='#noise'?'page':undefined}>Noise lab</a>
      </nav>}
      </div>
      {lab==='#planner' ? <Planner/> : lab==='#search' ? <SearchLab/> : lab==='#noise' ? <NoiseLab/> : lab==='#hydrogen' ? <Hydrogen/> : <><div className="instrument">
      <div className="workspace">
        <div className="circuit-title">
          <Picker label="Circuit example" value={preset} onChange={loadExample}
            options={{
              bell: 'Bell pair', ...(demo ? {phase:'Interference'} : {}), ghz: 'GHZ state', empty: 'Empty circuit',
              ...(preset === 'custom' ? { custom: 'Custom circuit' } : {}),
            }} />
          <span>{nQubits} qubits</span>
        </div>
        <aside className="gate-library">
          <button className="palette-toggle" aria-expanded={paletteOpen} aria-controls="palette"
            onClick={() => setPaletteOpen(!paletteOpen)}>
            Qubits and gates <span aria-hidden="true">+</span>
          </button>
          <div id="palette" className={paletteOpen ? 'expanded' : ''}>
            <Palette onAdd={() => setPaletteOpen(false)} />
          </div>
        </aside>

        {/* Main content */}
        <main className="bench">
          {/* Circuit builder */}
          <div className="circuit-stage">
            <CircuitBuilder />
          </div>

          {/* Control deck */}
          <div className="controls">
            {demo ? <BrowserControls /> : <ControlPanel onRun={() => setRightPanelMode('visualize')} />}
          </div>
        </main>

      </div>
      </div>
        <aside id="results" className="readout">
          {demo && <Prediction />}
          {!demo && rightPanelMode === 'algorithms' ? (
            <AlgorithmsPanel />
          ) : !demo && rightPanelMode === 'research' ? (
            <ResearchPanel />
          ) : !demo && rightPanelMode === 'tools' ? (
            <ToolsPanel />
          ) : demo && !result ? null : (
            <>
              {/* Visualization tabs */}
              <div className="result-tabs flex gap-6">
                {(['shots', 'histogram', 'state', 'bloch'] as const).filter(tab => !demo || tab !== 'bloch').map((tab) => (
                  <button
                    key={tab}
                    aria-pressed={activeTab === tab}
                    onClick={() => setActiveTab(tab)}
                    className={`relative py-3 text-sm transition-colors duration-[70ms] ${
                      activeTab === tab
                        ? 'text-gray-100'
                        : 'text-gray-70 hover:text-gray-100'
                    }`}
                  >
                    {tab === 'shots' ? 'Shots' : tab === 'histogram' ? 'Histogram' : tab === 'state' ? 'State' : 'Bloch'}
                    {activeTab === tab && (
                      <span className="absolute inset-x-0 bottom-0 h-px bg-current" />
                    )}
                  </button>
                ))}
              </div>

              {/* Visualization content */}
              <div className="plots">
                {activeTab === 'shots' && <ShotMap />}
                {activeTab === 'histogram' && <Histogram />}
                {activeTab === 'state' && <StateVector />}
                {!demo && activeTab === 'bloch' && <BlochSphere />}
              </div>

              {result && <p className="run-summary">{result.shots.toLocaleString()} shots in {result.execution_time_ms.toFixed(1)} ms</p>}
            </>
          )}
        </aside></> }
    </div>
  );
}

export default App;
