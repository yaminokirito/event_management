from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import UserRegistrationView, UserLoginView, ClubViewSet, RoomViewSet, BookingViewSet, RoomAvailabilityView

router = DefaultRouter()
router.register(r'clubs', ClubViewSet)
router.register(r'rooms', RoomViewSet)
router.register(r'bookings', BookingViewSet)

urlpatterns = [
    path('register/', UserRegistrationView.as_view(), name='register'),
    path('login/', UserLoginView.as_view(), name='login'),
    path('room-availability/', RoomAvailabilityView.as_view(), name='room-availability'),
    path('', include(router.urls)),
]
