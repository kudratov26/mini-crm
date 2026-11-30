from rest_framework.permissions import BasePermission

from apps.tasks.services import visible_tasks


class TaskPermission(BasePermission):
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if view.action == "create":
            return request.user.role in {"admin", "manager"}
        return True

    def has_object_permission(self, request, view, obj):
        user = request.user
        is_admin = user.role == "admin"
        is_creator = obj.created_by_id == user.id
        is_assignee = obj.assigned_to_id == user.id

        if view.action in {"update", "partial_update", "destroy"}:
            return is_admin or is_creator
        if view.action == "set_status":
            return is_admin or is_creator or is_assignee
        if view.action == "assign":
            return is_admin or is_creator
        if view.action == "comments":
            return is_admin or is_creator or is_assignee
        if view.action == "retrieve":
            return is_admin or is_creator or is_assignee
        return is_admin or is_creator or is_assignee


class IsCommentAuthor(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated)

    def has_object_permission(self, request, view, obj):
        if obj.user_id != request.user.id:
            return False
        # A comment on a task the user can no longer see must not be editable.
        return visible_tasks(request.user).filter(pk=obj.task_id).exists()
