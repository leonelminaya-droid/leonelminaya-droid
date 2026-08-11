#!/usr/bin/env bash
# =============================================================================
#   PARRAKE LOCAL — Instalador todo-en-uno para Ubuntu (mini PC)
#   Instala: MongoDB · Ollama (chat + visión) · Piper (voz) · faster-whisper
#            backend FastAPI · frontend React (build estático) · cloudflared
#   Uso:   sudo bash install-local.sh
# =============================================================================
set -euo pipefail

# --- Configuración -----------------------------------------------------------
APP_DIR="${APP_DIR:-/opt/parrake-web}"
APP_USER="${APP_USER:-$SUDO_USER}"
: "${APP_USER:=$(logname 2>/dev/null || echo root)}"
BACKEND_PORT="${BACKEND_PORT:-8001}"
FRONTEND_PORT="${FRONTEND_PORT:-3000}"
OLLAMA_CHAT_MODEL="${OLLAMA_CHAT_MODEL:-qwen2.5:7b-instruct}"
OLLAMA_VISION_MODEL="${OLLAMA_VISION_MODEL:-llava:7b}"
# Voz Piper (español). Puedes cambiarla luego editando el .env.
PIPER_VOICE_URL="${PIPER_VOICE_URL:-https://huggingface.co/rhasspy/piper-voices/resolve/main/es/es_ES/sharvard/medium/es_ES-sharvard-medium.onnx}"
PIPER_VOICE_JSON_URL="${PIPER_VOICE_JSON_URL:-${PIPER_VOICE_URL}.json}"
PIPER_VERSION="${PIPER_VERSION:-2023.11.14-2}"
PIPER_ARCH="${PIPER_ARCH:-linux_x86_64}"
WHISPER_MODEL="${WHISPER_MODEL:-small}"

green(){ printf "\033[0;32m%s\033[0m\n" "$1"; }
yellow(){ printf "\033[1;33m%s\033[0m\n" "$1"; }
red(){ printf "\033[0;31m%s\033[0m\n" "$1"; }

if [ "$(id -u)" -ne 0 ]; then red "Ejecuta con sudo: sudo bash install-local.sh"; exit 1; fi
green "Instalando PARRAKE LOCAL en $APP_DIR (usuario: $APP_USER)"

# --- 0. Paquetes del sistema -------------------------------------------------
yellow "[1/8] Paquetes del sistema (curl, ffmpeg, mongodb, node/yarn, python venv)..."
apt-get update -y
apt-get install -y curl ca-certificates gnupg lsb-release ffmpeg python3-venv python3-pip unzip jq nginx
# MongoDB Community (usa el paquete de Ubuntu si existe; si no, mongod puede ya estar instalado por PARRAKE original)
if ! command -v mongod >/dev/null 2>&1; then
  apt-get install -y mongodb-org || apt-get install -y mongodb || true
fi
# Node/Yarn (si no están)
if ! command -v yarn >/dev/null 2>&1; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash - || true
  apt-get install -y nodejs
  npm install -g yarn
fi

systemctl enable --now mongod 2>/dev/null || true

# --- 1. Ollama ---------------------------------------------------------------
yellow "[2/8] Ollama (motor de LLM local)..."
if ! command -v ollama >/dev/null 2>&1; then
  curl -fsSL https://ollama.com/install.sh | sh
fi
systemctl enable --now ollama || true
sleep 3
yellow "    · Descargando modelos ($OLLAMA_CHAT_MODEL, $OLLAMA_VISION_MODEL)..."
sudo -u "$APP_USER" ollama pull "$OLLAMA_CHAT_MODEL"
sudo -u "$APP_USER" ollama pull "$OLLAMA_VISION_MODEL"

# --- 2. Piper (TTS local) ----------------------------------------------------
yellow "[3/8] Piper (voz local en español)..."
mkdir -p "$APP_DIR/voices" /usr/local/lib/piper
if ! command -v piper >/dev/null 2>&1; then
  TMPD=$(mktemp -d)
  curl -fsSL "https://github.com/rhasspy/piper/releases/download/${PIPER_VERSION}/piper_${PIPER_ARCH}.tar.gz" -o "$TMPD/piper.tgz"
  tar -xzf "$TMPD/piper.tgz" -C /usr/local/lib/piper --strip-components=1
  ln -sf /usr/local/lib/piper/piper /usr/local/bin/piper
  rm -rf "$TMPD"
fi
VOICE_FILE="$APP_DIR/voices/$(basename "$PIPER_VOICE_URL")"
if [ ! -f "$VOICE_FILE" ]; then
  curl -fsSL "$PIPER_VOICE_URL"      -o "$VOICE_FILE"
  curl -fsSL "$PIPER_VOICE_JSON_URL" -o "${VOICE_FILE}.json"
fi

# --- 3. Código de la app -----------------------------------------------------
yellow "[4/8] Preparando código de la app en $APP_DIR ..."
mkdir -p "$APP_DIR"
# Si estás ejecutando desde el propio repo, copiamos backend/ y frontend/ ; si no, avisa.
SRC_DIR="$(dirname "$(readlink -f "$0")")/.."
if [ -d "$SRC_DIR/backend" ] && [ -d "$SRC_DIR/frontend" ]; then
  rsync -a --delete --exclude node_modules --exclude .venv --exclude build "$SRC_DIR/backend/" "$APP_DIR/backend/"
  rsync -a --delete --exclude node_modules --exclude build "$SRC_DIR/frontend/" "$APP_DIR/frontend/"
