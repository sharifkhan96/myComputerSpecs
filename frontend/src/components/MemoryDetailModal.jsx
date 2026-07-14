import Modal from "./Modal";
import StripChart from "./StripChart";
import MiniProcessList from "./MiniProcessList";
import { useThemeColors } from "../hooks/useThemeColors";
import { useFetchOnce } from "../hooks/useFetchOnce";
import { fetchProcesses } from "../api";

export default function MemoryDetailModal({ onClose, liveSeries, status, focus = "memory" }) {
  const colors = useThemeColors();
  const { data: topProcesses } = useFetchOnce(() => fetchProcesses(6, "mem"), []);

  const data = liveSeries.map((s) => ({ t: s.t, mem: s.mem, swap: s.swap }));
  const lines = [
    { key: "mem", label: "Memory %", color: colors.series1 },
    { key: "swap", label: "Swap %", color: colors.series2 },
  ];

  return (
    <Modal title={focus === "swap" ? "Swap" : "Memory"} onClose={onClose} wide>
      <div className="detail-grid">
        <div className="item">
          <div className="label">Memory</div>
          <div className="value">{status ? `${status.memory.percent.toFixed(1)}%` : "…"}</div>
        </div>
        <div className="item">
          <div className="label">Used / Total</div>
          <div className="value" style={{ fontSize: 14 }}>
            {status?.memory.used_gb} / {status?.memory.total_gb} GB
          </div>
        </div>
        <div className="item">
          <div className="label">Swap</div>
          <div className="value">{status ? `${status.swap.percent.toFixed(1)}%` : "…"}</div>
        </div>
        <div className="item">
          <div className="label">Swap Used / Total</div>
          <div className="value" style={{ fontSize: 14 }}>
            {status?.swap.used_gb} / {status?.swap.total_gb} GB
          </div>
        </div>
      </div>

      <div className="legend">
        <span>
          <span className="swatch" style={{ background: colors.series1 }} />
          Memory
        </span>
        <span>
          <span className="swatch" style={{ background: colors.series2 }} />
          Swap
        </span>
      </div>
      <StripChart data={data} lines={lines} yDomain={[0, 100]} yFormatter={(v) => `${v}%`} height={180} />

      <div>
        <h2 style={{ fontSize: 13, textTransform: "uppercase", color: "var(--text-secondary)", margin: "0 0 8px" }}>
          Top Memory Processes
        </h2>
        <MiniProcessList processes={topProcesses} metricKey="memory_percent" metricLabel="Mem %" />
      </div>
    </Modal>
  );
}
