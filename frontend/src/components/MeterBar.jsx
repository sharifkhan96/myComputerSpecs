import { statusForPercent } from "../statusColor";

export default function MeterBar({ name, percent, valueLabel, wide, color }) {
  const pct = Math.min(100, Math.max(0, percent ?? 0));
  return (
    <div className={wide ? "meter-row wide-name" : "meter-row"}>
      <span className="name" title={name}>
        {name}
      </span>
      <div className="meter-track">
        <div
          className="meter-fill"
          style={{ width: `${pct}%`, background: color ?? statusForPercent(percent) }}
        />
      </div>
      <span>{valueLabel ?? `${pct.toFixed(0)}%`}</span>
    </div>
  );
}
