from django.db.models import Count
from drf_spectacular.utils import extend_schema
from rest_framework import viewsets

from .models import Client
from .permissions import ClientPermission
from .serializers import ClientSerializer


@extend_schema(tags=["Clients"])
class ClientViewSet(viewsets.ModelViewSet):
    queryset = Client.objects.none()
    serializer_class = ClientSerializer
    permission_classes = [ClientPermission]
    search_fields = ("full_name", "company_name", "phone", "email")
    ordering_fields = ("created_at", "full_name", "company_name", "updated_at")
    ordering = ("-created_at",)

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Client.objects.none()
        user = self.request.user
        qs = (
            Client.objects.filter(is_deleted=False)
            .select_related("created_by")
            .annotate(tasks_count=Count("tasks"))
        )
        if user.role == "admin":
            return qs
        if user.role == "manager":
            return qs.filter(created_by=user)
        return qs.none()

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def perform_destroy(self, instance):
        # Soft delete keeps historical tasks and comments intact.
        instance.is_deleted = True
        instance.save(update_fields=["is_deleted", "updated_at"])

    @extend_schema(summary="Mijozlar ro'yxati (qidiruv, saralash, pagination)")
    def list(self, request, *args, **kwargs):
        return super().list(request, *args, **kwargs)

    @extend_schema(summary="Mijoz yaratish")
    def create(self, request, *args, **kwargs):
        return super().create(request, *args, **kwargs)

    @extend_schema(summary="Mijozni tahrirlash")
    def update(self, request, *args, **kwargs):
        return super().update(request, *args, **kwargs)

    @extend_schema(summary="Mijozni o'chirish (soft delete)")
    def destroy(self, request, *args, **kwargs):
        return super().destroy(request, *args, **kwargs)
