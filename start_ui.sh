#!/bin/bash
# 一键启动 TorchCode 网页界面：后端 FastAPI (127.0.0.1:8000) + 前端 Next.js (127.0.0.1:3000)。
# 按 Ctrl+C 同时关闭两者；也可以在另一个终端运行 ./stop_ui.sh。
#
# Python 环境按以下顺序查找，第一个可用的生效：
#   1. 环境变量 TORCHCODE_PYTHON
#   2. 仓库根目录 local.env 里的 TORCHCODE_PYTHON（这个文件不进 git，适合写本机路径）
#   3. 仓库里的 .venv/bin/python
#   4. 当前 PATH 里的 python3
# 选中的 Python 需要装有 api/requirements.txt 里的包。
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
WEB_DIR="$ROOT_DIR/web"
PID_FILE="$ROOT_DIR/data/.ui_pids"

if [ -z "${TORCHCODE_PYTHON:-}" ] && [ -f "$ROOT_DIR/local.env" ]; then
  # shellcheck disable=SC1091
  source "$ROOT_DIR/local.env"
fi

PYTHON_BIN="${TORCHCODE_PYTHON:-}"
if [ -z "$PYTHON_BIN" ] && [ -x "$ROOT_DIR/.venv/bin/python" ]; then
  PYTHON_BIN="$ROOT_DIR/.venv/bin/python"
fi
if [ -z "$PYTHON_BIN" ]; then
  PYTHON_BIN="$(command -v python3 || true)"
fi
if [ -z "$PYTHON_BIN" ] || [ ! -x "$PYTHON_BIN" ]; then
  echo "❌ 没有找到 Python。请在 local.env 里写上 TORCHCODE_PYTHON=<python 路径>。"
  exit 1
fi
if ! "$PYTHON_BIN" -c "import torch, fastapi, uvicorn" 2>/dev/null; then
  echo "❌ $PYTHON_BIN 缺少依赖。请先运行："
  echo "   \"$PYTHON_BIN\" -m pip install -r \"$ROOT_DIR/api/requirements.txt\""
  echo "   或在 local.env 里用 TORCHCODE_PYTHON 指定一个已经装好的环境。"
  exit 1
fi

NPM_BIN="${TORCHCODE_NPM:-$(command -v npm || true)}"
for candidate in /opt/homebrew/bin/npm /usr/local/bin/npm; do
  if [ -z "$NPM_BIN" ] && [ -x "$candidate" ]; then
    NPM_BIN="$candidate"
  fi
done
if [ -z "$NPM_BIN" ]; then
  echo "❌ 没有找到 npm。请先安装 Node.js（https://nodejs.org 或 brew install node）。"
  exit 1
fi
# npm 通过 PATH 找 node，所以把 npm 所在目录放到前面
export PATH="$(dirname "$NPM_BIN"):$PATH"

mkdir -p "$ROOT_DIR/data"

# Clean up any previous TorchCode UI processes started by this script
if [ -f "$PID_FILE" ]; then
  while read -r old_pid; do
    if [ -n "$old_pid" ] && kill -0 "$old_pid" 2>/dev/null; then
      kill "$old_pid" 2>/dev/null || true
    fi
  done < "$PID_FILE"
  rm -f "$PID_FILE"
fi

# Install frontend dependencies on first run (node_modules is not in git)
if [ ! -d "$WEB_DIR/node_modules" ]; then
  echo "📦 首次运行，正在安装前端依赖..."
  "$NPM_BIN" --prefix "$WEB_DIR" ci
fi

# Build the frontend if it was never built, or if its sources changed since the last build
needs_build=0
if [ ! -f "$WEB_DIR/.next/BUILD_ID" ]; then
  needs_build=1
elif [ -n "$(find "$WEB_DIR/src" "$WEB_DIR/public" "$WEB_DIR/package.json" "$WEB_DIR/package-lock.json" "$WEB_DIR"/next.config.* \
            -newer "$WEB_DIR/.next/BUILD_ID" -print -quit 2>/dev/null)" ]; then
  needs_build=1
fi
if [ "$needs_build" = 1 ]; then
  echo "📦 正在构建前端（代码有改动或首次运行）..."
  NEXT_TELEMETRY_DISABLED=1 "$NPM_BIN" --prefix "$WEB_DIR" run build
fi

cleanup() {
  echo ""
  echo "🛑 正在关闭 TorchCode 本地服务..."
  if [ -n "${API_PID:-}" ] && kill -0 "$API_PID" 2>/dev/null; then
    kill "$API_PID" 2>/dev/null || true
  fi
  if [ -n "${WEB_PID:-}" ] && kill -0 "$WEB_PID" 2>/dev/null; then
    kill "$WEB_PID" 2>/dev/null || true
  fi
  rm -f "$PID_FILE"
  echo "✅ 已全部关闭。"
}

trap cleanup EXIT INT TERM

echo "🚀 启动后端 (FastAPI, 127.0.0.1:8000)..."
"$PYTHON_BIN" -m uvicorn api.main:app \
  --app-dir "$ROOT_DIR" \
  --host 127.0.0.1 \
  --port 8000 \
  --log-level warning &
API_PID=$!

echo "🚀 启动前端 (Next.js 生产模式, 127.0.0.1:3000)..."
NEXT_TELEMETRY_DISABLED=1 "$NPM_BIN" --prefix "$WEB_DIR" run start -- -H 127.0.0.1 -p 3000 >/dev/null 2>&1 &
WEB_PID=$!

printf "%s\n%s\n" "$API_PID" "$WEB_PID" > "$PID_FILE"

# Wait until both answer (up to about 15 seconds)
ready=0
for _ in $(seq 1 75); do
  if curl -s -o /dev/null http://127.0.0.1:3000 && curl -s -o /dev/null http://127.0.0.1:8000/api/tasks; then
    ready=1
    break
  fi
  sleep 0.2
done
if [ "$ready" != 1 ]; then
  echo "⚠️  服务还没有响应，可能仍在启动，或者 3000 / 8000 端口被占用。"
fi

echo "✅ TorchCode 本地 Web UI: http://localhost:3000"
echo "💡 按 Ctrl+C 即可一键同时关闭前后端服务。"

if [ -d "/Applications/Microsoft Edge.app" ]; then
  open -a "Microsoft Edge" http://localhost:3000
else
  open http://localhost:3000
fi

wait "$API_PID" "$WEB_PID"
