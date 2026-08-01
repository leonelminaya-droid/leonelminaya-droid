"""Backend tests for GPS5.5 OS / PARRAKE console."""
import os
import uuid
import base64
import pytest
import requests

BASE_URL = os.environ["REACT_APP_BACKEND_URL"].rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="module")
def token(api):
    r = api.post(f"{API}/auth/login", json={"usuario": "leo", "password": "gps55"})
    assert r.status_code == 200, r.text
    data = r.json()
    assert "token" in data and "user" in data
    assert data["user"]["usuario"] == "leo"
    return data["token"]


@pytest.fixture(scope="module")
def auth(api, token):
    api.headers.update({"Authorization": f"Bearer {token}"})
    return api


# -------- AUTH
def test_login_wrong_password(api):
    r = api.post(f"{API}/auth/login", json={"usuario": "leo", "password": "WRONG"})
    assert r.status_code == 401


def test_me_requires_auth(api):
    r = requests.get(f"{API}/auth/me")
    assert r.status_code == 401


def test_me_with_token(auth):
    r = auth.get(f"{API}/auth/me")
    assert r.status_code == 200
    assert r.json()["usuario"] == "leo"


# -------- DASHBOARD / INFORMES
def test_dashboard(auth):
    r = auth.get(f"{API}/dashboard")
    assert r.status_code == 200
    d = r.json()
    for k in ["productos", "recetas", "empleados_activos", "valor_inventario",
              "productos_bajo_minimo", "compras_pendientes", "alertas"]:
        assert k in d


def test_informes(auth):
    r = auth.get(f"{API}/informes")
    assert r.status_code == 200
    d = r.json()
    for k in ["valor_inventario", "num_productos", "productos_bajo_minimo", "compras_pendientes"]:
        assert k in d
    assert isinstance(d["productos_bajo_minimo"], list)


# -------- PRODUCTOS CRUD
def test_productos_crud(auth):
    r = auth.get(f"{API}/productos")
    assert r.status_code == 200
    assert isinstance(r.json(), list)

    payload = {"nombre": f"TEST_prod_{uuid.uuid4().hex[:6]}", "categoria": "Test",
               "unidad": "kg", "stock": 10, "stock_minimo": 2, "precio_compra": 1.5}
    r = auth.post(f"{API}/productos", json=payload)
    assert r.status_code == 200, r.text
    p = r.json()
    assert p["nombre"] == payload["nombre"]
    assert "id" in p
    pid = p["id"]

    # GET verify persistence
    lst = auth.get(f"{API}/productos").json()
    assert any(x["id"] == pid for x in lst)

    # PUT
    upd = {**payload, "stock": 25}
    r = auth.put(f"{API}/productos/{pid}", json=upd)
    assert r.status_code == 200
    assert r.json()["stock"] == 25

    # DELETE
    r = auth.delete(f"{API}/productos/{pid}")
    assert r.status_code == 200


# -------- RECETAS
def test_recetas_flow(auth):
    # need a producto first
    prod = auth.post(f"{API}/productos", json={"nombre": f"TEST_ing_{uuid.uuid4().hex[:6]}",
                                               "unidad": "kg", "stock": 50, "stock_minimo": 1}).json()
    pid = prod["id"]

    r = auth.post(f"{API}/recetas", json={"nombre": f"TEST_receta_{uuid.uuid4().hex[:6]}", "raciones": 4})
    assert r.status_code == 200
    rec = r.json()
    rid = rec["id"]
    assert rec["ingredientes"] == []

    # add ingrediente
    r = auth.post(f"{API}/recetas/{rid}/ingredientes", json={"producto_id": pid, "cantidad": 2})
    assert r.status_code == 200
    receta = r.json()
    assert len(receta["ingredientes"]) == 1
    ing_id = receta["ingredientes"][0]["ing_id"]

    # GET single
    r = auth.get(f"{API}/recetas/{rid}")
    assert r.status_code == 200
    assert r.json()["id"] == rid

    # delete ingrediente
    r = auth.delete(f"{API}/ingredientes/{ing_id}")
    assert r.status_code == 200

    # bad producto ref
    r = auth.post(f"{API}/recetas/{rid}/ingredientes", json={"producto_id": "nope", "cantidad": 1})
    assert r.status_code == 404

    # delete receta
    r = auth.delete(f"{API}/recetas/{rid}")
    assert r.status_code == 200
    auth.delete(f"{API}/productos/{pid}")


