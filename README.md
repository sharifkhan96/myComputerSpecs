# mycomputerspecs

A small dashboard for live system specs and conditions: CPU load (overall,
per-core, and as scrolling strip charts), RAM/swap, disk usage and I/O
throughput, network throughput, GPU, battery, temperature sensors,
thread/process counts, and a sortable, drill-down, killable process table.

- **Backend**: Django + Django REST Framework, gathers stats via `psutil` /
  `py-cpuinfo` / `nvidia-ml-py` (falls back to `lspci` if no NVIDIA driver is
  reachable), running inside a Python venv.
- **Frontend**: React (Vite). Two tabs:
  - **Dashboard**: live meters, four real-time scrolling strip charts
    (per-core CPU, memory/swap, network I/O, disk I/O). Clicking the CPU,
    Memory, Swap, Disks, or GPU cards opens a detail modal with a bigger
    chart, related sensors, and (for CPU/Memory) the top processes driving
    that metric. Clicking a process row opens its own detail modal (cmdline,
    RSS/VMS, open files, connections, parent PID, etc.), with a "Show more"
    button and full column sorting (PID, name, CPU, memory, threads) on the
    table itself.
  - **History**: day/week/month/year charts backed by Postgres, plus a
    checkbox controlling whether snapshots get persisted at all (see below).
- **Database**: Postgres, run via Docker Compose on port `5434` (chosen to
  avoid colliding with other local Postgres instances/containers).

## Setup

```bash
# 1. Postgres (Docker)
docker compose up -d

# 2. Backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
cp backend/.env.example backend/.env   # adjust if needed
cd backend
python manage.py migrate
python manage.py runserver 127.0.0.1:8000

# 3. Frontend (separate terminal)
cd frontend
npm install
npm run dev   # http://localhost:5183
```

## API

| Endpoint | Description |
|---|---|
| `GET /api/specs/` | Static hardware/software specs (CPU model, cores, RAM/disk/GPU sizes, OS, Python/Django versions, `server_user`) |
| `GET /api/status/` | Live conditions: CPU %, per-core %, RAM/swap, disk usage, network + disk throughput (bytes/sec), GPU load, battery, temperature sensors, process/thread counts, uptime. Also persists a throttled snapshot (if history is enabled, see `/api/settings/`) |
| `GET /api/processes/?limit=10&sort_by=cpu\|mem\|pid\|name\|threads` | Top processes, sortable by any of those keys |
| `GET /api/processes/<pid>/` | Full detail for one process: cmdline, ppid, nice, RSS/VMS, exe, cwd, open FDs/files, connection count |
| `POST /api/processes/<pid>/terminate/` | Terminate a process, restricted to ones owned by the server's OS user; refuses pid 1 and itself |
| `GET /api/history/?range=1h\|24h\|7d\|30d\|1y` | Snapshot history from Postgres: raw rows for `1h`/`24h`, hourly averages for `7d`/`30d`, daily averages for `1y` (a `?minutes=N` param also still works for arbitrary raw-row windows) |
| `GET/POST /api/settings/` | Read/set `{"history_enabled": bool}`, the "save today's data for future history" checkbox; snapshot persistence is off by default and opt-in |

## Notes

- GPU stats use NVIDIA's NVML when a driver is reachable; otherwise the GPU
  card falls back to a name-only listing parsed from `lspci` (works for both
  integrated and discrete GPUs on Linux, utilization just won't be available).
- Postgres runs in Docker to avoid clashing with any Postgres already
  listening on 5432 locally; the app itself (Django, React) runs directly on
  the host inside the venv/npm toolchain.
- The "Kill" button in the process table only appears for processes owned by
  the same OS user running the Django server (never root/system processes),
  and always asks for confirmation before terminating.
- Battery/temperature sensors depend on what `psutil` can read from the host
  (`/sys/class/power_supply`, `/sys/class/hwmon` on Linux). On a desktop or a
  VM without exposed sensors, those cards just report "not detected".

## Some of the cool pictures of my sytem :)
<img width="1730" height="1004" alt="Screenshot from 2026-07-14 15-44-48" src="https://github.com/user-attachments/assets/efca8b70-3e4e-4c68-9d61-576d837afe65" />
<img width="1763" height="1015" alt="Screenshot from 2026-07-14 15-44-53" src="https://github.com/user-attachments/assets/514a252f-9b37-432f-85e7-0946e82ba536" />
<img width="1776" height="1013" alt="Screenshot from 2026-07-14 15-44-59" src="https://github.com/user-attachments/assets/d15acd4e-b92a-4e85-9db1-876d18923d9b" />

