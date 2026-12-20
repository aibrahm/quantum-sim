import { useCircuitStore } from '../../stores/circuitStore';

const colors = ['#c34c14', '#7350b5', '#176f75', '#ad3469', '#4468ae', '#637324', '#86442a', '#3d3445'];

export function ShotMap() {
  const { result } = useCircuitStore();
  if (!result) return <p className="empty-shots">Run the circuit to see the measured states.</p>;

  const entries = Object.entries(result.counts).sort(([a], [b]) => a.localeCompare(b));
  const rows = Math.ceil(Math.sqrt(result.shots / 4));
  const columns = Math.ceil(result.shots / rows);
  let offset = 0;
  return (
    <figure className="shot-map">
      <svg viewBox={`0 0 ${columns} ${rows}`} aria-hidden="true">
        {entries.map(([state, count], i) => {
          // One dot per actual measurement, grouped by bit string rather than time.
          let path = '';
          for (let j = 0; j < count; j++, offset++) {
            path += `M${Math.floor(offset / rows) + 0.5} ${offset % rows + 0.5}h0.001`;
          }
          return <path key={state} d={path} stroke={colors[i % colors.length]} strokeWidth=".72" strokeLinecap="round" />;
        })}
      </svg>
      <figcaption>
        <table aria-label="Measurements grouped by state">
          <thead><tr><th>State</th><th>Count</th><th>Share</th></tr></thead>
          <tbody>
            {entries.map(([state,count],i) => (
              <tr key={state}>
                <th scope="row"><span style={{ backgroundColor: colors[i % colors.length] }} />|{state}⟩</th>
                <td>{count.toLocaleString()}</td>
                <td>{(100 * count / result.shots).toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figcaption>
    </figure>
  );
}
