#!/bin/bash
set -eu
cd "$(dirname "$0")/agent"
export YUNFAN_PORT=3092 YUNFAN_WORKDIR="$PWD/../办公区"
if [[ "${1:-}" == "--check" ]]; then exec ./Start.command --check; fi
if /usr/sbin/lsof -nP -iTCP:3092 -sTCP:LISTEN -t >/dev/null 2>&1; then
  echo '3092 已在使用，请确认该服务是云帆后再访问本地页面。'
  exit 0
fi
exec ./Start-Web.command --host 127.0.0.1
