#!/bin/bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
PID_FILE="$ROOT_DIR/data/.ui_pids"

if [ ! -f "$PID_FILE" ]; then
  echo "ℹ️ 没有检测到正在运行的 TorchCode UI 进程记录。"
  exit 0
fi

while read -r pid; do
  if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
    kill "$pid" 2>/dev/null || true
    echo "🛑 已停止进程 $pid"
  fi
done < "$PID_FILE"

rm -f "$PID_FILE"
echo "✅ TorchCode 本地服务已全部停止。"
