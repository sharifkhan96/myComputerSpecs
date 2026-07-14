from django.db import models


class SystemSnapshot(models.Model):
    """A point-in-time recording of live_status(), throttled so the API
    doesn't flood Postgres when the dashboard polls every few seconds."""

    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    cpu_percent = models.FloatField()
    memory_percent = models.FloatField()
    swap_percent = models.FloatField()
    process_count = models.IntegerField()
    thread_count = models.IntegerField()
    payload = models.JSONField()

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"Snapshot {self.created_at:%Y-%m-%d %H:%M:%S} cpu={self.cpu_percent}%"


class AppSetting(models.Model):
    """Singleton row (pk=1) holding user-facing toggles, e.g. whether to
    persist snapshots for long-term history."""

    history_enabled = models.BooleanField(default=False)

    @classmethod
    def current(cls) -> "AppSetting":
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj
