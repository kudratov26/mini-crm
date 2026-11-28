from apps.clients.models import Client

from .models import Task


def visible_tasks(user):
    """Role-based task visibility used by tasks and dashboard endpoints."""
    qs = Task.objects.all()
    if user.role == "admin":
        return qs
    if user.role == "manager":
        return qs.filter(created_by=user)
    return qs.filter(assigned_to=user)


def visible_clients(user):
    qs = Client.objects.filter(is_deleted=False)
    if user.role == "admin":
        return qs
    if user.role == "manager":
        return qs.filter(created_by=user)
    return qs.filter(tasks__assigned_to=user).distinct()
