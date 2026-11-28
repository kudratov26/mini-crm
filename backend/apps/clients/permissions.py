from rest_framework.permissions import BasePermission


class ClientPermission(BasePermission):
    """Admins see everything; managers work only with their own clients."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role in {"admin", "manager"}
        )

    def has_object_permission(self, request, view, obj):
        if request.user.role == "admin":
            return True
        return obj.created_by_id == request.user.id
