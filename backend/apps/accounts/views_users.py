from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema

from apps.common.permissions import IsAdmin, IsAdminOrManager

from .models import User
from .serializers import (
    AssignableUserSerializer,
    UserCreateSerializer,
    UserSerializer,
    UserUpdateSerializer,
)


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().order_by("-created_at")
    permission_classes = [IsAdmin]
    search_fields = ("first_name", "last_name", "email", "phone")
    filterset_fields = ("role", "is_active")
    ordering_fields = ("created_at", "first_name", "last_name", "email", "role")
    ordering = ("-created_at",)

    def get_serializer_class(self):
        if self.action == "create":
            return UserCreateSerializer
        if self.action in ("update", "partial_update"):
            return UserUpdateSerializer
        return UserSerializer

    @staticmethod
    def _has_other_active_admin(user):
        return (
            User.objects.filter(role=User.Role.ADMIN, is_active=True)
            .exclude(pk=user.pk)
            .exists()
        )

    def _guard_last_admin(self, instance, new_role=None, new_active=None):
        if not (instance.role == User.Role.ADMIN and instance.is_active):
            return
        role = new_role if new_role is not None else instance.role
        active = new_active if new_active is not None else instance.is_active
        if role != User.Role.ADMIN or not active:
            if not self._has_other_active_admin(instance):
                raise ValidationError(
                    "Oxirgi faol administratorni o'chirish yoki rolini "
                    "o'zgartirish mumkin emas."
                )

    def perform_update(self, serializer):
        instance = serializer.instance
        new_role = serializer.validated_data.get("role", instance.role)
        new_active = serializer.validated_data.get("is_active", instance.is_active)
        self._guard_last_admin(instance, new_role, new_active)
        serializer.save()

    def perform_destroy(self, instance):
        if instance == self.request.user:
            raise ValidationError("O'zingizni o'chira olmaysiz.")
        self._guard_last_admin(instance, new_active=False)
        instance.is_active = False
        instance.save(update_fields=["is_active", "updated_at"])

    @extend_schema(
        tags=["Users"],
        summary="Foydalanuvchini faolsizlantirish",
        request=None,
        responses={200: UserSerializer},
    )
    @action(detail=True, methods=["post"])
    def deactivate(self, request, pk=None):
        user = self.get_object()
        if user == request.user:
            raise ValidationError("O'zingizni faolsizlantira olmaysiz.")
        self._guard_last_admin(user, new_active=False)
        user.is_active = False
        user.save(update_fields=["is_active", "updated_at"])
        return Response(UserSerializer(user).data)

    @extend_schema(
        tags=["Users"],
        summary="Foydalanuvchini faollashtirish",
        request=None,
        responses={200: UserSerializer},
    )
    @action(detail=True, methods=["post"])
    def activate(self, request, pk=None):
        user = self.get_object()
        user.is_active = True
        user.save(update_fields=["is_active", "updated_at"])
        return Response(UserSerializer(user).data)

    @extend_schema(
        tags=["Users"],
        summary="Topshiriq biriktirish uchun faol xodimlar",
        responses={200: AssignableUserSerializer(many=True)},
    )
    @action(
        detail=False,
        methods=["get"],
        permission_classes=[IsAdminOrManager],
        pagination_class=None,
    )
    def assignable(self, request):
        employees = User.objects.filter(
            role=User.Role.EMPLOYEE, is_active=True
        ).order_by("first_name", "last_name")
        return Response(AssignableUserSerializer(employees, many=True).data)

    @extend_schema(tags=["Users"], summary="Foydalanuvchilar ro'yxati")
    def list(self, request, *args, **kwargs):
        return super().list(request, *args, **kwargs)
