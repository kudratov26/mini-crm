.PHONY: help env up down build logs ps seed migrate test-backend test-frontend clean

help: ## Mavjud buyruqlarni ko'rsatish
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-16s\033[0m %s\n", $$1, $$2}'

env: ## .env faylini namunadan yaratish
	@test -f .env || cp .env.example .env
	@echo ".env tayyor."

up: env ## To'liq stackni ishga tushirish (3000 + 8000)
	docker compose up --build

down: ## Konteynerlarni to'xtatish
	docker compose down

build: ## Imijlarni qayta qurish
	docker compose build

logs: ## Loglarni kuzatish
	docker compose logs -f --tail=100

ps: ## Konteynerlar holati
	docker compose ps

seed: ## Demo ma'lumotlarni qo'lda yaratish
	docker compose exec backend python manage.py seed_demo

migrate: ## Migratsiyalarni qo'lda qo'llash
	docker compose exec backend python manage.py migrate

test-backend: ## Backend testlarini lokal muhitda ishga tushirish
	cd backend && .venv/bin/python manage.py test apps

test-frontend: ## Frontend typecheck va production build
	cd frontend && npm run typecheck && npm run build

clean: ## Konteynerlar va volume'larni o'chirish (ma'lumotlar yo'qoladi)
	docker compose down -v
