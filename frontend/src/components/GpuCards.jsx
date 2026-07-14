export default function GpuCards({ gpus }) {
  if (!gpus?.length) return <div className="loading">No GPU detected.</div>;
  return (
    <div className="gpu-cards">
      {gpus.map((g, i) => (
        <div className="gpu-card" key={i}>
          <div className="name">{g.name}</div>
          <div className="detail">
            {g.load_percent != null
              ? `Load ${g.load_percent}% · Memory ${g.memory_used_mb}/${g.memory_total_mb} MB${
                  g.temperature_c != null ? ` · ${g.temperature_c}°C` : ""
                }`
              : "Live utilization unavailable (no vendor driver reachable from this venv)"}
          </div>
        </div>
      ))}
    </div>
  );
}
