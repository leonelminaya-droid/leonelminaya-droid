# PARRAKE LOCAL — Todo en tu mini PC (sin dependencias)

Instalador todo-en-uno para tu mini PC (Ubuntu). Deja PARRAKE funcionando **100%
en local** con IA offline y accesible desde **cualquier parte** vía Cloudflare
Tunnel (HTTPS gratis, sin abrir puertos).

## Qué se instala

- **MongoDB** (si no lo tenías)
- **Ollama** + modelos: `qwen2.5:7b-instruct` (chat) y `llava:7b` (visión)
- **Piper** + voz española (`es_ES-sharvard-medium`) — voz local sin claves
- **faster-whisper** (`small`) — transcripción de voz local
- **Backend FastAPI** (con `AI_MODE=local`) como servicio systemd
- **Nginx** sirviendo el frontend + proxy a la API en la misma URL
- **cloudflared** (para el HTTPS público opcional)

## Instalación

```bash
sudo bash scripts/install-local.sh
```

Recomendado: descarga primero todo el repo a tu mini PC (por ejemplo en
`~/parrake-web`) y ejecuta el script desde ahí — copiará `backend/` y
`frontend/` a `/opt/parrake-web/`.

Personalización opcional antes de lanzar:

```bash
sudo APP_DIR=/opt/parrake-web \
     BACKEND_PORT=8001 FRONTEND_PORT=3000 \
     OLLAMA_CHAT_MODEL=qwen2.5:7b-instruct \
     OLLAMA_VISION_MODEL=llava:7b \
     WHISPER_MODEL=small \
     bash scripts/install-local.sh
```

## Comprobar que funciona

En tu LAN, desde cualquier navegador de tu casa:
```
http://<IP-de-tu-miniPC>:3000/console
```
Usuario: `leo` · Contraseña: `gps55`.

Comprueba los servicios:
```bash
sudo systemctl status mongod ollama parrake-web-backend nginx
```
Logs:
```bash
sudo journalctl -u parrake-web-backend -f
```

## Acceso desde cualquier parte (HTTPS + móvil)

Cloudflare Tunnel te da un dominio con HTTPS y sin abrir puertos.

```bash
cloudflared tunnel login                          # abre el navegador y elige tu dominio
cloudflared tunnel create parrake-web             # anota el <TUNNEL_ID>
cloudflared tunnel route dns parrake-web parrake.TUDOMINIO.com
sudo mkdir -p /etc/cloudflared
sudo cp scripts/cloudflared-config.yml.example /etc/cloudflared/config.yml
sudo nano /etc/cloudflared/config.yml             # sustituye <TUNNEL_ID> y el dominio
sudo cloudflared service install
sudo systemctl restart cloudflared
```

Ahora entras desde el móvil a `https://parrake.TUDOMINIO.com/console` y desde
Chrome/Safari lo instalas como app (menú → "Añadir a pantalla de inicio").
Al ser HTTPS, la **cámara, el micro y la instalación PWA** funcionan.

## Cambiar la voz de mujer

Descarga otra voz Piper y apunta `PIPER_VOICE` en `/opt/parrake-web/backend/.env`.
Listado oficial: `https://huggingface.co/rhasspy/piper-voices/tree/main/es`

## Cambiar el modelo de IA

Edita `/opt/parrake-web/backend/.env`:
```
OLLAMA_CHAT_MODEL=llama3.1:8b-instruct   # u otro
OLLAMA_VISION_MODEL=llama3.2-vision:11b  # si te sobra RAM
```
Descarga previa: `ollama pull <modelo>` y `sudo systemctl restart parrake-web-backend`.
