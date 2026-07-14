from django.contrib import admin

from .models import AppSetting, SystemSnapshot


@admin.register(SystemSnapshot)
class SystemSnapshotAdmin(admin.ModelAdmin):
    list_display = ("created_at", "cpu_percent", "memory_percent", "process_count")
    ordering = ("-created_at",)


@admin.register(AppSetting)
class AppSettingAdmin(admin.ModelAdmin):
    list_display = ("history_enabled",)
