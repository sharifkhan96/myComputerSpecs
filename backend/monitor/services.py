"""Gathers hardware/software specs and live system conditions via psutil.

psutil's cpu_percent()/Process.cpu_percent() report 0.0 on the very first
call because they measure the delta since the previous call. We prime both
at import time (once, when the Django process starts) so every HTTP request
afterwards returns a real non-blocking reading instead of paying a
time.sleep() per request.
"""

from __future__ import annotations

import getpass
import os
import platform
import socket
import subprocess
import time
from datetime import datetime, timezone

import cpuinfo
import psutil

try:
    import pynvml

    pynvml.nvmlInit()
    _NVML_AVAILABLE = True
except Exception:
    _NVML_AVAILABLE = False

psutil.cpu_percent(percpu=False)
psutil.cpu_percent(percpu=True)
for _proc in psutil.process_iter():
    try:
        _proc.cpu_percent(None)
    except (psutil.NoSuchProcess, psutil.AccessDenied):
        pass

_BOOT_TIME = psutil.boot_time()

# Rate metrics (network/disk throughput) are deltas since the previous
# get_live_status() call, not an absolute psutil reading. Primed here so
# the first request after startup has a baseline to diff against.
_prev_net = psutil.net_io_counters()
_prev_disk = psutil.disk_io_counters()
_prev_sample_time = time.time()


def _bytes_to_gb(n: int) -> float:
    return round(n / (1024**3), 2)


def _iso(ts: float) -> str:
    return datetime.fromtimestamp(ts, tz=timezone.utc).isoformat()


def get_gpu_info() -> list[dict]:
    if _NVML_AVAILABLE:
        gpus = []
        try:
            for i in range(pynvml.nvmlDeviceGetCount()):
                handle = pynvml.nvmlDeviceGetHandleByIndex(i)
                name = pynvml.nvmlDeviceGetName(handle)
                if isinstance(name, bytes):
                    name = name.decode()
                mem = pynvml.nvmlDeviceGetMemoryInfo(handle)
                util = pynvml.nvmlDeviceGetUtilizationRates(handle)
                try:
                    temp = pynvml.nvmlDeviceGetTemperature(handle, pynvml.NVML_TEMPERATURE_GPU)
                except Exception:
                    temp = None
                gpus.append(
                    {
                        "name": name,
                        "load_percent": util.gpu,
                        "memory_used_mb": round(mem.used / (1024**2), 1),
                        "memory_total_mb": round(mem.total / (1024**2), 1),
                        "memory_percent": round(mem.used / mem.total * 100, 1) if mem.total else None,
                        "temperature_c": temp,
                        "source": "nvml",
                    }
                )
            if gpus:
                return gpus
        except Exception:
            pass

    # No NVIDIA driver reachable (common on laptops with only an integrated
    # GPU, or no proprietary driver installed). Fall back to a name-only
    # listing from the PCI bus so the UI still shows *something* useful.
    names = []
    try:
        out = subprocess.run(
            ["lspci"], capture_output=True, text=True, timeout=2, check=False
        ).stdout
        for line in out.splitlines():
            if "VGA compatible controller" in line or "3D controller" in line:
                names.append(line.split(":", 2)[-1].strip())
    except (FileNotFoundError, subprocess.SubprocessError):
        pass

    return [
        {
            "name": name,
            "load_percent": None,
            "memory_used_mb": None,
            "memory_total_mb": None,
            "memory_percent": None,
            "temperature_c": None,
            "source": "lspci",
        }
        for name in names
    ] or [
        {
            "name": "No GPU detected",
            "load_percent": None,
            "memory_used_mb": None,
            "memory_total_mb": None,
            "memory_percent": None,
            "temperature_c": None,
            "source": "none",
        }
    ]


def get_battery_info() -> dict | None:
    try:
        batt = psutil.sensors_battery()
    except Exception:
        return None
    if batt is None:
        return None

    secs_left = batt.secsleft
    if secs_left in (psutil.POWER_TIME_UNLIMITED, psutil.POWER_TIME_UNKNOWN):
        secs_left = None
    return {
        "percent": round(batt.percent, 1),
        "plugged": batt.power_plugged,
        "secs_left": secs_left,
    }


