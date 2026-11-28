from datetime import timedelta

from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.common.testing import make_user
from apps.clients.models import Client
from apps.tasks.models import Task


class DashboardTests(APITestCase):
    def setUp(self):
        self.admin = make_user("admin@example.com", User.Role.ADMIN)
        self.manager = make_user("manager@example.com", User.Role.MANAGER)
        self.manager2 = make_user("manager2@example.com", User.Role.MANAGER)
        self.employee = make_user("employee@example.com", User.Role.EMPLOYEE)
        self.employee2 = make_user("employee2@example.com", User.Role.EMPLOYEE)
        self.client1 = Client.objects.create(
            full_name="Client One", created_by=self.manager
        )
        self.client2 = Client.objects.create(
            full_name="Client Two", created_by=self.manager2
        )
        today = timezone.localdate()
        self.t1 = Task.objects.create(
            title="Task 1",
            client=self.client1,
            assigned_to=self.employee,
            created_by=self.manager,
            status=Task.Status.NEW,
            priority=Task.Priority.HIGH,
            due_date=today + timedelta(days=1),
        )
        self.t2 = Task.objects.create(
            title="Task 2",
            client=self.client1,
            assigned_to=self.employee,
            created_by=self.manager,
            status=Task.Status.IN_PROGRESS,
            priority=Task.Priority.URGENT,
            due_date=today - timedelta(days=2),
        )
        self.t3 = Task.objects.create(
            title="Task 3",
            client=self.client1,
            assigned_to=self.employee2,
            created_by=self.manager,
            status=Task.Status.COMPLETED,
            priority=Task.Priority.LOW,
            due_date=today - timedelta(days=1),
        )
        self.t4 = Task.objects.create(
            title="Task 4",
            client=self.client2,
            assigned_to=self.employee2,
            created_by=self.manager2,
            status=Task.Status.NEW,
            priority=Task.Priority.MEDIUM,
        )

    def test_admin_summary(self):
        self.client.force_authenticate(self.admin)
        response = self.client.get("/api/v1/dashboard/summary/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["clients"]["total"], 2)
        self.assertEqual(response.data["tasks"]["total"], 4)
        self.assertEqual(response.data["tasks"]["new"], 2)
        self.assertEqual(response.data["tasks"]["completed"], 1)
        self.assertEqual(response.data["tasks"]["overdue"], 1)
        self.assertEqual(response.data["users"]["total"], 5)
        self.assertEqual(len(response.data["overdue_tasks"]), 1)

    def test_manager_summary_is_scoped(self):
        self.client.force_authenticate(self.manager)
        response = self.client.get("/api/v1/dashboard/summary/")
        self.assertEqual(response.data["clients"]["total"], 1)
        self.assertEqual(response.data["tasks"]["total"], 3)
        self.assertIsNone(response.data["users"])
        titles = [task["title"] for task in response.data["recent_tasks"]]
        self.assertNotIn("Task 4", titles)

    def test_employee_summary_is_scoped(self):
        self.client.force_authenticate(self.employee)
        response = self.client.get("/api/v1/dashboard/summary/")
        self.assertEqual(response.data["tasks"]["total"], 2)
        self.assertEqual(response.data["clients"]["total"], 1)
        self.assertEqual(response.data["tasks"]["overdue"], 1)
        self.assertIsNone(response.data["users"])

    def test_tasks_chart_payload(self):
        self.client.force_authenticate(self.admin)
        response = self.client.get("/api/v1/dashboard/tasks/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        status_counts = {row["status"]: row["count"] for row in response.data["by_status"]}
        self.assertEqual(status_counts["new"], 2)
        self.assertEqual(status_counts["cancelled"], 0)
        priority_counts = {
            row["priority"]: row["count"] for row in response.data["by_priority"]
        }
        self.assertEqual(priority_counts["urgent"], 1)
        self.assertEqual(len(response.data["weekly"]), 7)
        self.assertTrue(response.data["by_assignee"])

    def test_employee_chart_has_no_team_breakdown(self):
        self.client.force_authenticate(self.employee)
        response = self.client.get("/api/v1/dashboard/tasks/")
        self.assertEqual(response.data["by_assignee"], [])
        self.assertEqual(len(response.data["weekly"]), 7)

    def test_dashboard_requires_authentication(self):
        self.assertEqual(
            self.client.get("/api/v1/dashboard/summary/").status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
