import { useMemo } from 'react';
import { useCircuitStore } from '../../stores/circuitStore';

export function Histogram() {
  const { result, nQubits, probabilities } = useCircuitStore();

  const data = useMemo(() => {
    if (result) {
      const entries = Object.entries(result.counts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 16);

      const total = result.shots;
      return entries.map(([label, count]) => ({
        label,
        value: count / total,
        count,
      }));
    }

    const entries: { label: string; value: number; count: number }[] = [];
    for (let i = 0; i < probabilities.length; i++) {
      if (probabilities[i] > 0.001) {
        entries.push({
          label: i.toString(2).padStart(nQubits, '0'),
          value: probabilities[i],
          count: 0,
        });
      }
    }

    return entries.sort((a, b) => b.value - a.value).slice(0, 16);
  }, [result, probabilities, nQubits]);



  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-24 text-gray-70 text-sm">
        No data — run the circuit
      </div>
    );
  }

  return (
    <div className="space-y-4 text-sm">
      <div className="text-base font-medium">
        {result ? 'Measurement counts' : 'Probabilities'}
      </div>

      <div className="space-y-3">
        {data.map(({ label, value, count }) => (
          <div key={label}>
            <div className="flex items-center gap-2">
              <span className="min-w-16 tabular-nums">|{label}⟩</span>
              <div className="flex-1 h-5 bar-track">
                <div
                  className="h-full bar-fill"
                  style={{ width: `${value * 100}%` }}
                />
              </div>
              <span className="w-14 text-right text-gray-70 tabular-nums">
                {(value * 100).toFixed(1)}%
              </span>
            </div>
            {result && (
              <div className="text-gray-70 text-sm ml-[72px] mt-1 tabular-nums">
                {count}/{result.shots}
              </div>
            )}
          </div>
        ))}
      </div>

    </div>
  );
}