# -------- PERSONAL
def test_personal_crud(auth):
    r = auth.post(f"{API}/personal", json={"nombre": f"TEST_emp_{uuid.uuid4().hex[:6]}",
                                           "puesto": "Test", "salario": 1000, "activo": True})
    assert r.status_code == 200
    eid = r.json()["id"]
    r = auth.put(f"{API}/personal/{eid}", json={"nombre": "TEST_upd", "salario": 1200, "activo": False})
    assert r.status_code == 200
    assert r.json()["salario"] == 1200
    r = auth.delete(f"{API}/personal/{eid}")
    assert r.status_code == 200


# -------- COMPRAS: create, recibir increments stock
def test_compras_flow_increments_stock(auth):
    prod = auth.post(f"{API}/productos", json={"nombre": f"TEST_compra_{uuid.uuid4().hex[:6]}",
                                               "unidad": "kg", "stock": 5, "stock_minimo": 1}).json()
    pid = prod["id"]

    r = auth.post(f"{API}/compras", json={"proveedor": "TEST_prov",
                                          "lineas": [{"producto_id": pid, "cantidad": 10, "precio": 2}]})
    assert r.status_code == 200
    cid = r.json()["id"]
    assert r.json()["recibida"] is False

    r = auth.post(f"{API}/compras/{cid}/recibir")
    assert r.status_code == 200

    # verify stock now 15
    lst = auth.get(f"{API}/productos").json()
    p = next(x for x in lst if x["id"] == pid)
    assert p["stock"] == 15

    # cannot re-receive
    r = auth.post(f"{API}/compras/{cid}/recibir")
    assert r.status_code == 400

    auth.delete(f"{API}/productos/{pid}")


# -------- COCINA
def test_cocina_produce_and_insufficient(auth):
    # create prod with lots of stock
    p1 = auth.post(f"{API}/productos", json={"nombre": f"TEST_c_{uuid.uuid4().hex[:6]}",
                                             "unidad": "kg", "stock": 20, "stock_minimo": 0}).json()
    p2 = auth.post(f"{API}/productos", json={"nombre": f"TEST_c_{uuid.uuid4().hex[:6]}",
                                             "unidad": "kg", "stock": 1, "stock_minimo": 0}).json()
    rec = auth.post(f"{API}/recetas", json={"nombre": f"TEST_r_{uuid.uuid4().hex[:6]}", "raciones": 1}).json()
    rid = rec["id"]
    auth.post(f"{API}/recetas/{rid}/ingredientes", json={"producto_id": p1["id"], "cantidad": 2})

    r = auth.get(f"{API}/cocina")
    assert r.status_code == 200
    items = r.json()
    mine = next((x for x in items if x["id"] == rid), None)
    assert mine and mine["puede_producir"] is True

    r = auth.post(f"{API}/cocina/producir/{rid}")
    assert r.status_code == 200
    # stock should decrement by 2
    new_stock = next(x for x in auth.get(f"{API}/productos").json() if x["id"] == p1["id"])["stock"]
    assert new_stock == 18

    # add heavy ingrediente to force insufficient
    auth.post(f"{API}/recetas/{rid}/ingredientes", json={"producto_id": p2["id"], "cantidad": 999})
    r = auth.post(f"{API}/cocina/producir/{rid}")
    assert r.status_code == 400

    auth.delete(f"{API}/recetas/{rid}")
    auth.delete(f"{API}/productos/{p1['id']}")
    auth.delete(f"{API}/productos/{p2['id']}")


# -------- SETTINGS
def test_settings_agent(auth):
    r = auth.post(f"{API}/settings/agent", json={"agent_url": "http://x", "agent_token": "abc"})
    assert r.status_code == 200
    r = auth.get(f"{API}/settings/agent")
    assert r.status_code == 200
    assert r.json()["agent_url"] == "http://x"
    assert r.json()["agent_token"] == "abc"


# -------- PARRAKE AI (may take time)
def test_parrake_chat(auth):
    r = auth.post(f"{API}/parrake/chat", json={"message": "¿Qué puedo cocinar hoy?"}, timeout=60)
    assert r.status_code == 200, r.text
    d = r.json()
    assert "reply" in d and "session_id" in d
    assert isinstance(d["reply"], str) and len(d["reply"]) > 0
    # history
    h = auth.get(f"{API}/parrake/history", params={"session_id": d["session_id"]})
    assert h.status_code == 200
    hist = h.json()
    assert len(hist) >= 2
    roles = {m["role"] for m in hist}
    assert "user" in roles and "parrake" in roles


