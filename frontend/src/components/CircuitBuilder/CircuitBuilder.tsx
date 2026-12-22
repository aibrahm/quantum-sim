import { useState, useMemo, useRef, useEffect } from 'react';
import { useCircuitStore, type QubitInitState } from '../../stores/circuitStore';
import { GATE_FAMILIES, GATE_INFO, type GateName } from '../../types';

const MIN_PITCH = 44;
const CELL_HEIGHT = 80;
const WIRE_Y_OFFSET = CELL_HEIGHT / 2;

const LINK = '#c1a3ff';
const MEAS = GATE_FAMILIES.measure;

const INIT_LABELS: Record<QubitInitState, string> = {
  '0': '|0⟩',
  '1': '|1⟩',
  '+': '|+⟩',
  '-': '|−⟩',
};

export function CircuitBuilder() {
  const { result, nQubits, operations, removeOperation, currentStep, executionState, initialStates, addGate } = useCircuitStore();
  const [dropTarget, setDropTarget] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const [undo, setUndo] = useState<{
    before: typeof operations;
    after: typeof operations;
    label: string;
    index: number;
  } | null>(null);
  const undoButton = useRef<HTMLButtonElement>(null);

  function action(index: number) {
    const op = operations[index];
    const label = op.gate?.gate_name ?? op.type;
    const remove = () => {
      removeOperation(index);
      setUndo({ before: operations, after: useCircuitStore.getState().operations, label, index });
      requestAnimationFrame(() => undoButton.current?.focus({ preventScroll: true }));
    };
    return {
      role: 'button',
      tabIndex: 0,
      className: 'cursor-pointer',
      'aria-label': `Remove ${label} on ${op.qubits.map(q => 'q' + q).join(', ')}`,
      onClick: remove,
      onKeyDown: (event: React.KeyboardEvent) => {
        if (event.repeat || !['Enter', ' ', 'Delete'].includes(event.key)) return;
        event.preventDefault();
        remove();
      },
    };
  }

  const [width, setWidth] = useState(320);
  useEffect(() => {
    const container = svgRef.current!.parentElement!;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(container);
    return () => observer.disconnect();
  }, []);
  const compact = width < 560;
  const start = compact ? 60 : 100;
  const end = compact ? 68 : 120;
  // Leave room for the wire endpoints even when adjacent touch targets meet.
  const minWidth = 72 + Math.max(0, operations.length - 1) * MIN_PITCH;
  const circuitWidth = Math.max(width - start - end, minWidth);
  const pitch = Math.max(MIN_PITCH, Math.min(240, circuitWidth / (operations.length + 1)));
  const rates = useMemo(() => {
    if (!result?.shots) return null;
    const counts = Object.entries(result.counts);
    if (!counts.length || counts.some(([bits]) => bits.length !== nQubits)) return null;
    // The simulator prints q0 at the right of each bit string.
    return Array.from({ length: nQubits }, (_, q) =>
      counts.reduce((sum, [bits, count]) => bits[nQubits - q - 1] === '1' ? sum + count : sum, 0) / result.shots
    );
  }, [result, nQubits]);

  const getQubitFromY = (clientY: number): number => {
    if (!svgRef.current) return 0;
    const rect = svgRef.current.getBoundingClientRect();
    const y = clientY - rect.top - 20; // Account for padding
    const qubit = Math.floor(y / CELL_HEIGHT);
    return Math.max(0, Math.min(nQubits - 1, qubit));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    const qubit = getQubitFromY(e.clientY);
    setDropTarget(qubit);
  };

  const handleDragLeave = () => {
    setDropTarget(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const gateName = e.dataTransfer.getData('gate') as GateName;
    if (!gateName || !Object.prototype.hasOwnProperty.call(GATE_INFO, gateName) || import.meta.env.MODE === 'demo') return;

    const info = GATE_INFO[gateName];
    const targetQubit = getQubitFromY(e.clientY);

    // Build qubit array based on gate requirements
    const qubits: number[] = [];
    for (let i = 0; i < info.numQubits; i++) {
      const q = (targetQubit + i) % nQubits;
      qubits.push(q);
    }

    // Default params for rotation gates
    const params = info.numParams > 0
      ? Array(info.numParams).fill(Math.PI / 2)
      : [];

    addGate(gateName, qubits, params);
    setDropTarget(null);
  };

  return (
    <>
    <div
      className={`circuit-area rounded-[2px] border p-4 overflow-auto transition-colors duration-[70ms] ${
        dropTarget !== null ? 'border-blue-60' : 'border-line'
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <svg
        ref={svgRef}
        width={start + circuitWidth + end}
        height={nQubits * CELL_HEIGHT + 40}
        className="select-none"
      >
        {/* Drop indicator — plain light blue band under the wires */}
        {dropTarget !== null && (
          <rect
            x={start}
            y={20 + dropTarget * CELL_HEIGHT}
            width={circuitWidth}
            height={CELL_HEIGHT}
            fill="#433956"
            pointerEvents="none"
          />
        )}

        {Array.from({ length: nQubits }, (_, i) => {
          const rate = rates?.[i];
          const output = start + circuitWidth;
          return (
            <g key={i} transform={`translate(0 ${20 + i * CELL_HEIGHT + WIRE_Y_OFFSET})`}>
              <text x={start - (compact ? 40 : 56)} y={5} textAnchor="end" fill="#fff9ef" fontSize={compact ? 16 : 20}>
                q<tspan dy={4} fontSize="70%">{i}</tspan>
              </text>
              <text x={start - (compact ? 20 : 28)} y={5} textAnchor="middle" fill="#ccc3dc" fontSize={compact ? 14 : 18}>
                {INIT_LABELS[initialStates[i]] || '|0⟩'}
              </text>
              <path d={`M${start} 0H${output}`} stroke="#a49bb6" strokeWidth={1.6} />
              <circle cx={start} r={3} fill="#dcd4eb" />
              <g transform={`translate(${output} 0)`}>
                <title>{rate == null ? 'Run to measure' : `q${i} measured 1 in ${(rate * 100).toFixed(2)}% of shots`}</title>
                <circle r={compact ? 12 : 18} fill="#241f30" stroke="#615871" strokeWidth={4} />
                {rate != null && (
                  <circle r={compact ? 12 : 18} fill="none" stroke="#ff995e" strokeWidth={4}
                    transform="rotate(-90)" pathLength={100} strokeDasharray={`${rate * 100} 100`} />
                )}
                <text x={compact ? 20 : 32} y={-4} fill="#cec5de" fontSize={12}>|1⟩</text>
                <text x={compact ? 20 : 32} y={14} fill="#fff9ef" fontSize={compact ? 13 : 17} className="tabular-nums">
                  {rate == null ? '—' : `${+(rate * 100).toFixed(1)}%`}
                </text>
              </g>
            </g>
          );
        })}

        {/* Operations */}
        {operations.map((op, opIndex) => {
          const x = start + circuitWidth / 2 + (opIndex - (operations.length - 1) / 2) * pitch;
          const isCurrentStep = executionState === 'running' && opIndex === currentStep;

          if (op.type === 'gate' && op.gate) {
            const info = GATE_INFO[op.gate.gate_name];
            const fam = GATE_FAMILIES[info?.family ?? 'pauli'];
            const qubits = op.gate.qubits;

            if (qubits.length === 1) {
              const y = 20 + qubits[0] * CELL_HEIGHT + WIRE_Y_OFFSET;
              return (
                <g
                  key={`op-${opIndex}`}
                  {...action(opIndex)}
                >
                  {isCurrentStep && (
                    <rect
                      x={x - 24}
                      y={y - 24}
                      width={48}
                      height={48}
                      fill="none"
                      stroke="#ff996b"
                      strokeWidth={2}
                      rx={8}
                    />
                  )}
                  <rect
                    x={x - 20}
                    y={y - 20}
                    width={40}
                    height={40}
                    rx={8}
                    fill={fam.fill}
                  />
                  <text
                    x={x}
                    y={y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={fam.text}
                    fontSize={info.symbol.length > 1 ? 17 : 24} fontWeight={650}
                  >
                    {info?.symbol || op.gate.gate_name}
                  </text>
                  {op.gate.params.length > 0 && (
                    <text
                      x={x}
                      y={y + 32}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#c2bbcf"
                      className="text-xs pointer-events-none"
                    >
                      {(op.gate.params[0] / Math.PI).toFixed(1)}π
                    </text>
                  )}
                </g>
              );
            }

            const ys = qubits.map(q => 20 + q * CELL_HEIGHT + WIRE_Y_OFFSET);
            const name = op.gate.gate_name;
            const controls = name === 'CCX' ? 2 : name.startsWith('C') ? 1 : 0;
            const swap = name === 'SWAP' || name === 'CSWAP';
            const target = controls ? info.symbol.replace(/^C/, '') : info.symbol;
            return (
              <g key={opIndex} {...action(opIndex)}>
                <title>{info.displayName} · Click to remove</title>
                <path d={`M${x} ${Math.min(...ys)}V${Math.max(...ys)}`} stroke={LINK} strokeWidth={3} />
                {ys.map((y, index) => (
                  <g key={index} transform={`translate(${x} ${y})`}>
                    <rect x={-22} y={-22} width={44} height={44} fill="transparent" />
                    {isCurrentStep && <circle r={24} stroke="#ff996b" strokeWidth={2} fill="none" />}
                    {index < controls ? (
                      <circle r={8} fill={LINK} />
                    ) : swap ? (
                      <path d="M-12 -12L12 12M12 -12L-12 12" stroke={LINK} strokeWidth={4} />
                    ) : name === 'CX' || name === 'CCX' ? (
                      <>
                        <circle r={20} fill={LINK} />
                        <path d="M-12 0H12M0 -12V12" stroke="#241f30" strokeWidth={3} />
                      </>
                    ) : (
                      <>
                        <rect x={-20} y={-20} width={40} height={40} rx={8} fill={LINK} />
                        <text textAnchor="middle" y={6} fill="#241f30" fontSize={17} fontWeight={650}>{target}</text>
                      </>
                    )}
                  </g>
                ))}
              </g>
            );
          } else if (op.type === 'measurement') {
            const qubits = op.measurement?.qubits || op.qubits;
            return qubits.map((q, idx) => {
              const y = 20 + q * CELL_HEIGHT + WIRE_Y_OFFSET;
              return (
                <g
                  key={`op-${opIndex}-m-${idx}`}
                  {...action(opIndex)}
                >
                  <rect
                    x={x - 20}
                    y={y - 20}
                    width={40}
                    height={40}
                    rx={8}
                    fill={MEAS.fill}
                  />
                  <path
                    d={`M ${x - 10} ${y + 5} Q ${x} ${y - 15} ${x + 10} ${y + 5}`}
                    fill="none"
                    stroke={MEAS.text}
                    strokeWidth={1.5}
                  />
                  <line
                    x1={x}
                    y1={y - 5}
                    x2={x + 8}
                    y2={y - 12}
                    stroke={MEAS.text}
                    strokeWidth={1.5}
                  />
                </g>
              );
            });
          } else if (op.type === 'barrier') {
            const qubits = op.qubits;
            const minQ = Math.min(...qubits);
            const maxQ = Math.max(...qubits);
            const y1 = 20 + minQ * CELL_HEIGHT + WIRE_Y_OFFSET - 25;
            const y2 = 20 + maxQ * CELL_HEIGHT + WIRE_Y_OFFSET + 25;

            return (
              <g
                key={`op-${opIndex}`}
                {...action(opIndex)}
              >
                <line
                  x1={x}
                  y1={y1}
                  x2={x}
                  y2={y2}
                  stroke="#c2bbcf"
                  strokeWidth={1.5}
                  strokeDasharray="4,4"
                />
              </g>
            );
          }

          return null;
        })}

        {/* Empty state */}
        {operations.length === 0 && dropTarget === null && (
          <text
            x={circuitWidth / 2 + start}
            y={(nQubits * CELL_HEIGHT) / 2 + 20}
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#c2bbcf"
            className="text-sm"
          >
            Add a gate to start
          </text>
        )}
      </svg>
    </div>
    {undo && undo.after === operations && (
      <div className="gate-undo">
        <span role="status">{undo.label} removed</span>
        <button ref={undoButton} onClick={() => {
          useCircuitStore.setState({ operations: undo.before, result: null, circuitId: null });
          setUndo(null);
          requestAnimationFrame(() => svgRef.current?.querySelectorAll<SVGGElement>('[role="button"]')[undo.index]?.focus());
        }}>Undo</button>
      </div>
    )}
    </>
  );
}
