import { useState } from "react";
import { terminateProcess } from "../api";

function SortableHeader({ label, sortKey, sortBy, onSortChange, className }) {
  return (
    <th
      className={className}
      onClick={() => onSortChange(sortKey)}
      style={{ color: sortBy === sortKey ? "var(--text-primary)" : undefined }}
    >
      {label} {sortBy === sortKey && "▾"}
    </th>
  );
}

export default function ProcessTable({
  processes,
  sortBy,
  onSortChange,
  currentUser,
  onProcessKilled,
  onSelectProcess,
  onShowMore,
  canShowMore,
}) {
  const [pending, setPending] = useState({});

  if (!processes) return <div className="loading">Loading processes…</div>;

  async function handleKill(e, p) {
    e.stopPropagation();
    if (!window.confirm(`Terminate "${p.name}" (PID ${p.pid})?`)) return;
    setPending((s) => ({ ...s, [p.pid]: "working" }));
    try {
      await terminateProcess(p.pid);
      onProcessKilled?.();
      setPending((s) => {
        const next = { ...s };
        delete next[p.pid];
        return next;
      });
    } catch (err) {
      const message = err.response?.data?.detail || "Failed";
      setPending((s) => ({ ...s, [p.pid]: message }));
      setTimeout(() => {
        setPending((s) => {
          const next = { ...s };
          delete next[p.pid];
          return next;
        });
      }, 3000);
    }
  }

  return (
    <div>
      <table className="process-table">
        <thead>
          <tr>
            <SortableHeader label="PID" sortKey="pid" sortBy={sortBy} onSortChange={onSortChange} />
            <SortableHeader label="Name" sortKey="name" sortBy={sortBy} onSortChange={onSortChange} />
            <th>User</th>
            <SortableHeader label="CPU %" sortKey="cpu" sortBy={sortBy} onSortChange={onSortChange} className="num" />
            <SortableHeader label="Mem %" sortKey="mem" sortBy={sortBy} onSortChange={onSortChange} className="num" />
            <SortableHeader
              label="Threads"
              sortKey="threads"
              sortBy={sortBy}
              onSortChange={onSortChange}
              className="num"
            />
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {processes.map((p) => {
            const canKill = currentUser && p.username === currentUser;
            const state = pending[p.pid];
            return (
              <tr key={p.pid} className="clickable-row" onClick={() => onSelectProcess(p.pid)}>
                <td>{p.pid}</td>
                <td>{p.name}</td>
                <td>{p.username}</td>
                <td className="num">{p.cpu_percent.toFixed(1)}</td>
                <td className="num">{p.memory_percent.toFixed(1)}</td>
                <td className="num">{p.num_threads}</td>
                <td>{p.status}</td>
                <td>
                  {canKill ? (
                    <button
                      className="kill-btn"
                      disabled={state === "working"}
                      onClick={(e) => handleKill(e, p)}
                    >
                      {state && state !== "working" ? state : "Kill"}
                    </button>
                  ) : (
                    <span className="muted-inline">system</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {canShowMore && (
        <button className="details-link" style={{ marginTop: 12 }} onClick={onShowMore}>
          Show more ↓
        </button>
      )}
    </div>
  );
}
