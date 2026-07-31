#!/usr/bin/env bash
# ============================================================
#   parrake.sh — Un único comando que le da vida a PARRAKE
#   Servidor local (/opt/parrake): MongoDB + Backend + Agente
#
#   Uso:
#     sudo bash parrake.sh          # arranca todo
#     sudo bash parrake.sh stop     # detiene todo
#     sudo bash parrake.sh status   # ver estado
#     sudo bash parrake.sh logs     # ver logs en vivo
# ============================================================
set -euo pipefail

SERVICES=(mongod parrake-backend parrake-agent)
ACTION="${1:-start}"

green()  { printf "\033[0;32m%s\033[0m\n" "$1"; }
yellow() { printf "\033[1;33m%s\033[0m\n" "$1"; }
red()    { printf "\033[0;31m%s\033[0m\n" "$1"; }

need_root() {
  if [ "$(id -u)" -ne 0 ]; then
    red "Necesita privilegios: ejecuta  ->  sudo bash parrake.sh $ACTION"
    exit 1
  fi
}

has_systemd_unit() {
  systemctl list-unit-files 2>/dev/null | grep -q "^$1"
}

banner() {
  echo "============================================================"
  echo "        PARRAKE — GPS5.5 OS"
  echo "============================================================"
}

start_all() {
  banner
  for svc in "${SERVICES[@]}"; do
    if has_systemd_unit "$svc"; then
      yellow "• Arrancando $svc ..."
      systemctl enable --now "$svc" >/dev/null 2>&1 || systemctl start "$svc"
      if systemctl is-active --quiet "$svc"; then
        green  "  ✔ $svc activo"
      else
        red    "  x $svc NO arrancó. Revisa: journalctl -u $svc -n 50"
      fi
    else
      red "• Servicio '$svc' no existe como unidad systemd. ¿Instalación completa?"
    fi
  done
  echo ""
  green "============================================================"
  green "   PARRAKE está vivo"
  green "   Backend → http://127.0.0.1:8001/api"
  green "   Agente  → http://127.0.0.1:9010"
  green "   Estado  → sudo bash parrake.sh status"
  green "   Logs    → sudo bash parrake.sh logs"
  green "============================================================"
}

stop_all() {
  banner
  for svc in "${SERVICES[@]}"; do
    if has_systemd_unit "$svc"; then
      yellow "• Deteniendo $svc ..."
      systemctl stop "$svc" || true
    fi
  done
  green "PARRAKE detenido."
}

status_all() {
  systemctl --no-pager status "${SERVICES[@]}" || true
}

logs_all() {
  journalctl -f -u parrake-backend -u parrake-agent
}

case "$ACTION" in
  start)  need_root; start_all ;;
  stop)   need_root; stop_all ;;
  restart) need_root; stop_all; start_all ;;
  status) status_all ;;
  logs)   logs_all ;;
  *) red "Acción no válida: $ACTION"; echo "Usa: start | stop | restart | status | logs"; exit 1 ;;
esac
