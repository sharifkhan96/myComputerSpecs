import Modal from "./Modal";
import StripChart from "./StripChart";
import DiskBars from "./DiskBars";
import { useThemeColors } from "../hooks/useThemeColors";
import { formatRate } from "../formatRate";

export default function DiskDetailModal({ onClose, liveSeries, status }) {
  const colors = useThemeColors();

  const data = liveSeries.map((s) => ({ t: s.t, read: s.diskRead, write: s.diskWrite }));
  const lines = [
    { key: "read", label: "Read", color: colors.series1 },
    { key: "write", label: "Write", color: colors.series2 },
  ];
  const maxRate = Math.max(1024, ...liveSeries.flatMap((s) => [s.diskRead, s.diskWrite]));

  return (
    <Modal title="Disks" onClose={onClose} wide>
      <div>
        <h2 style={{ fontSize: 13, textTransform: "uppercase", color: "var(--text-secondary)", margin: "0 0 8px" }}>
          Usage
        </h2>
        <DiskBars disks={status?.disks} />
      </div>

      <div>
        <h2 style={{ fontSize: 13, textTransform: "uppercase", color: "var(--text-secondary)", margin: "0 0 8px" }}>
          Live I/O Throughput
        </h2>
        <div className="legend">
          <span>
            <span className="swatch" style={{ background: colors.series1 }} />
            Read
          </span>
          <span>
            <span className="swatch" style={{ background: colors.series2 }} />
            Write
          </span>
        </div>
        <StripChart data={data} lines={lines} yDomain={[0, maxRate]} yFormatter={formatRate} height={180} />
      </div>
    </Modal>
  );
}
