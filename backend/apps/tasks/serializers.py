from django.utils import timezone
from rest_framework import serializers

from apps.accounts.models import User

from .models import Task, TaskComment


class TaskSerializer(serializers.ModelSerializer):
    client_name = serializers.CharField(source="client.full_name", read_only=True)
    client_company = serializers.CharField(source="client.company_name", read_only=True)
    assigned_to_name = serializers.SerializerMethodField()
    assigned_to_initials = serializers.SerializerMethodField()
    created_by_name = serializers.CharField(source="created_by.full_name", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    priority_display = serializers.CharField(source="get_priority_display", read_only=True)
    is_overdue = serializers.BooleanField(read_only=True)
    comments_count = serializers.SerializerMethodField()

    class Meta:
        model = Task
        fields = (
            "id",
            "title",
            "description",
            "client",
            "client_name",
            "client_company",
            "assigned_to",
            "assigned_to_name",
            "assigned_to_initials",
            "created_by",
            "created_by_name",
            "status",
            "status_display",
            "priority",
            "priority_display",
            "due_date",
            "is_overdue",
            "comments_count",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_by", "created_at", "updated_at")

    def get_assigned_to_name(self, obj) -> str | None:
        return obj.assigned_to.full_name if obj.assigned_to else None

    def get_assigned_to_initials(self, obj) -> str | None:
        return obj.assigned_to.initials if obj.assigned_to else None

    def get_comments_count(self, obj) -> int:
        annotated = getattr(obj, "comments_count", None)
        if annotated is not None:
            return annotated
        return obj.comments.count()

    def validate_client(self, client):
        if client.is_deleted:
            raise serializers.ValidationError(
                "O'chirilgan mijozga topshiriq biriktirib bo'lmaydi."
            )
        user = self.context["request"].user
        if user.role == "manager" and client.created_by_id != user.id:
            raise serializers.ValidationError("Bu mijoz sizga tegishli emas.")
        return client

    def validate_assigned_to(self, employee):
        if employee is None:
            return employee
        if not employee.is_active:
            raise serializers.ValidationError("Faolsizlantirilgan xodimga topshiriq berilmaydi.")
        if employee.role != User.Role.EMPLOYEE:
            raise serializers.ValidationError(
                "Topshiriq faqat employee rolidagi xodimga biriktiriladi."
            )
        return employee


class TaskStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = Task
        fields = ("status",)


class TaskAssignSerializer(serializers.ModelSerializer):
    assigned_to = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.filter(role=User.Role.EMPLOYEE, is_active=True),
        allow_null=True,
        required=True,
    )

    class Meta:
        model = Task
        fields = ("assigned_to",)


class TaskCommentSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source="user.full_name", read_only=True)
    user_role = serializers.CharField(source="user.role", read_only=True)
    user_initials = serializers.CharField(source="user.initials", read_only=True)
    is_own = serializers.SerializerMethodField()

    class Meta:
        model = TaskComment
        fields = (
            "id",
            "task",
            "user",
            "user_name",
            "user_role",
            "user_initials",
            "comment",
            "is_own",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "task", "user", "created_at", "updated_at")

    def get_is_own(self, obj) -> bool:
        request = self.context.get("request")
        return bool(request and request.user.is_authenticated and obj.user_id == request.user.id)

    def validate_comment(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Izoh bo'sh bo'lishi mumkin emas.")
        return value


class TaskCommentCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = TaskComment
        fields = ("comment",)

    def validate_comment(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Izoh bo'sh bo'lishi mumkin emas.")
        return value


class TaskCommentUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = TaskComment
        fields = ("comment",)

    def validate_comment(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Izoh bo'sh bo'lishi mumkin emas.")
        return value


def overdue_queryset(qs):
    today = timezone.localdate()
    return qs.filter(due_date__lt=today).exclude(
        status__in=[Task.Status.COMPLETED, Task.Status.CANCELLED]
    )
