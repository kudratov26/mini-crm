from django.db.models import Count
from drf_spectacular.utils import extend_schema
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .filters import TaskFilter
from .models import Task, TaskComment
from .permissions import IsCommentAuthor, TaskPermission
from .serializers import (
    TaskAssignSerializer,
    TaskCommentCreateSerializer,
    TaskCommentSerializer,
    TaskCommentUpdateSerializer,
    TaskSerializer,
    TaskStatusSerializer,
)
from .services import visible_tasks


@extend_schema(tags=["Tasks"])
class TaskViewSet(viewsets.ModelViewSet):
    queryset = Task.objects.none()
    serializer_class = TaskSerializer
    permission_classes = [TaskPermission]
    filterset_class = TaskFilter
    search_fields = (
        "title",
        "description",
        "client__full_name",
        "client__company_name",
        "assigned_to__first_name",
        "assigned_to__last_name",
    )
    ordering_fields = ("created_at", "updated_at", "due_date", "title", "status")
    ordering = ("-created_at",)

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Task.objects.none()
        return (
            visible_tasks(self.request.user)
            .select_related("client", "assigned_to", "created_by")
            .annotate(comments_count=Count("comments"))
        )

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @extend_schema(summary="Topshiriqlar ro'yxati (filtr, qidiruv, pagination)")
    def list(self, request, *args, **kwargs):
        return super().list(request, *args, **kwargs)

    @extend_schema(summary="Topshiriq yaratish")
    def create(self, request, *args, **kwargs):
        return super().create(request, *args, **kwargs)

    @extend_schema(summary="Topshiriqni tahrirlash")
    def update(self, request, *args, **kwargs):
        return super().update(request, *args, **kwargs)

    @extend_schema(summary="Topshiriqni o'chirish")
    def destroy(self, request, *args, **kwargs):
        return super().destroy(request, *args, **kwargs)

    @extend_schema(
        summary="Topshiriq holatini o'zgartirish",
        request=TaskStatusSerializer,
        responses={200: TaskSerializer},
    )
    @action(detail=True, methods=["patch"], url_path="status")
    def set_status(self, request, pk=None):
        task = self.get_object()
        serializer = TaskStatusSerializer(task, data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            TaskSerializer(task, context=self.get_serializer_context()).data
        )

    @extend_schema(
        summary="Topshiriqni xodimga biriktirish",
        request=TaskAssignSerializer,
        responses={200: TaskSerializer},
    )
    @action(detail=True, methods=["patch"], url_path="assign")
    def assign(self, request, pk=None):
        task = self.get_object()
        serializer = TaskAssignSerializer(task, data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            TaskSerializer(task, context=self.get_serializer_context()).data
        )

    @extend_schema(
        summary="Topshiriq izohlari (GET) yoki yangi izoh (POST)",
        methods=["GET", "POST"],
        request=TaskCommentCreateSerializer,
        responses={200: TaskCommentSerializer(many=True), 201: TaskCommentSerializer},
    )
    @action(detail=True, methods=["get", "post"], url_path="comments")
    def comments(self, request, pk=None):
        task = self.get_object()
        if request.method == "GET":
            queryset = task.comments.select_related("user").order_by("created_at")
            page = self.paginate_queryset(queryset)
            serializer = TaskCommentSerializer(
                page if page is not None else queryset,
                many=True,
                context=self.get_serializer_context(),
            )
            if page is not None:
                return self.get_paginated_response(serializer.data)
            return Response(serializer.data)

        serializer = TaskCommentCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        comment = serializer.save(task=task, user=request.user)
        return Response(
            TaskCommentSerializer(comment, context=self.get_serializer_context()).data,
            status=status.HTTP_201_CREATED,
        )


@extend_schema(tags=["Comments"])
class TaskCommentViewSet(
    mixins.UpdateModelMixin, mixins.DestroyModelMixin, viewsets.GenericViewSet
):
    queryset = TaskComment.objects.select_related("user", "task")
    serializer_class = TaskCommentSerializer
    permission_classes = [IsCommentAuthor]
    http_method_names = ["patch", "delete", "head", "options"]

    def get_serializer_class(self):
        if self.action in ("update", "partial_update"):
            return TaskCommentUpdateSerializer
        return TaskCommentSerializer

    @extend_schema(summary="Izohni tahrirlash (faqat muallif)")
    def update(self, request, *args, **kwargs):
        return super().update(request, *args, **kwargs)

    @extend_schema(summary="Izohni o'chirish (faqat muallif)")
    def destroy(self, request, *args, **kwargs):
        return super().destroy(request, *args, **kwargs)
