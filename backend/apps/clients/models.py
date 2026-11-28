import uuid

from django.conf import settings
from django.db import models


class Client(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    full_name = models.CharField("to'liq ism", max_length=200, db_index=True)
    company_name = models.CharField("kompaniya", max_length=200, blank=True, db_index=True)
    phone = models.CharField("telefon", max_length=30, blank=True)
    email = models.EmailField("email", blank=True)
    address = models.CharField("manzil", max_length=255, blank=True)
    description = models.TextField("izoh", blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="created_clients",
        verbose_name="yaratgan",
    )
    is_deleted = models.BooleanField("o'chirilgan", default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "mijoz"
        verbose_name_plural = "mijozlar"
        ordering = ["-created_at"]

    def __str__(self):
        if self.company_name:
            return f"{self.full_name} ({self.company_name})"
        return self.full_name
