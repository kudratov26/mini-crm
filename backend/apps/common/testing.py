from apps.accounts.models import User


def make_user(email, role, password="StrongPass123!", **extra):
    """Small shared factory used across the test suite."""
    return User.objects.create_user(
        email=email,
        password=password,
        first_name=extra.pop("first_name", "Test"),
        last_name=extra.pop("last_name", "User"),
        role=role,
        **extra,
    )
