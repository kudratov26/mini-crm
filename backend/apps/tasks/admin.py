from django.contrib import admin

from .models import Task, TaskComment


class TaskCommentInline(admin.TabularInline):
    model = TaskComment
    extra = 0
    readonly_fields = ("created_at", "updated_at")


@admin.register(Task)
class TaskAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "client",
        "assigned_to",
        "status",
        "priority",
        "due_date",
        "created_by",
    )
    list_filter = ("status", "priority", "created_at", "due_date")
    search_fields = ("title", "description", "client__full_name", "client__company_name")
    readonly_fields = ("created_at", "updated_at")
    inlines = [TaskCommentInline]


@admin.register(TaskComment)
class TaskCommentAdmin(admin.ModelAdmin):
    list_display = ("task", "user", "created_at")
    search_fields = ("comment", "task__title", "user__email")
    readonly_fields = ("created_at", "updated_at")
