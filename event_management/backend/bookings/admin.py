from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import Club, Room, Booking, User


@admin.register(Club)
class ClubAdmin(admin.ModelAdmin):
    list_display = ('name',)
    search_fields = ('name',)


@admin.register(Room)
class RoomAdmin(admin.ModelAdmin):
    list_display = ('name', 'capacity')
    search_fields = ('name',)


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    model = User
    list_display = ('username', 'email', 'is_staff', 'is_superuser', 'club')
    fieldsets = UserAdmin.fieldsets + (('Club Information', {'fields': ('club',)}),)


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ('room', 'club', 'date', 'start_time', 'end_time', 'status', 'requested_by', 'approved_by')
    list_filter = ('status', 'date', 'room', 'club')
    search_fields = ('room__name', 'club__name', 'requested_by__username')
    raw_id_fields = ('room', 'club', 'requested_by', 'approved_by')
    actions = ['approve_bookings', 'reject_bookings']

    @admin.action(description='Mark selected bookings as approved')
    def approve_bookings(self, request, queryset):
        queryset.update(status='approved', approved_by=request.user)

    @admin.action(description='Mark selected bookings as rejected')
    def reject_bookings(self, request, queryset):
        queryset.update(status='rejected', approved_by=request.user)
