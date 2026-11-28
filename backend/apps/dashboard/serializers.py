from rest_framework import serializers

from apps.tasks.serializers import TaskSerializer


class DashboardSummarySerializer(serializers.Serializer):
    role = serializers.CharField()
    clients = serializers.DictField()
    tasks = serializers.DictField()
    users = serializers.DictField(allow_null=True)
    recent_tasks = TaskSerializer(many=True)
    overdue_tasks = TaskSerializer(many=True)


class DashboardTasksSerializer(serializers.Serializer):
    by_status = serializers.ListField(child=serializers.DictField())
    by_priority = serializers.ListField(child=serializers.DictField())
    by_assignee = serializers.ListField(child=serializers.DictField())
    weekly = serializers.ListField(child=serializers.DictField())
