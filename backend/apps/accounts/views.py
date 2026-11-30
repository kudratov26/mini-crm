from django.contrib.auth import authenticate
from django.contrib.auth.models import update_last_login
from rest_framework import status
from rest_framework.exceptions import AuthenticationFailed, PermissionDenied, ValidationError
from rest_framework.generics import RetrieveUpdateAPIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from drf_spectacular.utils import extend_schema

from .models import User
from .serializers import (
    AuthResponseSerializer,
    LoginSerializer,
    LogoutSerializer,
    ProfileSerializer,
    RegisterSerializer,
    UserSerializer,
)


def issue_tokens(user):
    refresh = RefreshToken.for_user(user)
    return {
        "user": UserSerializer(user).data,
        "access": str(refresh.access_token),
        "refresh": str(refresh),
    }


class RegisterView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(
        tags=["Auth"],
        summary="Ro'yxatdan o'tish",
        description="Yangi foydalanuvchi har doim employee roli bilan yaratiladi.",
        request=RegisterSerializer,
        responses={201: AuthResponseSerializer},
    )
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(issue_tokens(user), status=status.HTTP_201_CREATED)


class LoginView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(
        tags=["Auth"],
        summary="Tizimga kirish",
        request=LoginSerializer,
        responses={200: AuthResponseSerializer},
    )
    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"]
        password = serializer.validated_data["password"]

        # Do not reveal account existence/state before verifying credentials.
        existing = User.objects.filter(email__iexact=email).first()
        if existing and not existing.is_active:
            if not existing.check_password(password):
                raise AuthenticationFailed("Email yoki parol noto'g'ri.")
            raise PermissionDenied(
                "Hisobingiz faolsizlantirilgan. Administrator bilan bog'laning."
            )

        user = authenticate(request=request, username=email, password=password)
        if user is None:
            raise AuthenticationFailed("Email yoki parol noto'g'ri.")
        if not user.is_active:
            raise PermissionDenied(
                "Hisobingiz faolsizlantirilgan. Administrator bilan bog'laning."
            )
        update_last_login(None, user)
        return Response(issue_tokens(user))


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        tags=["Auth"],
        summary="Tizimdan chiqish",
        description="Refresh token blacklistga qo'shiladi.",
        request=LogoutSerializer,
        responses={200: None},
    )
    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            token = RefreshToken(serializer.validated_data["refresh"])
        except TokenError:
            raise ValidationError({"refresh": "Token yaroqsiz yoki muddati o'tgan."})
        if str(token["user_id"]) != str(request.user.id):
            raise ValidationError({"refresh": "Token ushbu foydalanuvchiga tegishli emas."})
        try:
            token.blacklist()
        except AttributeError:
            pass
        return Response({"detail": "Tizimdan muvaffaqiyatli chiqdingiz."})


class MeView(RetrieveUpdateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = ProfileSerializer

    def get_object(self):
        return self.request.user

    @extend_schema(tags=["Auth"], summary="Joriy foydalanuvchi profili")
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(tags=["Auth"], summary="Profilni yangilash")
    def patch(self, request, *args, **kwargs):
        return super().patch(request, *args, **kwargs)
