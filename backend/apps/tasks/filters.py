import django_filters
from django.db.models import Q
from django.utils import timezone

from .models import Task


class TaskFilter(django_filters.FilterSet):
    status = django_filters.CharFilter(field_name="status")
    priority = django_filters.CharFilter(field_name="priority")
    assigned_to = django_filters.UUIDFilter(field_name="assigned_to_id")
    client = django_filters.UUIDFilter(field_name="client_id")
    due_date = django_filters.DateFilter(field_name="due_date")
    due_date_from = django_filters.DateFilter(field_name="due_date", lookup_expr="gte")
    due_date_to = django_filters.DateFilter(field_name="due_date", lookup_expr="lte")
    overdue = django_filters.BooleanFilter(method="filter_overdue")

    class Meta:
        model = Task
        fields = []

    def filter_overdue(self, queryset, name, value):
        today = timezone.localdate()
        closed = [Task.Status.COMPLETED, Task.Status.CANCELLED]
        if value:
            return queryset.filter(due_date__lt=today).exclude(status__in=closed)
        return queryset.filter(
            Q(due_date__gte=today) | Q(due_date__isnull=True) | Q(status__in=closed)
        )
