import { useState } from "react";
import Modal from "./Modal";
import { useFetchOnce } from "../hooks/useFetchOnce";
import { fetchProcessDetail, terminateProcess } from "../api";

function Row({ label, value }) {
  if (value == null || value === "") return null;
  return (
    <div className="row">
      <span className="k">{label}</span>
      <span className="v">{value}</span>
    </div>
  );
}

export default function ProcessDetailModal({ pid, onClose, currentUser, onKilled }) {
  const { data: detail, error } = useFetchOnce(() => fetchProcessDetail(pid), [pid]);
  const [killState, setKillState] = useState(null);

  async function handleKill() {
    if (!window.confirm(`Terminate "${detail.name}" (PID ${pid})?`)) return;
    setKillState("working");
    try {
      await terminateProcess(pid);
      onKilled?.();
      onClose();
    } catch (err) {
      setKillState(err.response?.data?.detail || "Failed");
    }
  }

  return (
    <Modal title={`Process ${pid}`} onClose={onClose}>
      {error && <div className="error-banner">Couldn't load this process, it may have already exited.</div>}
      {!detail && !error && <div className="loading">Loading…</div>}
      {detail && (
        <>
          <div className="detail-grid">
            <div className="item">
              <div className="label">CPU</div>
              <div className="value">{detail.cpu_percent?.toFixed(1)}%</div>
            </div>
            <div className="item">
              <div className="label">Memory</div>
              <div className="value">{detail.memory_percent?.toFixed(1)}%</div>
            </div>
            <div className="item">
              <div className="label">Threads</div>
              <div className="value">{detail.num_threads}</div>
            </div>
            <div className="item">
              <div className="label">Status</div>
              <div className="value" style={{ fontSize: 14 }}>
                {detail.status}
              </div>
            </div>
          </div>

          <div className="kv-list">
            <Row label="Name" value={detail.name} />
            <Row label="User" value={detail.username} />
            <Row label="PPID" value={detail.ppid} />
            <Row label="Nice" value={detail.nice} />
            <Row label="RSS" value={detail.memory_rss_mb != null ? `${detail.memory_rss_mb} MB` : null} />
            <Row label="VMS" value={detail.memory_vms_mb != null ? `${detail.memory_vms_mb} MB` : null} />
            <Row label="Started" value={detail.create_time} />
            <Row label="Executable" value={detail.exe} />
            <Row label="CWD" value={detail.cwd} />
            <Row label="Open FDs" value={detail.num_fds} />
            <Row label="Open Files" value={detail.open_files_count} />
            <Row label="Connections" value={detail.connections_count} />
            <Row label="Command" value={detail.cmdline} />
          </div>

          {currentUser && detail.username === currentUser && (
            <div>
              <button className="kill-btn" disabled={killState === "working"} onClick={handleKill}>
                {killState && killState !== "working" ? killState : "Terminate Process"}
              </button>
            </div>
          )}
        </>
      )}
    </Modal>
  );
}
