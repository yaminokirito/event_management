from rest_framework import permissions


class IsSuperUserOrReadOnly(permissions.BasePermission):
    """Custom permission to only allow superusers to edit it."""

    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return request.user and request.user.is_authenticated
        return request.user and request.user.is_superuser


class IsOwnerOrSuperUser(permissions.BasePermission):
    """Custom permission to only allow owners of an object or superuser to edit/view it."""

    def has_object_permission(self, request, view, obj):
        if request.user and request.user.is_superuser:
            return True

        if request.method in permissions.SAFE_METHODS:
            return True

        return obj.requested_by == request.user

