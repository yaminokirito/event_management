from rest_framework import serializers
from .models import Club, Room, Booking, User


class ClubSerializer(serializers.ModelSerializer):
    class Meta:
        model = Club
        fields = '__all__'


class RoomSerializer(serializers.ModelSerializer):
    class Meta:
        model = Room
        fields = '__all__'


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'is_superuser', 'club')
        read_only_fields = ('is_superuser',)


class BookingSerializer(serializers.ModelSerializer):
    club_name = serializers.CharField(source='club.name', read_only=True)
    room_name = serializers.CharField(source='room.name', read_only=True)
    requested_by_username = serializers.CharField(source='requested_by.username', read_only=True)

    class Meta:
        model = Booking
        fields = '__all__'
        read_only_fields = ('status', 'approved_by', 'created_at', 'updated_at', 'club_name', 'room_name', 'requested_by_username')

