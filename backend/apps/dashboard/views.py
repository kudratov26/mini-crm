from datetime import timedelta

from django.db.models import Count, Q
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.tasks.models import Task
from apps.tasks.serializers import TaskSerializer
from apps.tasks.services import visible_clients, visible_tasks

from .serializers import DashboardSummarySerializer, DashboardTasksSerializer


class DashboardSummaryView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        tags=["Dashboard"],
        summary="Rolga mos umumiy statistika",
        responses={200: DashboardSummarySerializer},
    )
    def get(self, request):
        user = request.user
        today = timezone.localdate()
        tasks = visible_tasks(user).select_related(
            "client", "assigned_to", "created_by"
        )
        closed = [Task.Status.COMPLETED, Task.Status.CANCELLED]

        aggregates = tasks.aggregate(
            total=Count("id"),
            new=Count("id", filter=Q(status=Task.Status.NEW)),
            in_progress=Count("id", filter=Q(status=Task.Status.IN_PROGRESS)),
            completed=Count("id", filter=Q(status=Task.Status.COMPLETED)),
            cancelled=Count("id", filter=Q(status=Task.Status.CANCELLED)),
        )
        overdue_count = tasks.filter(due_date__lt=today).exclude(status__in=closed).count()
        total = aggregates["total"]
        completed = aggregates["completed"]
        aggregates["overdue"] = overdue_count
        aggregates["completion_rate"] = round(completed * 100 / total) if total else 0

        clients_qs = visible_clients(user)
        client_total = clients_qs.count()
        client_new = clients_qs.filter(
            created_at__year=today.year, created_at__month=today.month
        ).count()

        users_payload = None
        if user.role == User.Role.ADMIN:
            users_payload = {
                "total": User.objects.count(),
                "active": User.objects.filter(is_active=True).count(),
                "admins": User.objects.filter(role=User.Role.ADMIN).count(),
                "managers": User.objects.filter(role=User.Role.MANAGER).count(),
                "employees": User.objects.filter(role=User.Role.EMPLOYEE).count(),
            }

        recent_tasks = tasks.order_by("-created_at")[:5]
        overdue_tasks = (
            tasks.filter(due_date__lt=today)
            .exclude(status__in=closed)
            .order_by("due_date")[:5]
        )
        context = {"request": request}

        return Response(
            {
                "role": user.role,
                "clients": {"total": client_total, "new_this_month": client_new},
                "tasks": aggregates,
                "users": users_payload,
                "recent_tasks": TaskSerializer(
                    recent_tasks, many=True, context=context
                ).data,
                "overdue_tasks": TaskSerializer(
                    overdue_tasks, many=True, context=context
                ).data,
            }
        )


class DashboardTasksView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        tags=["Dashboard"],
        summary="Rolga mos topshiriqlar diagrammasi ma'lumotlari",
        responses={200: DashboardTasksSerializer},
    )
    def get(self, request):
        user = request.user
        tasks = visible_tasks(user)

        status_counts = {
            row["status"]: row["count"]
            for row in tasks.values("status").annotate(count=Count("id"))
        }
        by_status = [
            {
                "status": value,
                "label": label,
                "count": status_counts.get(value, 0),
            }
            for value, label in Task.Status.choices
        ]

        priority_counts = {
            row["priority"]: row["count"]
            for row in tasks.values("priority").annotate(count=Count("id"))
        }
        by_priority = [
            {
                "priority": value,
                "label": label,
                "count": priority_counts.get(value, 0),
            }
            for value, label in Task.Priority.choices
        ]

        by_assignee = []
        if user.role in {User.Role.ADMIN, User.Role.MANAGER}:
            rows = (
                tasks.values(
                    "assigned_to_id",
                    "assigned_to__first_name",
                    "assigned_to__last_name",
                )
                .annotate(count=Count("id"))
                .order_by("-count")[:8]
            )
            for row in rows:
                name = " ".join(
                    filter(
                        None,
                        [
                            row["assigned_to__first_name"],
                            row["assigned_to__last_name"],
                        ],
                    )
                )
                by_assignee.append(
                    {
                        "id": row["assigned_to_id"],
                        "name": name or "Biriktirilmagan",
                        "count": row["count"],
                    }
                )

        today = timezone.localdate()
        weekly = []
        for offset in range(6, -1, -1):
            day = today - timedelta(days=offset)
            weekly.append(
                {
                    "date": day.isoformat(),
                    "created": tasks.filter(created_at__date=day).count(),
                    "completed": tasks.filter(
                        status=Task.Status.COMPLETED, updated_at__date=day
                    ).count(),
                }
            )

        return Response(
            {
                "by_status": by_status,
                "by_priority": by_priority,
                "by_assignee": by_assignee,
                "weekly": weekly,
            }
        )
