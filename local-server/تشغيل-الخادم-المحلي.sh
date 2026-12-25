#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "برنامج Node.js غير مثبت. ثبّت النسخة LTS من https://nodejs.org ثم أعد المحاولة."
  exit 1
fi
echo "جاري تشغيل خادم مخازن فرصة على الشبكة المحلية..."
node ./server.js
