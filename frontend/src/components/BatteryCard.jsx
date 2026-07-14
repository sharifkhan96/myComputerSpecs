import { statusForBattery } from "../statusColor";

export default function BatteryCard({ battery }) {
  if (battery === undefined) return <div className="loading">Loading battery…</div>;
  if (battery === null) return <div className="loading">No battery detected (desktop system).</div>;

  const color = statusForBattery(battery.percent, battery.plugged);

  return (
    <div>
      <div className="label">{battery.plugged ? "Charging / Plugged In" : "On Battery"}</div>
      <div className="value" style={{ fontSize: 30, fontWeight: 600, margin: "6px 0" }}>
        {battery.percent}%
      </div>
      <div className="meter-track" style={{ marginBottom: 8 }}>
        <div className="meter-fill" style={{ width: `${battery.percent}%`, background: color }} />
      </div>
      {battery.secs_left != null ? (
        <div className="sub">{Math.round(battery.secs_left / 60)} min remaining</div>
      ) : (
        <div className="sub">{battery.plugged ? "Time remaining unavailable while charging" : "Time remaining unknown"}</div>
      )}
    </div>
  );
}
