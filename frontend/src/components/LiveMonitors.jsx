import StripChart from "./StripChart";
import { useThemeColors } from "../hooks/useThemeColors";
import { formatRate } from "../formatRate";

export default function LiveMonitors({ series }) {
  const colors = useThemeColors();

  if (!series?.length) {
    return (
      <div className="card">
        <h2>Live Monitors</h2>
        <div className="loading">Collecting live samples…</div>
      </div>
    );
  }

  const coreCount = series.at(-1)?.cpu?.length ?? 0;
  const distinctCoreColors = coreCount > 0 && coreCount <= 8;

  const cpuData = series.map((s) => {
    const row = { t: s.t };
    s.cpu.forEach((v, idx) => {
      row[`core${idx}`] = v;
    });
    return row;
  });
  const cpuLines = Array.from({ length: coreCount }, (_, idx) => ({
    key: `core${idx}`,
    label: `Core ${idx}`,
    color: distinctCoreColors ? colors.categorical[idx] : colors.series1,
    opacity: distinctCoreColors ? 1 : 0.35,
    width: distinctCoreColors ? 1.5 : 1,
  }));

  const memData = series.map((s) => ({ t: s.t, mem: s.mem, swap: s.swap }));
  const memLines = [
    { key: "mem", label: "Memory", color: colors.series1 },
    { key: "swap", label: "Swap", color: colors.series2 },
  ];

  const netData = series.map((s) => ({ t: s.t, recv: s.netRecv, sent: s.netSent }));
  const netLines = [
    { key: "recv", label: "Receive", color: colors.series1 },
    { key: "sent", label: "Send", color: colors.series2 },
  ];

  const diskData = series.map((s) => ({ t: s.t, read: s.diskRead, write: s.diskWrite }));
  const diskLines = [
    { key: "read", label: "Read", color: colors.series1 },
    { key: "write", label: "Write", color: colors.series2 },
  ];

  const maxNetRate = Math.max(1024, ...series.flatMap((s) => [s.netRecv, s.netSent]));
  const maxDiskRate = Math.max(1024, ...series.flatMap((s) => [s.diskRead, s.diskWrite]));

  return (
    <div className="grid-2">
      <div className="card">
        <h2>Live CPU per Core</h2>
        {distinctCoreColors ? (
          <div className="legend" style={{ flexWrap: "wrap" }}>
            {cpuLines.map((l) => (
              <span key={l.key}>
                <span className="swatch" style={{ background: l.color }} />
                {l.label}
              </span>
            ))}
          </div>
        ) : (
          <div className="sub" style={{ marginBottom: 8 }}>
            {coreCount} logical cores, dimmed to stay readable
          </div>
        )}
        <StripChart data={cpuData} lines={cpuLines} yDomain={[0, 100]} yFormatter={(v) => `${v}%`} />
      </div>

      <div className="card">
        <h2>Live Memory &amp; Swap</h2>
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
        <StripChart data={memData} lines={memLines} yDomain={[0, 100]} yFormatter={(v) => `${v}%`} />
      </div>

      <div className="card">
        <h2>Network Throughput</h2>
        <div className="legend">
          <span>
            <span className="swatch" style={{ background: colors.series1 }} />
            Receive
          </span>
          <span>
            <span className="swatch" style={{ background: colors.series2 }} />
            Send
          </span>
        </div>
        <StripChart data={netData} lines={netLines} yDomain={[0, maxNetRate]} yFormatter={formatRate} />
      </div>

      <div className="card">
        <h2>Disk I/O</h2>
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
        <StripChart data={diskData} lines={diskLines} yDomain={[0, maxDiskRate]} yFormatter={formatRate} />
      </div>
    </div>
  );
}
