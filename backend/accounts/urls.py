from django.urls import path
from rest_framework_simplejwt.views import ( TokenObtainPairView, TokenRefreshView)
from .views import RegisterView, UserProfileView, CookieTokenObtainPairView,CookieTokenRefreshView, LogoutView

urlpatterns = [

    path( 'register/', RegisterView.as_view(), name='register'),
    path( 'login/', CookieTokenObtainPairView.as_view(), name='login'),
    path( 'logout/', LogoutView.as_view(), name='logout'),
    path( 'refresh/', CookieTokenRefreshView.as_view(), name='token_refresh'),
    path( 'me/', UserProfileView.as_view(), name='user_profile'),

]
