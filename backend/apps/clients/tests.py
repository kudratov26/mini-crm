from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.common.testing import make_user

from .models import Client


class ClientTests(APITestCase):
    def setUp(self):
        self.admin = make_user("admin@example.com", User.Role.ADMIN)
        self.manager = make_user("manager@example.com", User.Role.MANAGER)
        self.other_manager = make_user("manager2@example.com", User.Role.MANAGER)
        self.employee = make_user("employee@example.com", User.Role.EMPLOYEE)
        self.own_client = Client.objects.create(
            full_name="Otabek Sultonov",
            company_name="Techno Soft",
            phone="+998901234567",
            email="otabek@example.com",
            created_by=self.manager,
        )
        self.other_client = Client.objects.create(
            full_name="Nargiza Abdullayeva",
            company_name="Green Market",
            phone="+998902345678",
            email="nargiza@example.com",
            created_by=self.other_manager,
        )

    def test_admin_sees_all_clients(self):
        self.client.force_authenticate(self.admin)
        response = self.client.get("/api/v1/clients/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 2)

    def test_manager_sees_only_own_clients(self):
        self.client.force_authenticate(self.manager)
        response = self.client.get("/api/v1/clients/")
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["id"], str(self.own_client.id))

    def test_employee_cannot_access_clients(self):
        self.client.force_authenticate(self.employee)
        self.assertEqual(self.client.get("/api/v1/clients/").status_code, 403)
        self.assertEqual(
            self.client.post(
                "/api/v1/clients/", {"full_name": "X"}, format="json"
            ).status_code,
            403,
        )

    def test_manager_creates_client_and_becomes_owner(self):
        self.client.force_authenticate(self.manager)
        response = self.client.post(
            "/api/v1/clients/",
            {
                "full_name": "Yangi Mijoz",
                "company_name": "Yangi MChJ",
                "phone": "+998900000001",
                "email": "yangi@example.com",
                "address": "Toshkent",
                "description": "Test",
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["created_by"], self.manager.id)
        self.assertEqual(response.data["tasks_count"], 0)

    def test_manager_cannot_edit_other_managers_client(self):
        self.client.force_authenticate(self.manager)
        response = self.client.patch(
            f"/api/v1/clients/{self.other_client.id}/",
            {"full_name": "Hacked"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_admin_can_edit_any_client(self):
        self.client.force_authenticate(self.admin)
        response = self.client.patch(
            f"/api/v1/clients/{self.other_client.id}/",
            {"full_name": "Updated Name"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.other_client.refresh_from_db()
        self.assertEqual(self.other_client.full_name, "Updated Name")

    def test_soft_delete_hides_client(self):
        self.client.force_authenticate(self.manager)
        response = self.client.delete(f"/api/v1/clients/{self.own_client.id}/")
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.own_client.refresh_from_db()
        self.assertTrue(self.own_client.is_deleted)
        self.assertEqual(self.client.get("/api/v1/clients/").data["count"], 0)

    def test_search_sort_and_pagination(self):
        self.client.force_authenticate(self.admin)
        by_company = self.client.get("/api/v1/clients/?search=Techno")
        self.assertEqual(by_company.data["count"], 1)
        by_phone = self.client.get("/api/v1/clients/?search=902345678")
        self.assertEqual(by_phone.data["count"], 1)
        by_email = self.client.get("/api/v1/clients/?search=nargiza")
        self.assertEqual(by_email.data["count"], 1)

        sorted_response = self.client.get("/api/v1/clients/?ordering=full_name")
        names = [row["full_name"] for row in sorted_response.data["results"]]
        self.assertEqual(names, sorted(names))

        paginated = self.client.get("/api/v1/clients/?page_size=1")
        self.assertEqual(len(paginated.data["results"]), 1)
        self.assertEqual(paginated.data["count"], 2)
        self.assertIsNotNone(paginated.data["next"])
