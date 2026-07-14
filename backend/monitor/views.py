from django.conf import settings
from django.db.models import Avg
from django.db.models.functions import TruncDay, TruncHour
from django.utils import timezone
from rest_framework.decorators import api_view
from rest_framework.response import Response

from . import services
from .models import AppSetting, SystemSnapshot
from .serializers import SystemSnapshotSerializer

# range key -> (how far back to look, bucket truncation or None for raw rows)
HISTORY_RANGE_PRESETS = {
    "1h": (timezone.timedelta(hours=1), None),
    "24h": (timezone.timedelta(hours=24), None),
    "7d": (timezone.timedelta(days=7), TruncHour),
    "30d": (timezone.timedelta(days=30), TruncHour),
    "1y": (timezone.timedelta(days=365), TruncDay),
}


@api_view(["GET"])
def specs_view(request):
    return Response(services.get_static_specs())


@api_view(["GET"])
def status_view(request):
    status_data = services.get_live_status()
    _maybe_persist_snapshot(status_data)
    return Response(status_data)


@api_view(["GET"])
def processes_view(request):
    limit = int(request.query_params.get("limit", 10))
    sort_by = request.query_params.get("sort_by", "cpu")
    return Response(services.get_top_processes(limit=limit, sort_by=sort_by))


@api_view(["GET"])
def process_detail_view(request, pid):
    try:
        detail = services.get_process_detail(pid)
    except services.ProcessActionError as exc:
        return Response({"detail": str(exc)}, status=exc.status)
    return Response(detail)


@api_view(["POST"])
def terminate_process_view(request, pid):
    try:
        services.terminate_process(pid)
    except services.ProcessActionError as exc:
        return Response({"detail": str(exc)}, status=exc.status)
    return Response({"detail": "terminated"})


@api_view(["GET"])
def history_view(request):
    range_key = request.query_params.get("range")
    if range_key in HISTORY_RANGE_PRESETS:
        delta, trunc = HISTORY_RANGE_PRESETS[range_key]
    else:
        minutes = int(request.query_params.get("minutes", 15))
        delta, trunc = timezone.timedelta(minutes=minutes), None

    since = timezone.now() - delta
    qs = SystemSnapshot.objects.filter(created_at__gte=since).order_by("created_at")

    if trunc is None:
        return Response(SystemSnapshotSerializer(qs, many=True).data)

    bucketed = (
        qs.annotate(bucket=trunc("created_at"))
        .values("bucket")
        .annotate(
            cpu_percent=Avg("cpu_percent"),
            memory_percent=Avg("memory_percent"),
            swap_percent=Avg("swap_percent"),
            process_count=Avg("process_count"),
            thread_count=Avg("thread_count"),
        )
        .order_by("bucket")
    )
    data = [
        {
            "created_at": row["bucket"],
            "cpu_percent": round(row["cpu_percent"], 2),
            "memory_percent": round(row["memory_percent"], 2),
            "swap_percent": round(row["swap_percent"], 2),
            "process_count": round(row["process_count"]),
            "thread_count": round(row["thread_count"]),
        }
        for row in bucketed
    ]
    return Response(data)


@api_view(["GET", "POST"])
def settings_view(request):
    setting = AppSetting.current()
    if request.method == "POST":
        setting.history_enabled = bool(request.data.get("history_enabled"))
        setting.save()
    return Response({"history_enabled": setting.history_enabled})


def _maybe_persist_snapshot(status_data: dict) -> None:
    """Throttled write: only store a snapshot if enough time has passed
    since the last one, so polling the dashboard doesn't flood the table.
    Persistence is opt-in via AppSetting.history_enabled (the "save my data
    for future history" checkbox on the frontend)."""
    if not AppSetting.current().history_enabled:
        return

    last = SystemSnapshot.objects.order_by("-created_at").first()
    min_interval = settings.SNAPSHOT_MIN_INTERVAL_SECONDS
    if last and (timezone.now() - last.created_at).total_seconds() < min_interval:
        return

    SystemSnapshot.objects.create(
        cpu_percent=status_data["cpu"]["percent"],
        memory_percent=status_data["memory"]["percent"],
        swap_percent=status_data["swap"]["percent"],
        process_count=status_data["process_count"],
        thread_count=status_data["thread_count"],
        payload=status_data,
    )