def get_temperatures() -> list[dict]:
    try:
        temps = psutil.sensors_temperatures()
    except Exception:
        temps = None

    result = []
    for chip, entries in (temps or {}).items():
        for e in entries:
            result.append(
                {
                    "label": f"{chip} {e.label}".strip() if e.label else chip,
                    "current": e.current,
                    "high": e.high,
                    "critical": e.critical,
                }
            )
    return result


class ProcessActionError(Exception):
    def __init__(self, message: str, status: int):
        super().__init__(message)
        self.status = status


def terminate_process(pid: int) -> None:
    """Terminate a process, restricted to ones owned by the OS user running
    this server. Never a system/root process, regardless of who's asking."""
    if pid in (os.getpid(), 1):
        raise ProcessActionError("Refusing to terminate this process", 403)

    try:
        proc = psutil.Process(pid)
    except psutil.NoSuchProcess as exc:
        raise ProcessActionError("Process not found", 404) from exc

    if proc.username() != getpass.getuser():
        raise ProcessActionError("Refusing to terminate a process you don't own", 403)

    proc.terminate()


def _is_real_disk(partition) -> bool:
    return partition.fstype not in ("squashfs", "tmpfs", "devtmpfs") and not partition.device.startswith(
        "/dev/loop"
    )


def get_static_specs() -> dict:
    import django

    cpu = cpuinfo.get_cpu_info()
    vm = psutil.virtual_memory()
    swap = psutil.swap_memory()
    partitions = []
    for p in filter(_is_real_disk, psutil.disk_partitions(all=False)):
        try:
            usage = psutil.disk_usage(p.mountpoint)
        except (PermissionError, OSError):
            continue
        partitions.append(
            {
                "device": p.device,
                "mountpoint": p.mountpoint,
                "fstype": p.fstype,
                "total_gb": _bytes_to_gb(usage.total),
            }
        )

    return {
        "hostname": socket.gethostname(),
        "server_user": getpass.getuser(),
        "os": {
            "system": platform.system(),
            "release": platform.release(),
            "version": platform.version(),
            "platform": platform.platform(),
            "architecture": platform.machine(),
        },
        "software": {
            "python_version": platform.python_version(),
            "django_version": django.get_version(),
        },
        "cpu": {
            "brand": cpu.get("brand_raw", "Unknown"),
            "architecture": cpu.get("arch_string_raw"),
            "physical_cores": psutil.cpu_count(logical=False),
            "logical_cores": psutil.cpu_count(logical=True),
            "max_frequency_mhz": getattr(psutil.cpu_freq(), "max", None) if psutil.cpu_freq() else None,
        },
        "memory": {
            "total_gb": _bytes_to_gb(vm.total),
            "swap_total_gb": _bytes_to_gb(swap.total),
        },
        "disks": partitions,
        "gpus": get_gpu_info(),
        "boot_time": _iso(_BOOT_TIME),
    }


