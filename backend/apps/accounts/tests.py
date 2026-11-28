from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from .models import User


def make_user(email, role, password="StrongPass123!", **extra):
    return User.objects.create_user(
        email=email,
        password=password,
        first_name=extra.pop("first_name", "Test"),
        last_name=extra.pop("last_name", "User"),
        role=role,
        **extra,
    )


class AuthTests(APITestCase):
    def setUp(self):
        self.employee = make_user("employee@example.com", User.Role.EMPLOYEE)
        self.manager = make_user("manager@example.com", User.Role.MANAGER)
        self.admin = make_user("admin@example.com", User.Role.ADMIN)

    def test_register_creates_employee_and_returns_tokens(self):
        response = self.client.post(
            "/api/v1/auth/register/",
            {
                "first_name": "New",
                "last_name": "Person",
                "email": "new@example.com",
                "phone": "+998900000000",
                "password": "StrongPass123!",
                "password_confirm": "StrongPass123!",
                "role": "admin",
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        user = User.objects.get(email="new@example.com")
        self.assertEqual(user.role, User.Role.EMPLOYEE)
        self.assertTrue(user.check_password("StrongPass123!"))

    def test_register_rejects_mismatched_passwords(self):
        response = self.client.post(
            "/api/v1/auth/register/",
            {
                "first_name": "New",
                "last_name": "Person",
                "email": "new@example.com",
                "password": "StrongPass123!",
                "password_confirm": "Different123!",
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_register_rejects_duplicate_email_case_insensitively(self):
        response = self.client.post(
            "/api/v1/auth/register/",
            {
                "first_name": "New",
                "last_name": "Person",
                "email": "EMPLOYEE@example.com",
                "password": "StrongPass123!",
                "password_confirm": "StrongPass123!",
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", response.data["errors"])

    def test_login_returns_user_and_tokens(self):
        response = self.client.post(
            "/api/v1/auth/login/",
            {"email": "manager@example.com", "password": "StrongPass123!"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["user"]["role"], User.Role.MANAGER)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

    def test_login_rejects_wrong_password(self):
        response = self.client.post(
            "/api/v1/auth/login/",
            {"email": "manager@example.com", "password": "wrong"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_inactive_user_cannot_login(self):
        self.employee.is_active = False
        self.employee.save(update_fields=["is_active"])
        response = self.client.post(
            "/api/v1/auth/login/",
            {"email": "employee@example.com", "password": "StrongPass123!"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertIn("faolsizlantirilgan", response.data["detail"].lower())

    def test_me_requires_authentication(self):
        response = self.client.get("/api/v1/auth/me/")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_me_returns_profile_and_role_is_read_only(self):
        self.client.force_authenticate(self.employee)
        response = self.client.patch(
            "/api/v1/auth/me/",
            {"first_name": "Updated", "role": "admin", "email": "hacked@example.com"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.employee.refresh_from_db()
        self.assertEqual(self.employee.first_name, "Updated")
        self.assertEqual(self.employee.role, User.Role.EMPLOYEE)
        self.assertEqual(self.employee.email, "employee@example.com")

    def test_logout_blacklists_refresh_token(self):
        login = self.client.post(
            "/api/v1/auth/login/",
            {"email": "employee@example.com", "password": "StrongPass123!"},
            format="json",
        )
        access = login.data["access"]
        refresh = login.data["refresh"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        logout = self.client.post(
            "/api/v1/auth/logout/", {"refresh": refresh}, format="json"
        )
        self.assertEqual(logout.status_code, status.HTTP_200_OK)
        refresh_response = self.client.post(
            "/api/v1/auth/token/refresh/", {"refresh": refresh}, format="json"
        )
        self.assertEqual(refresh_response.status_code, status.HTTP_401_UNAUTHORIZED)


class UserManagementTests(APITestCase):
    def setUp(self):
        self.admin = make_user("admin@example.com", User.Role.ADMIN)
        self.manager = make_user("manager@example.com", User.Role.MANAGER)
        self.employee = make_user("employee@example.com", User.Role.EMPLOYEE)

    def test_only_admin_can_list_users(self):
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.get("/api/v1/users/").status_code, 200)

        self.client.force_authenticate(self.manager)
        self.assertEqual(self.client.get("/api/v1/users/").status_code, 403)

        self.client.force_authenticate(self.employee)
        self.assertEqual(self.client.get("/api/v1/users/").status_code, 403)

    def test_admin_can_create_and_update_user(self):
        self.client.force_authenticate(self.admin)
        response = self.client.post(
            "/api/v1/users/",
            {
                "first_name": "Created",
                "last_name": "User",
                "email": "created@example.com",
                "phone": "+998901111111",
                "role": "manager",
                "password": "StrongPass123!",
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        user_id = response.data["id"]
        update = self.client.patch(
            f"/api/v1/users/{user_id}/", {"role": "employee"}, format="json"
        )
        self.assertEqual(update.status_code, status.HTTP_200_OK)
        self.assertEqual(update.data["role"], "employee")

    def test_admin_can_deactivate_and_activate_user(self):
        self.client.force_authenticate(self.admin)
        response = self.client.post(f"/api/v1/users/{self.employee.id}/deactivate/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.employee.refresh_from_db()
        self.assertFalse(self.employee.is_active)

        response = self.client.post(f"/api/v1/users/{self.employee.id}/activate/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.employee.refresh_from_db()
        self.assertTrue(self.employee.is_active)

    def test_admin_cannot_deactivate_or_demote_self(self):
        self.client.force_authenticate(self.admin)
        deactivate = self.client.post(f"/api/v1/users/{self.admin.id}/deactivate/")
        self.assertEqual(deactivate.status_code, status.HTTP_400_BAD_REQUEST)
        update = self.client.patch(
            f"/api/v1/users/{self.admin.id}/", {"role": "manager"}, format="json"
        )
        self.assertEqual(update.status_code, status.HTTP_400_BAD_REQUEST)
        self.admin.refresh_from_db()
        self.assertEqual(self.admin.role, User.Role.ADMIN)
        self.assertTrue(self.admin.is_active)

    def test_destroy_is_soft_deactivation(self):
        self.client.force_authenticate(self.admin)
        response = self.client.delete(f"/api/v1/users/{self.employee.id}/")
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.employee.refresh_from_db()
        self.assertFalse(self.employee.is_active)
        self.assertTrue(User.objects.filter(pk=self.employee.pk).exists())

    def test_assignable_endpoint_for_admin_and_manager(self):
        self.client.force_authenticate(self.manager)
        response = self.client.get("/api/v1/users/assignable/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["id"], str(self.employee.id))

        self.client.force_authenticate(self.employee)
        self.assertEqual(
            self.client.get("/api/v1/users/assignable/").status_code, 403
        )

    def test_assignable_excludes_inactive_and_non_employees(self):
        self.employee.is_active = False
        self.employee.save(update_fields=["is_active"])
        self.client.force_authenticate(self.admin)
        response = self.client.get("/api/v1/users/assignable/")
        self.assertEqual(response.data, [])
