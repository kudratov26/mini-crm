from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.accounts.models import User
from apps.clients.models import Client
from apps.tasks.models import Task, TaskComment


class Command(BaseCommand):
    help = "Demo foydalanuvchilar, mijozlar, topshiriqlar va izohlarni yaratadi."

    def handle(self, *args, **options):
        today = timezone.localdate()

        def ensure_user(email, password, role, first_name, last_name, phone=""):
            user = User.objects.filter(email=email).first()
            if user:
                return user, False
            extra = {"role": role, "first_name": first_name, "last_name": last_name, "phone": phone}
            if role == User.Role.ADMIN:
                extra.update(is_staff=True, is_superuser=True)
            user = User.objects.create_user(email=email, password=password, **extra)
            return user, True

        admin, created_admin = ensure_user(
            "admin@webtexno.uz", "Admin123!", User.Role.ADMIN, "Aziz", "Karimov", "+998901112233"
        )
        manager, created_manager = ensure_user(
            "manager@webtexno.uz",
            "Manager123!",
            User.Role.MANAGER,
            "Dilnoza",
            "Rahimova",
            "+998902223344",
        )
        employee, created_employee = ensure_user(
            "shoxrux@webtexno.uz",
            "Employee123!",
            User.Role.EMPLOYEE,
            "Shoxrux",
            "Udaynazarov",
            "+998903334455",
        )
        employee2, created_employee2 = ensure_user(
            "jasur@webtexno.uz",
            "Employee123!",
            User.Role.EMPLOYEE,
            "Jasur",
            "Toshmatov",
            "+998904445566",
        )
        employee3, created_employee3 = ensure_user(
            "malika@webtexno.uz",
            "Employee123!",
            User.Role.EMPLOYEE,
            "Malika",
            "Yusupova",
            "+998905556677",
        )

        client_specs = [
            {
                "full_name": "Otabek Sultonov",
                "company_name": "Techno Soft MChJ",
                "phone": "+998901234567",
                "email": "otabek@technosoft.uz",
                "address": "Toshkent, Amir Temur ko'chasi 108",
                "description": "Korporativ veb-sayt va CRM integratsiyasi bo'yicha mijoz.",
            },
            {
                "full_name": "Nargiza Abdullayeva",
                "company_name": "Green Market",
                "phone": "+998902345678",
                "email": "nargiza@greenmarket.uz",
                "address": "Toshkent, Chilonzor tumani",
                "description": "Onlayn do'kon uchun marketing va SMM xizmatlari.",
            },
            {
                "full_name": "Rustam Qodirov",
                "company_name": "BuildPro",
                "phone": "+998903456789",
                "email": "rustam@buildpro.uz",
                "address": "Samarqand, Registon ko'chasi 12",
                "description": "Qurilish kompaniyasi uchun ichki avtomatlashtirish.",
            },
            {
                "full_name": "Zulfiya Ismoilova",
                "company_name": "MedLine Clinic",
                "phone": "+998904567890",
                "email": "zulfiya@medline.uz",
                "address": "Toshkent, Yunusobod tumani",
                "description": "Klinika uchun mobil ilova va navbat tizimi.",
            },
            {
                "full_name": "Sardor Aliyev",
                "company_name": "AutoStar",
                "phone": "+998905678901",
                "email": "sardor@autostar.uz",
                "address": "Toshkent, Sergeli tumani",
                "description": "Avtosalon uchun lead boshqaruv tizimi.",
            },
            {
                "full_name": "Kamola Nazarova",
                "company_name": "EduFuture",
                "phone": "+998906789012",
                "email": "kamola@edufuture.uz",
                "address": "Toshkent, Mirzo Ulug'bek tumani",
                "description": "Ta'lim platformasi uchun dizayn va kontent.",
            },
        ]
        clients = []
        for spec in client_specs:
            client, _ = Client.objects.get_or_create(
                full_name=spec["full_name"], created_by=manager, defaults=spec
            )
            clients.append(client)

        task_specs = [
            ("Korporativ sayt dizaynini yangilash", 0, employee, Task.Status.IN_PROGRESS, Task.Priority.HIGH, 2, "Yangi brend uslubiga mos landing page tayyorlash."),
            ("CRM tizimini integratsiya qilish", 0, employee, Task.Status.IN_PROGRESS, Task.Priority.URGENT, -3, "Mavjud 1C tizimi bilan ikki tomonlama sinxronizatsiya."),
            ("SMM kontent rejasini tuzish", 1, employee2, Task.Status.NEW, Task.Priority.MEDIUM, 5, "Noyabr oyi uchun 20 ta post g'oyasi va matnlari."),
            ("Google Ads kampaniyasini sozlash", 1, employee2, Task.Status.COMPLETED, Task.Priority.HIGH, -5, "Qidiruv kampaniyasi va konversiya kuzatuvi sozlandi."),
            ("Qurilish obyektlari dashboardi", 2, employee, Task.Status.NEW, Task.Priority.MEDIUM, 10, "Obyektlar bo'yicha xarajatlar va progress ko'rinishi."),
            ("Mobil ilova prototipi", 3, employee3, Task.Status.IN_PROGRESS, Task.Priority.HIGH, 4, "Navbat olish va shifokor jadvali ekranlari."),
            ("Klinika uchun logotip", 3, employee3, Task.Status.COMPLETED, Task.Priority.LOW, -8, "Yangi logotip va brend qo'llanmasi topshirildi."),
            ("Lead boshqaruv moduli", 4, employee2, Task.Status.NEW, Task.Priority.URGENT, 1, "Avtosalon leadlarini avtomatik taqsimlash."),
            ("Eski sayt auditi", 4, employee, Task.Status.CANCELLED, Task.Priority.LOW, -1, "Mijoz yangi saytga o'tishga qaror qildi."),
            ("Ta'lim platformasi UI kit", 5, employee3, Task.Status.IN_PROGRESS, Task.Priority.MEDIUM, 7, "Komponentlar kutubxonasi va Figma fayllari."),
            ("Yillik hisobot prezentatsiyasi", 0, None, Task.Status.NEW, Task.Priority.MEDIUM, 14, "2026-yil natijalari bo'yicha taqdimot."),
            ("Mijozlar bazasini tozalash", 2, employee2, Task.Status.COMPLETED, Task.Priority.LOW, -10, "Dublikatlar va eskirgan kontaktlar olib tashlandi."),
            ("Support chat vidjeti", 1, employee, Task.Status.NEW, Task.Priority.HIGH, -2, "Saytga Telegram va WhatsApp integratsiyasi."),
            ("Yangi tariflar sahifasi", 5, employee3, Task.Status.IN_PROGRESS, Task.Priority.LOW, 3, "Tariflar taqqoslash jadvali va FAQ."),
        ]

        tasks = []
        for title, client_idx, assignee, status, priority, due_offset, description in task_specs:
            task, _ = Task.objects.get_or_create(
                title=title,
                defaults={
                    "description": description,
                    "client": clients[client_idx],
                    "assigned_to": assignee,
                    "created_by": manager,
                    "status": status,
                    "priority": priority,
                    "due_date": today + timedelta(days=due_offset),
                },
            )
            tasks.append(task)

        comment_specs = [
            (0, manager, "Dizayn bo'yicha mijoz bilan kelishildi, ertaga maketni ko'rsatamiz."),
            (0, employee, "Hero va xizmatlar bloki tayyor. Narxlar bo'limini kutmoqdaman."),
            (1, manager, "Integratsiya uchun API kalitlarini mijozdan so'radim."),
            (1, employee, "Sinov muhitida ulanish ishladi, production kalitlarini kutmoqdaman."),
            (5, employee3, "Navbat ekranining birinchi versiyasi tayyor."),
            (7, manager, "Bu topshiriqni birinchi navbatda yakunlash kerak."),
            (12, employee, "Chat vidjeti uchun dizayn namunalari yuborildi."),
        ]
        for task_idx, author, text in comment_specs:
            TaskComment.objects.get_or_create(
                task=tasks[task_idx], user=author, comment=text
            )

        created_total = sum(
            [
                created_admin,
                created_manager,
                created_employee,
                created_employee2,
                created_employee3,
            ]
        )
        if created_total:
            self.stdout.write(self.style.SUCCESS("Demo ma'lumotlar yaratildi."))
        else:
            self.stdout.write(self.style.WARNING("Demo ma'lumotlar allaqachon mavjud."))
        self.stdout.write("")
        self.stdout.write("Demo hisoblar:")
        self.stdout.write("  Admin:    admin@webtexno.uz / Admin123!")
        self.stdout.write("  Manager:  manager@webtexno.uz / Manager123!")
        self.stdout.write("  Employee: shoxrux@webtexno.uz / Employee123!")
        self.stdout.write("  Employee: jasur@webtexno.uz / Employee123!")
        self.stdout.write("  Employee: malika@webtexno.uz / Employee123!")
