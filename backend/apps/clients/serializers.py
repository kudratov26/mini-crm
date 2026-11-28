from rest_framework import serializers

from .models import Client


class ClientSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(source="created_by.full_name", read_only=True)
    tasks_count = serializers.SerializerMethodField()

    class Meta:
        model = Client
        fields = (
            "id",
            "full_name",
            "company_name",
            "phone",
            "email",
            "address",
            "description",
            "created_by",
            "created_by_name",
            "is_deleted",
            "tasks_count",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "created_by",
            "is_deleted",
            "created_at",
            "updated_at",
        )

    def get_tasks_count(self, obj) -> int:
        annotated = getattr(obj, "tasks_count", None)
        if annotated is not None:
            return annotated
        return obj.tasks.count()
