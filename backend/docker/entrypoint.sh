#!/bin/sh
set -e

echo "==> Ma'lumotlar bazasi migratsiyalari..."
python manage.py migrate --noinput

echo "==> Statik fayllarni yig'ish..."
python manage.py collectstatic --noinput

if [ "$SEED_DEMO" = "true" ] || [ "$SEED_DEMO" = "True" ] || [ "$SEED_DEMO" = "1" ]; then
  echo "==> Demo ma'lumotlarni tekshirish..."
  python manage.py seed_demo
fi

echo "==> Gunicorn ishga tushmoqda (port 8000)..."
exec gunicorn config.wsgi:application \
  --bind 0.0.0.0:8000 \
  --workers "${GUNICORN_WORKERS:-3}" \
  --timeout 60 \
  --access-logfile - \
  --error-logfile -
