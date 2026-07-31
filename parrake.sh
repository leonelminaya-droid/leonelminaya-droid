#!/usr/bin/env bash
# ============================================================
#   parrake.sh — Un único comando que le da vida a PARRAKE
#   Arranca: MongoDB + Backend (FastAPI) + Frontend (React)
#   Uso:   ./parrake.sh
#   Parar: Ctrl+C  (detiene backend y frontend)
# ============================================================
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT/backend"
FRONTEND_DIR="$ROOT/frontend"

green() { printf "\033[0;32m%s\033[0m\n" "$1"; }
yellow() { printf "\033[1;33m%s\033[0m\n" "$1"; }
red() { printf "\033[0;31m%s\033[0m\n" "$1"; }

banner() {
  echo "============================================================"
  echo "        Dando vida a PARRAKE — GPS5.5 OS"
  echo "============================================================"
}

# --- 1. MongoDB ------------------------------------------------
start_mongo() {
  if pgrep -x mongod >/dev/null 2>&1; then
    green "• MongoDB       ya está corriendo"
    return
  fi
  if command -v systemctl >/dev/null 2>&1 && systemctl list-unit-files 2>/dev/null | grep -q '^mongod'; then
    yellow "• MongoDB       arrancando vía systemd..."
    sudo systemctl start mongod
  else
    yellow "• MongoDB       arrancando en segundo plano..."
    mkdir -p "$ROOT/.data/db"
    mongod --dbpath "$ROOT/.data/db" --bind_ip 127.0.0.1 \
      >"$ROOT/.data/mongod.log" 2>&1 &
  fi
  sleep 2
  green "• MongoDB       listo → mongodb://127.0.0.1:27017"
}

# --- 2. Backend (FastAPI) -------------------------------------
start_backend() {
  cd "$BACKEND_DIR"
  if [ ! -d ".venv" ]; then
    yellow "• Backend       creando entorno virtual e instalando dependencias..."
    python3 -m venv .venv
    ./.venv/bin/pip install -q --upgrade pip
    ./.venv/bin/pip install -q -r requirements.txt
  fi
  # Asegura .env local si no existe
  if [ ! -f ".env" ]; then
    cat > .env <<EOF
MONGO_URL="mongodb://127.0.0.1:27017"
DB_NAME="parrake"
CORS_ORIGINS="*"
EOF
  fi
  yellow "• Backend       arrancando en http://0.0.0.0:8001/api ..."
  ./.venv/bin/uvicorn server:app --host 0.0.0.0 --port 8001 &
  BACKEND_PID=$!
  green "• Backend       activo (PID $BACKEND_PID)"
}

# --- 3. Frontend (React) --------------------------------------
start_frontend() {
  cd "$FRONTEND_DIR"
  if [ ! -d "node_modules" ]; then
    yellow "• Frontend      instalando dependencias (yarn)..."
    yarn install --silent
  fi
  if [ ! -f ".env" ]; then
    echo 'REACT_APP_BACKEND_URL=http://localhost:8001' > .env
  fi
  yellow "• Frontend      arrancando en http://localhost:3000 ..."
  yarn start &
  FRONTEND_PID=$!
  green "• Frontend      activo (PID $FRONTEND_PID)"
}

cleanup() {
  echo ""
  yellow "Deteniendo PARRAKE..."
  [ -n "${BACKEND_PID:-}" ] && kill "$BACKEND_PID" 2>/dev/null || true
  [ -n "${FRONTEND_PID:-}" ] && kill "$FRONTEND_PID" 2>/dev/null || true
  green "PARRAKE detenido. ¡Hasta luego!"
  exit 0
}
trap cleanup INT TERM

# --- Run -------------------------------------------------------
banner
start_mongo
start_backend
start_frontend

echo ""
green "============================================================"
green "   PARRAKE está vivo"
green "   Frontend → http://localhost:3000"
green "   Backend  → http://localhost:8001/api"
green "   Pulsa Ctrl+C para detener todo"
green "============================================================"

# Mantiene el script vivo mientras corren backend y frontend
wait