def get_live_status() -> dict:
    global _prev_net, _prev_disk, _prev_sample_time

    vm = psutil.virtual_memory()
    swap = psutil.swap_memory()
    freq = psutil.cpu_freq()
    net = psutil.net_io_counters()
    disk_io = psutil.disk_io_counters()
    try:
        load1, load5, load15 = psutil.getloadavg()
    except (OSError, AttributeError):
        load1 = load5 = load15 = None

    now = time.time()
    elapsed = max(now - _prev_sample_time, 0.001)
    net_rate = {
        "recv_bytes_per_sec": max(0.0, (net.bytes_recv - _prev_net.bytes_recv) / elapsed),
        "sent_bytes_per_sec": max(0.0, (net.bytes_sent - _prev_net.bytes_sent) / elapsed),
    }
    if disk_io and _prev_disk:
        disk_rate = {
            "read_bytes_per_sec": max(0.0, (disk_io.read_bytes - _prev_disk.read_bytes) / elapsed),
            "write_bytes_per_sec": max(0.0, (disk_io.write_bytes - _prev_disk.write_bytes) / elapsed),
        }
    else:
        disk_rate = {"read_bytes_per_sec": 0.0, "write_bytes_per_sec": 0.0}
    _prev_net, _prev_disk, _prev_sample_time = net, disk_io, now

    disks = []
    for p in filter(_is_real_disk, psutil.disk_partitions(all=False)):
        try:
            usage = psutil.disk_usage(p.mountpoint)
        except (PermissionError, OSError):
            continue
        disks.append(
            {
                "mountpoint": p.mountpoint,
                "used_gb": _bytes_to_gb(usage.used),
                "total_gb": _bytes_to_gb(usage.total),
                "percent": usage.percent,
            }
        )

    return {
        "timestamp": _iso(time.time()),
        "cpu": {
            "percent": psutil.cpu_percent(percpu=False),
            "per_core_percent": psutil.cpu_percent(percpu=True),
            "current_frequency_mhz": round(freq.current, 1) if freq else None,
            "load_avg_1_5_15": [load1, load5, load15],
        },
        "memory": {
            "total_gb": _bytes_to_gb(vm.total),
            "used_gb": _bytes_to_gb(vm.used),
            "available_gb": _bytes_to_gb(vm.available),
            "percent": vm.percent,
        },
        "swap": {
            "used_gb": _bytes_to_gb(swap.used),
            "total_gb": _bytes_to_gb(swap.total),
            "percent": swap.percent,
        },
        "disks": disks,
        "network": {
            "bytes_sent_gb": _bytes_to_gb(net.bytes_sent),
            "bytes_recv_gb": _bytes_to_gb(net.bytes_recv),
            **net_rate,
        },
        "disk_io": disk_rate,
        "gpus": get_gpu_info(),
        "battery": get_battery_info(),
        "temperatures": get_temperatures(),
        "process_count": len(psutil.pids()),
        "thread_count": sum(
            p.info["num_threads"] or 0
            for p in psutil.process_iter(attrs=["num_threads"])
            if p.info["num_threads"]
        ),
        "uptime_seconds": int(time.time() - _BOOT_TIME),
        "users": [u.name for u in psutil.users()],
    }


_PROCESS_SORT_KEYS = {
    "cpu": ("cpu_percent", True),
    "mem": ("memory_percent", True),
    "threads": ("num_threads", True),
    "pid": ("pid", False),
    "name": ("name", False),
}


def get_top_processes(limit: int = 10, sort_by: str = "cpu") -> list[dict]:
    sort_key, reverse = _PROCESS_SORT_KEYS.get(sort_by, _PROCESS_SORT_KEYS["cpu"])
    procs = []
    for p in psutil.process_iter(
        attrs=["pid", "name", "username", "status", "num_threads", "create_time"]
    ):
        try:
            info = p.info
            info["cpu_percent"] = p.cpu_percent(None)
            info["memory_percent"] = round(p.memory_percent(), 2)
            procs.append(info)
        except (psutil.NoSuchProcess, psutil.AccessDenied, psutil.ZombieProcess):
            continue

    default = "" if sort_key == "name" else 0
    procs.sort(key=lambda x: x.get(sort_key) if x.get(sort_key) is not None else default, reverse=reverse)
    return procs[:limit]


def _safe(fn):
    try:
        return fn()
    except (psutil.AccessDenied, psutil.NoSuchProcess, OSError):
        return None


def get_process_detail(pid: int) -> dict:
    try:
        p = psutil.Process(pid)
    except psutil.NoSuchProcess as exc:
        raise ProcessActionError("Process not found", 404) from exc

    with p.oneshot():
        mem = _safe(p.memory_info)
        cmdline = _safe(p.cmdline)
        open_files = _safe(p.open_files)
        connections = _safe(p.net_connections)
        memory_percent = _safe(p.memory_percent)
        create_time = _safe(p.create_time)

        return {
            "pid": p.pid,
            "ppid": _safe(p.ppid),
            "name": _safe(p.name),
            "username": _safe(p.username),
            "status": _safe(p.status),
            "nice": _safe(p.nice),
            "num_threads": _safe(p.num_threads),
            "cpu_percent": _safe(lambda: p.cpu_percent(None)),
            "memory_percent": round(memory_percent, 2) if memory_percent is not None else None,
            "memory_rss_mb": round(mem.rss / (1024**2), 2) if mem else None,
            "memory_vms_mb": round(mem.vms / (1024**2), 2) if mem else None,
            "create_time": _iso(create_time) if create_time else None,
            "cmdline": " ".join(cmdline) if cmdline else None,
            "exe": _safe(p.exe),
            "cwd": _safe(p.cwd),
            "num_fds": _safe(p.num_fds) if hasattr(p, "num_fds") else None,
            "open_files_count": len(open_files) if open_files is not None else None,
            "connections_count": len(connections) if connections is not None else None,
        }
