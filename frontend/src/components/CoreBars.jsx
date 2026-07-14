import MeterBar from "./MeterBar";

export default function CoreBars({ perCorePercent }) {
  if (!perCorePercent?.length) return <div className="loading">No CPU core data.</div>;
  return (
    <div>
      {perCorePercent.map((pct, i) => (
        <MeterBar key={i} name={`Core ${i}`} percent={pct} />
      ))}
    </div>
  );
}