def test_parrake_chat_stream(auth):
    """SSE streaming: assert deltas concat -> non-empty reply, no duplicated final full-text, history stored."""
    import json as _json
    url = f"{API}/parrake/chat/stream"
    with requests.post(url, json={"message": "¿Qué me falta reponer?"},
                       headers={**auth.headers, "Accept": "text/event-stream"},
                       stream=True, timeout=90) as r:
        assert r.status_code == 200, r.text
        assert "text/event-stream" in r.headers.get("Content-Type", "")
        session_id = None
        deltas = []
        done = False
        for raw in r.iter_lines(decode_unicode=True):
            if not raw:
                continue
            if not raw.startswith("data:"):
                continue
            payload = raw[len("data:"):].strip()
            try:
                obj = _json.loads(payload)
            except Exception:
                continue
            if "session_id" in obj and session_id is None:
                session_id = obj["session_id"]
            if "delta" in obj:
                deltas.append(obj["delta"])
            if obj.get("done"):
                done = True
                break

    assert session_id, "session_id must be first SSE event"
    assert done, "must receive done event"
    assert len(deltas) >= 2, f"expected multiple delta chunks, got {len(deltas)}"
    full = "".join(deltas)
    assert len(full.strip()) > 0
    # No final delta equal to whole accumulated text (de-duplication)
    for i, d in enumerate(deltas):
        acc_before = "".join(deltas[:i])
        assert d != acc_before or i == 0, f"delta #{i} duplicates accumulated text"
    # Also: the last delta must not equal the full text (unless it's the only one)
    if len(deltas) > 1:
        assert deltas[-1] != full, "last delta duplicates the full reply"

    # History has both user + parrake for this session
    h = auth.get(f"{API}/parrake/history", params={"session_id": session_id})
    assert h.status_code == 200
    hist = h.json()
    roles = [m["role"] for m in hist]
    assert "user" in roles and "parrake" in roles
    parrake_msg = next(m for m in hist if m["role"] == "parrake")
    assert parrake_msg["text"].strip() == full.strip()


def test_parrake_vision(auth):
    # Generate a real 64x64 PNG with PIL if available, else use a known valid larger PNG
    try:
        from PIL import Image
        import io
        img = Image.new("RGB", (64, 64), color=(255, 128, 0))
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        b64 = base64.b64encode(buf.getvalue()).decode()
    except Exception:
        pytest.skip("PIL not available to build vision image")
    r = auth.post(f"{API}/parrake/vision",
                  json={"image_base64": b64, "prompt": "Describe brevemente."}, timeout=60)
    assert r.status_code == 200, r.text
    assert "reply" in r.json()
    assert isinstance(r.json()["reply"], str) and len(r.json()["reply"]) > 0


def test_parrake_transcribe(auth):
    # Silent tiny wav
    silence_wav_b64 = ("UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=")
    r = auth.post(f"{API}/parrake/transcribe-body",
                  json={"audio_base64": silence_wav_b64, "format": "wav"}, timeout=60)
    assert r.status_code == 200, r.text
    d = r.json()
    assert "text" in d
    assert isinstance(d["text"], str)


# -------- PARRAKE TTS (server-side, female voices)
def test_parrake_tts_ok(auth):
    r = auth.post(f"{API}/parrake/tts",
                  json={"text": "Hola, tienes tres productos bajo mínimo.", "voice": "nova"},
                  timeout=60)
    assert r.status_code == 200, r.text
    ct = r.headers.get("Content-Type", "")
    assert "audio/mpeg" in ct, f"unexpected content-type: {ct}"
    assert len(r.content) > 1000, f"audio body too small: {len(r.content)}"


def test_parrake_tts_normalizes_non_female_voice(auth):
    # onyx is a male voice; backend must force a female voice (default nova) and still return 200 audio
    r = auth.post(f"{API}/parrake/tts",
                  json={"text": "prueba", "voice": "onyx"}, timeout=60)
    assert r.status_code == 200, r.text
    assert "audio/mpeg" in r.headers.get("Content-Type", "")
    assert len(r.content) > 500


def test_parrake_tts_empty_text(auth):
    r = auth.post(f"{API}/parrake/tts", json={"text": "   "}, timeout=30)
    assert r.status_code == 200, r.text
    # Empty or tiny body allowed; must NOT 500
    assert len(r.content) < 1000


def test_parrake_tts_requires_auth(api):
    r = requests.post(f"{API}/parrake/tts",
                      json={"text": "hola", "voice": "nova"}, timeout=30)
    assert r.status_code == 401


# -------- WAITLIST (landing)
def test_waitlist(api):
    email = f"test_{uuid.uuid4().hex[:10]}@example.com"
    r = api.post(f"{API}/waitlist", json={"email": email, "name": "T", "business": "B"})
    assert r.status_code == 200
    r2 = api.post(f"{API}/waitlist", json={"email": email})
    assert r2.status_code == 409
    r3 = api.post(f"{API}/waitlist", json={"email": "not-an-email"})
    assert r3.status_code == 422
    rc = api.get(f"{API}/waitlist/count")
    assert rc.status_code == 200
    assert isinstance(rc.json().get("count"), int)
