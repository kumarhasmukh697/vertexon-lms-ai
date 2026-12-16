from django.shortcuts import render
from django.conf import settings
from django.middleware.csrf import get_token
from django.views.decorators.csrf import csrf_protect
from django.utils.decorators import method_decorator
from rest_framework import generics
from rest_framework.response import Response
from rest_framework import status
from rest_framework_simplejwt.views import ( TokenObtainPairView, TokenRefreshView)
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework.permissions import AllowAny, IsAuthenticated
from .serializers import ( RegisterSerializer, UserProfileSerializer)
from rest_framework.views import APIView

# Create your views here.






class RegisterView(generics.CreateAPIView):

    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


class UserProfileView(generics.RetrieveAPIView):

    serializer_class = UserProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user



@method_decorator(csrf_protect, name="dispatch")
class LogoutView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        refresh_token = request.COOKIES.get(REFRESH_COOKIE_NAME)

        # Revoke the refresh token on the server.
        if refresh_token:
            try:
                token = RefreshToken(refresh_token)
                token.blacklist()
            except TokenError:
                pass

        # Remove the refresh-token cookie from the browser.
        response = Response(
            {"message": "Logged out successfully."},
            status=status.HTTP_200_OK,
        )

        response.delete_cookie(
            key=REFRESH_COOKIE_NAME,
            path=REFRESH_COOKIE_PATH,
            samesite="Lax",
        )

        return response



REFRESH_COOKIE_NAME = "vertexon_refresh_token"
REFRESH_COOKIE_PATH = "/api/v1/auth/"


def set_refresh_cookie(response, refresh_token):
    refresh_lifetime = settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"]

    response.set_cookie(
        key=REFRESH_COOKIE_NAME,
        value=refresh_token,
        max_age=int(refresh_lifetime.total_seconds()),
        httponly=True,
        secure=not settings.DEBUG,
        samesite="Lax",
        path=REFRESH_COOKIE_PATH,
    )


class CookieTokenObtainPairView(TokenObtainPairView):

    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)

        if response.status_code == status.HTTP_200_OK:
            refresh_token = response.data.pop("refresh")
            set_refresh_cookie(response, refresh_token)

            csrf_token = get_token(request)

            response.set_cookie(
                key="csrftoken",
                value=csrf_token,
                httponly=False,
                secure=not settings.DEBUG,
                samesite="Lax",
                path="/",
            )

        return response




@method_decorator(csrf_protect, name="dispatch")
class CookieTokenRefreshView(TokenRefreshView):

    def post(self, request, *args, **kwargs):
        refresh_token = request.COOKIES.get(REFRESH_COOKIE_NAME)

        if not refresh_token:
            return Response(
                {"detail": "Refresh token cookie not found."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        serializer = self.get_serializer(
            data={"refresh": refresh_token}
        )
        serializer.is_valid(raise_exception=True)

        response = Response(serializer.validated_data)

        # SimpleJWT rotates the refresh token when rotation is enabled.
        new_refresh_token = response.data.pop("refresh", None)

        if new_refresh_token:
            set_refresh_cookie(response, new_refresh_token)

        return response

