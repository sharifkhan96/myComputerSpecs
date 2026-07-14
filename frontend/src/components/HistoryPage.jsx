import { useEffect, useState } from "react";
import StripChart from "./StripChart";
import { useThemeColors } from "../hooks/useThemeColors";
import { fetchHistory, fetchSettings, updateSettings } from "../api";

const RANGES = [
  { key: "24h", label: "Today" },
  { key: "7d", label: "Week" },
  { key: "30d", label: "Month" },
  { key: "1y", label: "Year" },
];

export default function HistoryPage() {
  const colors = useThemeColors();
  const [historyEnabled, setHistoryEnabled] = useState(null);
  const [range, setRange] = useState("24h");
  const [history, setHistory] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchSettings().then((s) => setHistoryEnabled(s.history_enabled));
  }, []);

  useEffect(() => {
    setHistory(null);
    fetchHistory({ range })
      .then(setHistory)
      .catch((e) => setError(e));
  }, [range]);

  async function handleToggle(e) {
    const next = e.target.checked;
    setHistoryEnabled(next);
    try {
      await updateSettings(next);
    } catch {
      setHistoryEnabled(!next);
    }
  }

  const data = (history || []).map((row) => ({
    t: row.created_at,
    cpu: row.cpu_percent,
    mem: row.memory_percent,
    swap: row.swap_percent,
  }));
  const lines = [
    { key: "cpu", label: "CPU %", color: colors.series1 },
    { key: "mem", label: "Memory %", color: colors.series2 },
  ];

  return (
    <>
      <div className="card">
        <label className="settings-checkbox">
          <input type="checkbox" checked={historyEnabled ?? false} onChange={handleToggle} disabled={historyEnabled === null} />
          Save today's data for future history
        </label>
        <div className="sub" style={{ marginTop: 6 }}>
          When off, live stats still work but nothing is written to Postgres. Turn this
          on to start building the long-term charts below.
        </div>
      </div>

      <div className="card">
        <div className="card-header-row">
          <h2>History</h2>
          <div className="range-tabs">
            {RANGES.map((r) => (
              <button
                key={r.key}
                className={r.key === range ? "range-tab active" : "range-tab"}
                onClick={() => setRange(r.key)}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {error && <div className="error-banner">Couldn't load history ({error.message}).</div>}
        {!error && !history && <div className="loading">Loading…</div>}
        {!error && history && history.length === 0 && (
          <div className="loading">
            {historyEnabled
              ? "No data yet for this range, check back once the dashboard has been running a while."
              : "No data recorded yet, and history collection is currently off. Enable the checkbox above to start recording."}
          </div>
        )}
        {!error && history && history.length > 0 && (
          <>
            {historyEnabled === false && (
              <div className="sub" style={{ marginBottom: 10 }}>
                History collection is currently off, showing data recorded while it was previously enabled.
              </div>
            )}
            <div className="legend">
              <span>
                <span className="swatch" style={{ background: colors.series1 }} />
                CPU %
              </span>
              <span>
                <span className="swatch" style={{ background: colors.series2 }} />
                Memory %
              </span>
            </div>
            <StripChart data={data} lines={lines} yDomain={[0, 100]} yFormatter={(v) => `${v}%`} height={320} />
          </>
        )}
      </div>
    </>
  );
}
