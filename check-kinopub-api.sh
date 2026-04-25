#!/bin/bash
# check-kinopub-api.sh — проверяет что реально возвращает Kinopub API

BASE="https://api.service-kp.com"
CLIENT_ID="xbmc"
CLIENT_SECRET="cgg3gtifu46urtfp2zp1nqtba0k2ezxh"

echo "==> Запрашиваю device code..."
RESP=$(curl -s -X POST "$BASE/oauth2/device" \
  --data "grant_type=device_code&client_id=$CLIENT_ID&client_secret=$CLIENT_SECRET")

CODE=$(echo "$RESP"     | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['code'])")
USER_CODE=$(echo "$RESP" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['user_code'])")
VERIF_URI=$(echo "$RESP" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['verification_uri'])")

echo ""
echo "========================================="
echo "  Открой: $VERIF_URI"
echo "  Введи код: $USER_CODE"
echo "========================================="
echo ""
read -p "Нажми ENTER когда введёшь код на сайте..."

echo ""
echo "==> Получаю токен..."
TOKEN_RESP=$(curl -s -X POST "$BASE/oauth2/device" \
  --data "grant_type=device_token&client_id=$CLIENT_ID&client_secret=$CLIENT_SECRET&code=$CODE")

TOKEN=$(echo "$TOKEN_RESP" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('access_token',''))" 2>/dev/null)

if [ -z "$TOKEN" ]; then
  echo "Ошибка получения токена:"
  echo "$TOKEN_RESP"
  exit 1
fi

echo "Токен получен: ${TOKEN:0:20}..."
echo ""

echo "==> Все поля первого айтема..."
curl -s "$BASE/v1/items?page=1&perpage=1" \
  -H "Authorization: Bearer $TOKEN" \
  | python3 -c "
import sys, json
d = json.load(sys.stdin)
item = d.get('items', [{}])[0]
print('--- Скалярные поля item ---')
for k, v in item.items():
    if not isinstance(v, (dict, list)):
        print(f'  {k}: {repr(v)}')
    else:
        print(f'  {k}: [{type(v).__name__}, len={len(v)}]')
"

echo ""
echo "==> Структура ответа /v1/genres..."
curl -s "$BASE/v1/genres" \
  -H "Authorization: Bearer $TOKEN" \
  | python3 -c "
import sys, json
d = json.load(sys.stdin)
print('Ключи ответа:', list(d.keys()))
items = d.get('items', d.get('genres', []))
if items:
    print('Первый жанр:', items[0])
    print('Всего жанров:', len(items))
"
