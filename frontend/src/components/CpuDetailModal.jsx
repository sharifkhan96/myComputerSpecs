import Modal from "./Modal";
import StripChart from "./StripChart";
import CoreBars from "./CoreBars";
import MeterBar from "./MeterBar";
import MiniProcessList from "./MiniProcessList";
import { useThemeColors } from "../hooks/useThemeColors";
import { useFetchOnce } from "../hooks/useFetchOnce";
import { fetchProcesses } from "../api";
import { statusForTemperature } from "../statusColor";

export default function CpuDetailModal({ onClose, liveSeries, status, specs }) {
  const colors = useThemeColors();
  const { data: topProcesses } = useFetchOnce(() => fetchProcesses(6, "cpu"), []);

  const data = liveSeries.map((s) => ({ t: s.t, cpu: s.cpuOverall }));
  const lines = [{ key: "cpu", label: "CPU %", color: colors.series1 }];

  const cpuTemps = (status?.temperatures || []).filter((t) => /core|package/i.test(t.label));

  return (
    <Modal title="CPU" onClose={onClose} wide>
      <div className="detail-grid">
        <div className="item">
          <div className="label">Current Load</div>
          <div className="value">{status ? `${status.cpu.percent.toFixed(1)}%` : "…"}</div>
        </div>
        <div className="item">
          <div className="label">Frequency</div>
          <div className="value">{status?.cpu.current_frequency_mhz ?? "?"} MHz</div>
        </div>
        <div className="item">
          <div className="label">Load Avg (1/5/15m)</div>
          <div className="value" style={{ fontSize: 14 }}>
            {status?.cpu.load_avg_1_5_15.map((v) => v?.toFixed(2)).join(" / ")}
          </div>
        </div>
        <div className="item">
          <div className="label">Cores</div>
          <div className="value">
            {specs?.cpu.physical_cores}c / {specs?.cpu.logical_cores}t
          </div>
        </div>
      </div>

      <div>
        <h2 style={{ fontSize: 13, textTransform: "uppercase", color: "var(--text-secondary)", margin: "0 0 8px" }}>
          Live Trend
        </h2>
        <StripChart data={data} lines={lines} yDomain={[0, 100]} yFormatter={(v) => `${v}%`} height={160} />
      </div>

      <div>
        <h2 style={{ fontSize: 13, textTransform: "uppercase", color: "var(--text-secondary)", margin: "0 0 8px" }}>
          Per-Core Load
        </h2>
        <CoreBars perCorePercent={status?.cpu.per_core_percent} />
      </div>

      {cpuTemps.length > 0 && (
        <div>
          <h2 style={{ fontSize: 13, textTransform: "uppercase", color: "var(--text-secondary)", margin: "0 0 8px" }}>
            Temperature
          </h2>
          {cpuTemps.map((t) => {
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
      )}

      <div>
        <h2 style={{ fontSize: 13, textTransform: "uppercase", color: "var(--text-secondary)", margin: "0 0 8px" }}>
          Top CPU Processes
        </h2>
        <MiniProcessList processes={topProcesses} metricKey="cpu_percent" metricLabel="CPU %" />
      </div>
    </Modal>
  );
}
