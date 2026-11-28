from rest_framework.routers import SimpleRouter

from .views import TaskCommentViewSet, TaskViewSet

router = SimpleRouter()
router.register("tasks", TaskViewSet, basename="task")
router.register("comments", TaskCommentViewSet, basename="comment")

urlpatterns = router.urls
