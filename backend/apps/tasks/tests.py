from datetime import timedelta

from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.common.testing import make_user
from apps.clients.models import Client
from apps.tasks.models import TaskComment

from .models import Task


class TaskTests(APITestCase):
    def setUp(self):
        self.admin = make_user("admin@example.com", User.Role.ADMIN)
        self.manager = make_user("manager@example.com", User.Role.MANAGER)
        self.manager2 = make_user("manager2@example.com", User.Role.MANAGER)
        self.employee = make_user("employee@example.com", User.Role.EMPLOYEE)
        self.employee2 = make_user("employee2@example.com", User.Role.EMPLOYEE)
        self.inactive = make_user("inactive@example.com", User.Role.EMPLOYEE, is_active=False)
        self.client1 = Client.objects.create(
            full_name="Client One", company_name="One LLC", created_by=self.manager
        )
        self.client2 = Client.objects.create(
            full_name="Client Two", company_name="Two LLC", created_by=self.manager2
        )
        today = timezone.localdate()
        self.t1 = Task.objects.create(
            title="Landing page",
            client=self.client1,
            assigned_to=self.employee,
            created_by=self.manager,
            status=Task.Status.NEW,
            priority=Task.Priority.HIGH,
            due_date=today + timedelta(days=2),
        )
        self.t2 = Task.objects.create(
            title="CRM integration",
            client=self.client1,
            assigned_to=self.employee,
            created_by=self.manager,
            status=Task.Status.IN_PROGRESS,
            priority=Task.Priority.URGENT,
            due_date=today - timedelta(days=2),
        )
        self.t3 = Task.objects.create(
            title="Old completed task",
            client=self.client1,
            assigned_to=self.employee2,
            created_by=self.manager,
            status=Task.Status.COMPLETED,
            priority=Task.Priority.LOW,
            due_date=today - timedelta(days=5),
        )
        self.t4 = Task.objects.create(
            title="Other manager task",
            client=self.client2,
            assigned_to=self.employee2,
            created_by=self.manager2,
            status=Task.Status.NEW,
            priority=Task.Priority.MEDIUM,
            due_date=today + timedelta(days=5),
        )

    # -- visibility -----------------------------------------------------
    def test_role_based_visibility(self):
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.get("/api/v1/tasks/").data["count"], 4)

        self.client.force_authenticate(self.manager)
        manager_tasks = self.client.get("/api/v1/tasks/")
        self.assertEqual(manager_tasks.data["count"], 3)
        self.assertNotIn(str(self.t4.id), [row["id"] for row in manager_tasks.data["results"]])

        self.client.force_authenticate(self.employee)
        employee_tasks = self.client.get("/api/v1/tasks/")
        self.assertEqual(employee_tasks.data["count"], 2)

        self.client.force_authenticate(self.employee2)
        self.assertEqual(self.client.get("/api/v1/tasks/").data["count"], 2)

    # -- create ---------------------------------------------------------
    def test_employee_cannot_create_task(self):
        self.client.force_authenticate(self.employee)
        response = self.client.post(
            "/api/v1/tasks/",
            {
                "title": "Nope",
                "client": str(self.client1.id),
                "priority": "low",
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_manager_creates_task_for_own_client(self):
        self.client.force_authenticate(self.manager)
        response = self.client.post(
            "/api/v1/tasks/",
            {
                "title": "New task",
                "description": "Desc",
                "client": str(self.client1.id),
                "assigned_to": str(self.employee.id),
                "priority": "high",
                "due_date": (timezone.localdate() + timedelta(days=3)).isoformat(),
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["created_by"], self.manager.id)
        self.assertEqual(response.data["status"], "new")
        self.assertFalse(response.data["is_overdue"])

    def test_manager_cannot_use_other_managers_client(self):
        self.client.force_authenticate(self.manager)
        response = self.client.post(
            "/api/v1/tasks/",
            {
                "title": "Wrong client",
                "client": str(self.client2.id),
                "priority": "low",
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("client", response.data["errors"])

    def test_cannot_assign_inactive_or_non_employee(self):
        self.client.force_authenticate(self.manager)
        payload = {
            "title": "Assign test",
            "client": str(self.client1.id),
            "assigned_to": str(self.inactive.id),
        }
        response = self.client.post("/api/v1/tasks/", payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        payload["assigned_to"] = str(self.manager2.id)
        response = self.client.post("/api/v1/tasks/", payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_cannot_assign_deleted_client(self):
        deleted = Client.objects.create(
            full_name="Deleted Client", created_by=self.manager, is_deleted=True
        )
        self.client.force_authenticate(self.manager)
        response = self.client.post(
            "/api/v1/tasks/",
            {"title": "Deleted", "client": str(deleted.id)},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    # -- status ---------------------------------------------------------
    def test_assignee_can_change_status(self):
        self.client.force_authenticate(self.employee)
        response = self.client.patch(
            f"/api/v1/tasks/{self.t1.id}/status/",
            {"status": "completed"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.t1.refresh_from_db()
        self.assertEqual(self.t1.status, Task.Status.COMPLETED)
        self.assertFalse(response.data["is_overdue"])

    def test_non_assignee_cannot_change_status(self):
        self.client.force_authenticate(self.employee2)
        response = self.client.patch(
            f"/api/v1/tasks/{self.t1.id}/status/",
            {"status": "completed"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_manager_and_admin_can_change_status(self):
        self.client.force_authenticate(self.manager)
        response = self.client.patch(
            f"/api/v1/tasks/{self.t1.id}/status/",
            {"status": "in_progress"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.client.force_authenticate(self.admin)
        response = self.client.patch(
            f"/api/v1/tasks/{self.t4.id}/status/",
            {"status": "cancelled"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_invalid_status_rejected(self):
        self.client.force_authenticate(self.employee)
        response = self.client.patch(
            f"/api/v1/tasks/{self.t1.id}/status/",
            {"status": "done"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    # -- assign ---------------------------------------------------------
    def test_creator_can_assign_task(self):
        self.client.force_authenticate(self.manager)
        response = self.client.patch(
            f"/api/v1/tasks/{self.t1.id}/assign/",
            {"assigned_to": str(self.employee2.id)},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.t1.refresh_from_db()
        self.assertEqual(self.t1.assigned_to, self.employee2)

    def test_employee_cannot_assign(self):
        self.client.force_authenticate(self.employee)
        response = self.client.patch(
            f"/api/v1/tasks/{self.t1.id}/assign/",
            {"assigned_to": str(self.employee2.id)},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_cannot_assign_inactive_employee(self):
        self.client.force_authenticate(self.manager)
        response = self.client.patch(
            f"/api/v1/tasks/{self.t1.id}/assign/",
            {"assigned_to": str(self.inactive.id)},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_can_unassign_task(self):
        self.client.force_authenticate(self.manager)
        response = self.client.patch(
            f"/api/v1/tasks/{self.t1.id}/assign/",
            {"assigned_to": None},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.t1.refresh_from_db()
        self.assertIsNone(self.t1.assigned_to)

    # -- update / delete ------------------------------------------------
    def test_employee_cannot_update_or_delete_task(self):
        self.client.force_authenticate(self.employee)
        update = self.client.patch(
            f"/api/v1/tasks/{self.t1.id}/", {"title": "Hacked"}, format="json"
        )
        self.assertEqual(update.status_code, status.HTTP_403_FORBIDDEN)
        delete = self.client.delete(f"/api/v1/tasks/{self.t1.id}/")
        self.assertEqual(delete.status_code, status.HTTP_403_FORBIDDEN)

    def test_manager_cannot_modify_other_managers_task(self):
        self.client.force_authenticate(self.manager)
        response = self.client.patch(
            f"/api/v1/tasks/{self.t4.id}/", {"title": "Hacked"}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_creator_and_admin_can_delete(self):
        self.client.force_authenticate(self.manager)
        response = self.client.delete(f"/api/v1/tasks/{self.t1.id}/")
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)

        self.client.force_authenticate(self.admin)
        response = self.client.delete(f"/api/v1/tasks/{self.t4.id}/")
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)

    # -- filters --------------------------------------------------------
    def test_filters_and_search(self):
        self.client.force_authenticate(self.admin)
        self.assertEqual(
            self.client.get("/api/v1/tasks/?status=new").data["count"], 2
        )
        self.assertEqual(
            self.client.get("/api/v1/tasks/?priority=urgent").data["count"], 1
        )
        self.assertEqual(
            self.client.get(f"/api/v1/tasks/?assigned_to={self.employee.id}").data["count"],
            2,
        )
        self.assertEqual(
            self.client.get(f"/api/v1/tasks/?client={self.client1.id}").data["count"],
            3,
        )
        self.assertEqual(
            self.client.get("/api/v1/tasks/?overdue=true").data["count"], 1
        )
        self.assertEqual(
            self.client.get("/api/v1/tasks/?search=CRM").data["count"], 1
        )
        self.assertEqual(
            self.client.get(
                f"/api/v1/tasks/?due_date={(timezone.localdate() + timedelta(days=2)).isoformat()}"
            ).data["count"],
            1,
        )

    def test_overdue_flag_and_filter_exclude_completed(self):
        self.client.force_authenticate(self.manager)
        response = self.client.get("/api/v1/tasks/?page_size=100")
        rows = {row["title"]: row for row in response.data["results"]}
        self.assertTrue(rows["CRM integration"]["is_overdue"])
        self.assertFalse(rows["Old completed task"]["is_overdue"])
        self.assertFalse(rows["Landing page"]["is_overdue"])

    def test_pagination(self):
        self.client.force_authenticate(self.admin)
        response = self.client.get("/api/v1/tasks/?page_size=2")
        self.assertEqual(len(response.data["results"]), 2)
        self.assertEqual(response.data["count"], 4)


class CommentTests(APITestCase):
    def setUp(self):
        self.admin = make_user("admin@example.com", User.Role.ADMIN)
        self.manager = make_user("manager@example.com", User.Role.MANAGER)
        self.employee = make_user("employee@example.com", User.Role.EMPLOYEE)
        self.employee2 = make_user("employee2@example.com", User.Role.EMPLOYEE)
        self.client_obj = Client.objects.create(
            full_name="Client", created_by=self.manager
        )
        self.task = Task.objects.create(
            title="Task",
            client=self.client_obj,
            assigned_to=self.employee,
            created_by=self.manager,
        )

    def test_assignee_can_list_and_create_comments(self):
        self.client.force_authenticate(self.employee)
        create = self.client.post(
            f"/api/v1/tasks/{self.task.id}/comments/",
            {"comment": "Birinchi izoh"},
            format="json",
        )
        self.assertEqual(create.status_code, status.HTTP_201_CREATED)
        self.assertEqual(create.data["user"], self.employee.id)
        self.assertTrue(create.data["is_own"])

        listing = self.client.get(f"/api/v1/tasks/{self.task.id}/comments/")
        self.assertEqual(listing.status_code, status.HTTP_200_OK)
        self.assertEqual(listing.data["count"], 1)

    def test_non_assignee_cannot_see_comments(self):
        self.client.force_authenticate(self.employee2)
        response = self.client.get(f"/api/v1/tasks/{self.task.id}/comments/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_manager_and_admin_can_see_comments(self):
        self.client.force_authenticate(self.manager)
        self.assertEqual(
            self.client.get(f"/api/v1/tasks/{self.task.id}/comments/").status_code,
            200,
        )
        self.client.force_authenticate(self.admin)
        self.assertEqual(
            self.client.get(f"/api/v1/tasks/{self.task.id}/comments/").status_code,
            200,
        )

    def test_only_author_can_edit_and_delete_comment(self):
        comment = TaskComment.objects.create(
            task=self.task, user=self.employee, comment="Original"
        )
        self.client.force_authenticate(self.manager)
        forbidden = self.client.patch(
            f"/api/v1/comments/{comment.id}/", {"comment": "Manager edit"}, format="json"
        )
        self.assertEqual(forbidden.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(self.employee2)
        self.assertEqual(
            self.client.delete(f"/api/v1/comments/{comment.id}/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self.client.force_authenticate(self.employee)
        update = self.client.patch(
            f"/api/v1/comments/{comment.id}/", {"comment": "Updated"}, format="json"
        )
        self.assertEqual(update.status_code, status.HTTP_200_OK)
        comment.refresh_from_db()
        self.assertEqual(comment.comment, "Updated")

        delete = self.client.delete(f"/api/v1/comments/{comment.id}/")
        self.assertEqual(delete.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(TaskComment.objects.filter(pk=comment.pk).exists())

    def test_empty_comment_rejected(self):
        self.client.force_authenticate(self.employee)
        response = self.client.post(
            f"/api/v1/tasks/{self.task.id}/comments/",
            {"comment": "   "},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
