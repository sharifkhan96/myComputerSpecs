import { statusForPercent } from "../statusColor";

export default function StatTile({ label, value, sub, percent, onClick }) {
  const color = percent != null ? statusForPercent(percent) : null;
  return (
    <div className={onClick ? "stat-tile clickable" : "stat-tile"} onClick={onClick}>
      <div className="label">
        {color && <span className="status-dot" style={{ background: color }} />}
        {label}
      </div>
      <div className="value">{value}</div>
      {sub && <div className="sub">{sub}</div>}
    </div>
  );
}
