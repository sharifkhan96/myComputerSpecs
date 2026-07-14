import { useEffect, useState } from "react";
import "./App.css";
import { fetchProcesses, fetchSpecs, fetchStatus } from "./api";
import BatteryCard from "./components/BatteryCard";
import CpuDetailModal from "./components/CpuDetailModal";
import DiskBars from "./components/DiskBars";
import DiskDetailModal from "./components/DiskDetailModal";
import GpuCards from "./components/GpuCards";
import GpuDetailModal from "./components/GpuDetailModal";
import HistoryPage from "./components/HistoryPage";
import LiveMonitors from "./components/LiveMonitors";
import MemoryDetailModal from "./components/MemoryDetailModal";
import ProcessDetailModal from "./components/ProcessDetailModal";
import ProcessTable from "./components/ProcessTable";
import SensorsCard from "./components/SensorsCard";
import StatTile from "./components/StatTile";
import { usePolling } from "./hooks/usePolling";

const LIVE_SERIES_MAX_POINTS = 90;
const PROCESS_LIMIT_STEP = 12;
const PROCESS_LIMIT_MAX = 60;

function formatUptime(seconds) {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${d}d ${h}h ${m}m`;
}

function Dashboard({ specs, status, statusError, liveSeries, modal, setModal }) {
  const [sortBy, setSortBy] = useState("cpu");
  const [processLimit, setProcessLimit] = useState(PROCESS_LIMIT_STEP);

  const { data: processes, refetch: refetchProcesses } = usePolling(
    () => fetchProcesses(processLimit, sortBy),
    3000,
    [sortBy, processLimit],
  );

  return (
    <>
      {statusError && (
        <div className="error-banner">
          Can't reach the backend API ({statusError.message}). Is the Django server running?
        </div>
      )}

      <div className="tile-grid">
        <StatTile
          label="CPU Load"
          value={status ? `${status.cpu.percent.toFixed(1)}%` : "…"}
          percent={status?.cpu.percent}
          sub={status ? `${status.cpu.current_frequency_mhz ?? "?"} MHz` : ""}
          onClick={() => setModal({ type: "cpu" })}
        />
        <StatTile
          label="Memory"
          value={status ? `${status.memory.percent.toFixed(1)}%` : "…"}
          percent={status?.memory.percent}
          sub={status ? `${status.memory.used_gb} / ${status.memory.total_gb} GB` : ""}
          onClick={() => setModal({ type: "memory", focus: "memory" })}
        />
        <StatTile
          label="Swap"
          value={status ? `${status.swap.percent.toFixed(1)}%` : "…"}
          percent={status?.swap.percent}
          sub={status ? `${status.swap.used_gb} / ${status.swap.total_gb} GB` : ""}
          onClick={() => setModal({ type: "memory", focus: "swap" })}
        />
        <StatTile
          label="Load Avg (1m)"
          value={status ? status.cpu.load_avg_1_5_15[0]?.toFixed(2) : "…"}
          sub={
            status
              ? `5m ${status.cpu.load_avg_1_5_15[1]?.toFixed(2)} · 15m ${status.cpu.load_avg_1_5_15[2]?.toFixed(2)}`
              : ""
          }
          onClick={() => setModal({ type: "cpu" })}
        />
        <StatTile label="Processes" value={status?.process_count ?? "…"} />
        <StatTile label="Threads" value={status?.thread_count ?? "…"} />
      </div>

      <LiveMonitors series={liveSeries} />

      <div className="grid-2">
        <div className="card clickable" onClick={() => setModal({ type: "disk" })}>
          <div className="card-header-row">
            <h2>Disks</h2>
            <span className="details-link">Details →</span>
          </div>
          <DiskBars disks={status?.disks} />
        </div>
        <div className="card clickable" onClick={() => setModal({ type: "gpu" })}>
          <div className="card-header-row">
            <h2>GPU</h2>
            <span className="details-link">Details →</span>
          </div>
          <GpuCards gpus={status?.gpus} />
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2>Battery</h2>
          <BatteryCard battery={status?.battery} />
        </div>
        <div className="card">
          <h2>Temperature Sensors</h2>
          <SensorsCard temperatures={status?.temperatures} />
        </div>
      </div>

      <div className="card">
        <h2>Top Processes</h2>
        <ProcessTable
          processes={processes}
          sortBy={sortBy}
          onSortChange={setSortBy}
          currentUser={specs?.server_user}
          onProcessKilled={refetchProcesses}
          onSelectProcess={(pid) => setModal({ type: "process", pid })}
          onShowMore={() => setProcessLimit((n) => Math.min(PROCESS_LIMIT_MAX, n + PROCESS_LIMIT_STEP))}
          canShowMore={processLimit < PROCESS_LIMIT_MAX}
        />
      </div>
    </>
  );
}

function App() {
  const [tab, setTab] = useState("dashboard");
  const [liveSeries, setLiveSeries] = useState([]);
  const [modal, setModal] = useState(null);

  const { data: specs } = usePolling(fetchSpecs, 60000, []);
  const { data: status, error: statusError } = usePolling(fetchStatus, 2000, []);

  useEffect(() => {
    if (!status) return;
    setLiveSeries((prev) => {
      const next = [
        ...prev,
        {
          t: status.timestamp,
          cpu: status.cpu.per_core_percent,
          cpuOverall: status.cpu.percent,
          mem: status.memory.percent,
          swap: status.swap.percent,
          netRecv: status.network.recv_bytes_per_sec,
          netSent: status.network.sent_bytes_per_sec,
          diskRead: status.disk_io.read_bytes_per_sec,
          diskWrite: status.disk_io.write_bytes_per_sec,
        },
      ];
      return next.length > LIVE_SERIES_MAX_POINTS ? next.slice(-LIVE_SERIES_MAX_POINTS) : next;
    });
  }, [status]);

  const closeModal = () => setModal(null);

  return (
    <div className="app">
      <header className="app-header">
        <h1>{specs?.hostname ?? "My Computer Specs"}</h1>
        <div className="meta">
          {specs && (
            <>
              <span>{specs.os.platform}</span>
              <span>{specs.cpu.brand}</span>
              <span>
                {specs.cpu.physical_cores}c / {specs.cpu.logical_cores}t
              </span>
              {status && <span>Uptime {formatUptime(status.uptime_seconds)}</span>}
            </>
          )}
        </div>
      </header>

      <nav className="tab-nav">
        <button className={tab === "dashboard" ? "active" : ""} onClick={() => setTab("dashboard")}>
          Dashboard
        </button>
        <button className={tab === "history" ? "active" : ""} onClick={() => setTab("history")}>
          History
        </button>
      </nav>

      {tab === "dashboard" ? (
        <Dashboard
          specs={specs}
          status={status}
          statusError={statusError}
          liveSeries={liveSeries}
          modal={modal}
          setModal={setModal}
        />
      ) : (
        <HistoryPage />
      )}

      {modal?.type === "cpu" && (
        <CpuDetailModal onClose={closeModal} liveSeries={liveSeries} status={status} specs={specs} />
      )}
      {modal?.type === "memory" && (
        <MemoryDetailModal onClose={closeModal} liveSeries={liveSeries} status={status} focus={modal.focus} />
      )}
      {modal?.type === "disk" && <DiskDetailModal onClose={closeModal} liveSeries={liveSeries} status={status} />}
      {modal?.type === "gpu" && <GpuDetailModal onClose={closeModal} status={status} />}
      {modal?.type === "process" && (
        <ProcessDetailModal
          pid={modal.pid}
          onClose={closeModal}
          currentUser={specs?.server_user}
          onKilled={() => {}}
        />
      )}
    </div>
  );
}

export default App;
