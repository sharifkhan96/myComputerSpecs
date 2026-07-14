from django.urls import path

from . import views

urlpatterns = [
    path("specs/", views.specs_view, name="specs"),
    path("status/", views.status_view, name="status"),
    path("processes/", views.processes_view, name="processes"),
    path("processes/<int:pid>/terminate/", views.terminate_process_view, name="terminate-process"),
    path("processes/<int:pid>/", views.process_detail_view, name="process-detail"),
    path("history/", views.history_view, name="history"),
    path("settings/", views.settings_view, name="settings"),
]
