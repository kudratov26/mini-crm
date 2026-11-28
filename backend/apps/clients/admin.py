from django.contrib import admin

from .models import Client


@admin.register(Client)
class ClientAdmin(admin.ModelAdmin):
    list_display = ("full_name", "company_name", "phone", "created_by", "is_deleted", "created_at")
    list_filter = ("is_deleted", "created_at")
    search_fields = ("full_name", "company_name", "phone", "email")
    readonly_fields = ("created_at", "updated_at")
