export default function MiniProcessList({ processes, metricKey, metricLabel }) {
  if (!processes) return <div className="loading">Loading top processes…</div>;
  return (
    <table className="process-table">
      <thead>
        <tr>
          <th>PID</th>
          <th>Name</th>
          <th className="num">{metricLabel}</th>
        </tr>
      </thead>
      <tbody>
        {processes.map((p) => (
          <tr key={p.pid}>
            <td>{p.pid}</td>
            <td>{p.name}</td>
            <td className="num">{p[metricKey].toFixed(1)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
