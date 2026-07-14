from rest_framework import serializers

from .models import SystemSnapshot


class SystemSnapshotSerializer(serializers.ModelSerializer):
    class Meta:
        model = SystemSnapshot
        fields = [
            "id",
            "created_at",
            "cpu_percent",
            "memory_percent",
            "swap_percent",
            "process_count",
            "thread_count",
        ]
