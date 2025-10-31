from django.shortcuts import render
from rest_framework import generics, permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.authtoken.models import Token
from rest_framework.views import APIView
from django.contrib.auth import authenticate, login
from rest_framework.decorators import action
from .serializers import UserSerializer, ClubSerializer, RoomSerializer, BookingSerializer
from .models import User, Club, Room, Booking
from datetime import date
from .permissions import IsOwnerOrSuperUser, IsSuperUserOrReadOnly


# Create your views here.


class UserRegistrationView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = (permissions.AllowAny,)


class UserLoginView(APIView):
    permission_classes = (permissions.AllowAny,)

    def post(self, request, *args, **kwargs):
        username = request.data.get('username')
        password = request.data.get('password')
        user = authenticate(request, username=username, password=password)

        if user is not None:
            login(request, user)
            token, created = Token.objects.get_or_create(user=user)
            return Response({'token': token.key, 'user_id': user.pk, 'username': user.username, 'is_superuser': user.is_superuser, 'club_id': user.club.id if user.club else None}, status=status.HTTP_200_OK)
        else:
            return Response({'error': 'Invalid credentials'}, status=status.HTTP_400_BAD_REQUEST)


class ClubViewSet(viewsets.ModelViewSet):
    queryset = Club.objects.all()
    serializer_class = ClubSerializer

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            self.permission_classes = [permissions.IsAdminUser]
        else:
            self.permission_classes = [permissions.IsAuthenticatedOrReadOnly]
        return super().get_permissions()


class RoomViewSet(viewsets.ModelViewSet):
    queryset = Room.objects.all()
    serializer_class = RoomSerializer

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            self.permission_classes = [permissions.IsAdminUser]
        else:
            self.permission_classes = [permissions.IsAuthenticatedOrReadOnly]
        return super().get_permissions()


class BookingViewSet(viewsets.ModelViewSet):
    queryset = Booking.objects.all()
    serializer_class = BookingSerializer
    permission_classes = [IsOwnerOrSuperUser] # Use custom permission

    def get_queryset(self):
        if self.request.user.is_superuser:
            return Booking.objects.all()
        return Booking.objects.filter(club=self.request.user.club, requested_by=self.request.user) # Ensure club users only see their own bookings

    def perform_create(self, serializer):
        serializer.save(requested_by=self.request.user, club=self.request.user.club)

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAdminUser])
    def approve(self, request, pk=None):
        booking = self.get_object()
        if booking.status == 'pending':
            booking.status = 'approved'
            booking.approved_by = request.user
            booking.save()
            return Response({'status': 'booking approved'}, status=status.HTTP_200_OK)
        return Response({'status': 'booking already approved or rejected'}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAdminUser])
    def reject(self, request, pk=None):
        booking = self.get_object()
        if booking.status == 'pending':
            booking.status = 'rejected'
            booking.approved_by = request.user
            booking.save()
            return Response({'status': 'booking rejected'}, status=status.HTTP_200_OK)
        return Response({'status': 'booking already approved or rejected'}, status=status.HTTP_400_BAD_REQUEST)


class RoomAvailabilityView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, *args, **kwargs):
        start_date_str = request.query_params.get('start_date')
        end_date_str = request.query_params.get('end_date')

        if not start_date_str or not end_date_str:
            return Response({'error': 'Please provide both start_date and end_date'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            start_date = date.fromisoformat(start_date_str)
            end_date = date.fromisoformat(end_date_str)
        except ValueError:
            return Response({'error': 'Invalid date format. Use YYYY-MM-DD.'}, status=status.HTTP_400_BAD_REQUEST)

        # Get all rooms
        rooms = Room.objects.all()
        room_data = RoomSerializer(rooms, many=True).data

        # Get all bookings within the date range
        bookings = Booking.objects.filter(
            date__range=[start_date, end_date],
            status__in=['pending', 'approved']  # Consider both pending and approved as 'taken'
        ).select_related('room', 'club')

        # Structure the data for easy consumption by the frontend
        availability_data = {'rooms': room_data, 'bookings': []}
        for booking in bookings:
            availability_data['bookings'].append({
                'id': booking.id,
                'room': booking.room.name,
                'room_id': booking.room.id,
                'club': booking.club.name,
                'club_id': booking.club.id,
                'date': str(booking.date),
                'start_time': str(booking.start_time),
                'end_time': str(booking.end_time),
                'status': booking.status,
                'requested_by': booking.requested_by.username,
            })

        return Response(availability_data, status=status.HTTP_200_OK)