else
  red "No encuentro backend/ ni frontend/ junto al script. Copia el repo a $APP_DIR manualmente."
  exit 1
fi
chown -R "$APP_USER":"$APP_USER" "$APP_DIR"

# --- 4. Backend: entorno Python ---------------------------------------------
yellow "[5/8] Backend Python (venv + dependencias + faster-whisper)..."
sudo -u "$APP_USER" bash -c "
  cd '$APP_DIR/backend'
  python3 -m venv .venv
  ./.venv/bin/pip install -q --upgrade pip
  ./.venv/bin/pip install -q -r requirements.txt
  ./.venv/bin/pip install -q -r requirements-local.txt
"

# .env local
cat > "$APP_DIR/backend/.env" <<EOF
MONGO_URL="mongodb://127.0.0.1:27017"
DB_NAME="parrake"
CORS_ORIGINS="*"
JWT_SECRET="$(head -c 24 /dev/urandom | base64 | tr -d '=+/')"
ADMIN_USER="leo"
ADMIN_PASSWORD="gps55"

AI_MODE="local"
OLLAMA_URL="http://127.0.0.1:11434"
OLLAMA_CHAT_MODEL="$OLLAMA_CHAT_MODEL"
OLLAMA_VISION_MODEL="$OLLAMA_VISION_MODEL"
PIPER_BIN="/usr/local/bin/piper"
PIPER_VOICE="$VOICE_FILE"
WHISPER_MODEL="$WHISPER_MODEL"
WHISPER_LANG="es"
EOF
chown "$APP_USER":"$APP_USER" "$APP_DIR/backend/.env"

# --- 5. Frontend: build estático --------------------------------------------
yellow "[6/8] Frontend (yarn install + build)..."
# URL relativa: la misma URL sirve frontend + /api gracias al proxy de nginx.
echo "REACT_APP_BACKEND_URL=" > "$APP_DIR/frontend/.env"
chown "$APP_USER":"$APP_USER" "$APP_DIR/frontend/.env"
sudo -u "$APP_USER" bash -c "cd '$APP_DIR/frontend' && yarn install --silent && yarn build"

# --- 6. nginx (sirve frontend + /api → backend) + systemd backend -----------
yellow "[7/8] nginx + servicio backend..."
cat > /etc/nginx/sites-available/parrake-web <<EOF
server {
    listen ${FRONTEND_PORT} default_server;
    listen [::]:${FRONTEND_PORT} default_server;
    server_name _;

    root $APP_DIR/frontend/build;
    index index.html;

    # Streaming SSE + subidas de imagen/audio grandes
    client_max_body_size 25m;
    proxy_buffering off;
    proxy_read_timeout 300s;

    location /api/ {
        proxy_pass http://127.0.0.1:${BACKEND_PORT};
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }

    location / {
        try_files \$uri /index.html;
    }
}
EOF
rm -f /etc/nginx/sites-enabled/default
ln -sf /etc/nginx/sites-available/parrake-web /etc/nginx/sites-enabled/parrake-web
nginx -t && systemctl enable --now nginx && systemctl reload nginx

cat > /etc/systemd/system/parrake-web-backend.service <<EOF
[Unit]
Description=PARRAKE Web · Backend (FastAPI + IA local)
After=network.target mongod.service ollama.service

[Service]
User=$APP_USER
WorkingDirectory=$APP_DIR/backend
EnvironmentFile=$APP_DIR/backend/.env
ExecStart=$APP_DIR/backend/.venv/bin/uvicorn server:app --host 127.0.0.1 --port $BACKEND_PORT
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable --now parrake-web-backend

# --- 7. Cloudflare Tunnel (opcional pero recomendado) -----------------------
yellow "[8/8] cloudflared (HTTPS desde cualquier parte)..."
if ! command -v cloudflared >/dev/null 2>&1; then
  curl -fsSL https://pkg.cloudflare.com/install.sh | bash || true
  apt-get install -y cloudflared || {
    ARCH=$(dpkg --print-architecture)
    curl -fsSL "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-${ARCH}" -o /usr/local/bin/cloudflared
    chmod +x /usr/local/bin/cloudflared
  }
fi

echo ""
LAN_IP=$(hostname -I | awk '{print $1}')
green "============================================================"
green "  PARRAKE LOCAL instalado. Servicios activos:"
green "    · MongoDB      : sudo systemctl status mongod"
green "    · Ollama       : sudo systemctl status ollama"
green "    · Backend      : sudo systemctl status parrake-web-backend    (interno :$BACKEND_PORT)"
green "    · Nginx/Front  : sudo systemctl status nginx                  (público :$FRONTEND_PORT)"
green ""
green "  En tu LAN abre:   http://${LAN_IP}:${FRONTEND_PORT}/console"
green "  Login:            leo / gps55"
green ""
green "  Para acceso HTTPS desde cualquier parte (móvil, cámara, micro, PWA):"
green "    1) cloudflared tunnel login"
green "    2) cloudflared tunnel create parrake-web"
green "    3) cloudflared tunnel route dns parrake-web parrake.TUDOMINIO.com"
green "    4) Copia scripts/cloudflared-config.yml.example a /etc/cloudflared/config.yml"
green "       y ajusta <TUNNEL_ID> y el dominio."
green "    5) sudo cloudflared service install"
green "============================================================"
