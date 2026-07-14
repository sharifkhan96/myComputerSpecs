import MeterBar from "./MeterBar";
import { statusForTemperature } from "../statusColor";

export default function SensorsCard({ temperatures }) {
  if (!temperatures) return <div className="loading">Loading sensors…</div>;
  if (!temperatures.length) return <div className="loading">No temperature sensors exposed to this venv.</div>;

  return (
    <div>
      {temperatures.map((t) => {
        const ceiling = t.critical ?? t.high ?? 100;
        return (
          <MeterBar
            key={t.label}
            name={t.label}
            percent={(t.current / ceiling) * 100}
            valueLabel={`${t.current.toFixed(0)}°C`}
            color={statusForTemperature(t.current, t.high, t.critical)}
            wide
          />
        );
      })}
    </div>
  );
}
