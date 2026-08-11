from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import uuid
import base64
import logging
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request
from fastapi.responses import StreamingResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, ConfigDict, field_validator

import auth as auth_mod
import parrake_ai

# ------------------------------------------------------------------ DB
mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

app = FastAPI(title="GPS5.5 OS API")
app.state.db = db
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("gps55")


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def new_id() -> str:
    return str(uuid.uuid4())


# ------------------------------------------------------------------ Models
class LoginIn(BaseModel):
    usuario: Optional[str] = None
    username: Optional[str] = None
    password: str

    def name(self) -> str:
        return (self.usuario or self.username or "").strip().lower()


class ProductoIn(BaseModel):
    nombre: str
    categoria: str = ""
    unidad: str = "ud"
    stock: float = 0
    stock_minimo: float = 0
    precio_compra: float = 0
    precio_venta: float = 0


class RecetaIn(BaseModel):
    nombre: str
    raciones: int = 1
    activa: bool = True


class IngredienteIn(BaseModel):
    producto_id: str
    cantidad: float


class EmpleadoIn(BaseModel):
    nombre: str
    puesto: str = ""
    telefono: str = ""
    salario: float = 0
    activo: bool = True


class CompraLineaIn(BaseModel):
    producto_id: str
    cantidad: float
    precio: float = 0


class CompraIn(BaseModel):
    proveedor: str
    lineas: List[CompraLineaIn] = []


class ChatIn(BaseModel):
    message: str
    session_id: str = ""


class VisionIn(BaseModel):
    image_base64: str
    prompt: str = ""
    session_id: str = ""


class TranscribeIn(BaseModel):
    audio_base64: str
    format: str = "webm"


class TTSIn(BaseModel):
    text: str
    voice: str = "nova"


class OSCommandIn(BaseModel):
    command: str


class AgentSettings(BaseModel):
    agent_url: str = ""
    agent_token: str = ""


class WaitlistCreate(BaseModel):
    email: str
    name: str = ""
    business: str = ""

    @field_validator("email")
    @classmethod
    def _v(cls, v: str) -> str:
        import re
        v = v.strip().lower()
        if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", v):
            raise ValueError("Correo electrónico no válido")
        return v


# ------------------------------------------------------------------ Helpers
async def business_context() -> str:
    prods = await db.productos.find({}, {"_id": 0}).to_list(500)
    recetas = await db.recetas.find({}, {"_id": 0}).to_list(500)
    empleados = await db.personal.find({"activo": True}, {"_id": 0}).to_list(500)
    compras_pend = await db.compras.count_documents({"recibida": False})

    lines = ["INVENTARIO:"]
    for p in prods:
        flag = " (BAJO MÍNIMO)" if p["stock"] < p["stock_minimo"] else ""
        lines.append(f"  - {p['nombre']}: {p['stock']} {p['unidad']} (mín {p['stock_minimo']}){flag}")
    lines.append("RECETAS:")
    for r in recetas:
        ings = ", ".join(f"{i['nombre']} x{i['cantidad']}" for i in r.get("ingredientes", []))
        estado = "activa" if r.get("activa") else "inactiva"
        lines.append(f"  - {r['nombre']} ({estado}, {r.get('raciones',1)} raciones): {ings or 'sin ingredientes'}")
    lines.append(f"PERSONAL ACTIVO: {len(empleados)}")
    lines.append(f"COMPRAS PENDIENTES DE RECIBIR: {compras_pend}")
    return "\n".join(lines)


# ------------------------------------------------------------------ Auth
@api.post("/auth/login")
async def login(payload: LoginIn):
    usuario = payload.name()
    if not usuario:
        raise HTTPException(status_code=422, detail="Usuario requerido")
    user = await db.users.find_one({"usuario": usuario})
    if not user or not auth_mod.verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Usuario o contraseña incorrectos")
    token = auth_mod.create_token(user["id"], user["usuario"])
    return {"token": token, "token_type": "bearer", "user": {"id": user["id"], "usuario": user["usuario"], "nombre": user.get("nombre", "")}}


@api.get("/auth/me")
async def me(user=Depends(auth_mod.get_current_user)):
    return user


# ------------------------------------------------------------------ Dashboard / Informes
@api.get("/dashboard")
async def dashboard(user=Depends(auth_mod.get_current_user)):
    prods = await db.productos.find({}, {"_id": 0}).to_list(500)
    recetas = await db.recetas.count_documents({})
    empleados = await db.personal.count_documents({"activo": True})
    bajo_minimo = [p for p in prods if p["stock"] < p["stock_minimo"]]
    valor = sum(p["stock"] * p["precio_compra"] for p in prods)
    compras_pend = await db.compras.count_documents({"recibida": False})
    return {
        "productos": len(prods),
        "recetas": recetas,
        "empleados_activos": empleados,
        "valor_inventario": round(valor, 2),
        "productos_bajo_minimo": len(bajo_minimo),
        "compras_pendientes": compras_pend,
        "alertas": [f"{p['nombre']} bajo mínimo ({p['stock']}/{p['stock_minimo']} {p['unidad']})" for p in bajo_minimo],
    }


@api.get("/informes")
async def informes(user=Depends(auth_mod.get_current_user)):
    prods = await db.productos.find({}, {"_id": 0}).to_list(500)
    valor = sum(p["stock"] * p["precio_compra"] for p in prods)
    bajo = [{"nombre": p["nombre"], "stock": p["stock"], "minimo": p["stock_minimo"]} for p in prods if p["stock"] < p["stock_minimo"]]
    return {
        "valor_inventario": round(valor, 2),
        "num_productos": len(prods),
        "num_recetas": await db.recetas.count_documents({}),
        "num_empleados": await db.personal.count_documents({"activo": True}),
        "productos_bajo_minimo": bajo,
        "compras_pendientes": await db.compras.count_documents({"recibida": False}),
    }


# ------------------------------------------------------------------ Productos
@api.get("/productos")
async def listar_productos(user=Depends(auth_mod.get_current_user)):
    return await db.productos.find({}, {"_id": 0}).to_list(500)


@api.post("/productos")
async def crear_producto(p: ProductoIn, user=Depends(auth_mod.get_current_user)):
    doc = {"id": new_id(), **p.model_dump(), "created_at": now_iso()}
    await db.productos.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.put("/productos/{producto_id}")
async def actualizar_producto(producto_id: str, p: ProductoIn, user=Depends(auth_mod.get_current_user)):
    res = await db.productos.update_one({"id": producto_id}, {"$set": p.model_dump()})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    return await db.productos.find_one({"id": producto_id}, {"_id": 0})


@api.delete("/productos/{producto_id}")
async def borrar_producto(producto_id: str, user=Depends(auth_mod.get_current_user)):
    await db.productos.delete_one({"id": producto_id})
    return {"ok": True}


# ------------------------------------------------------------------ Recetas
@api.get("/recetas")
async def listar_recetas(user=Depends(auth_mod.get_current_user)):
    return await db.recetas.find({}, {"_id": 0}).to_list(500)


@api.post("/recetas")
async def crear_receta(r: RecetaIn, user=Depends(auth_mod.get_current_user)):
    doc = {"id": new_id(), **r.model_dump(), "ingredientes": [], "created_at": now_iso()}
    await db.recetas.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.get("/recetas/{receta_id}")
async def ver_receta(receta_id: str, user=Depends(auth_mod.get_current_user)):
    r = await db.recetas.find_one({"id": receta_id}, {"_id": 0})
    if not r:
        raise HTTPException(status_code=404, detail="Receta no encontrada")
    return r


@api.delete("/recetas/{receta_id}")
async def borrar_receta(receta_id: str, user=Depends(auth_mod.get_current_user)):
    await db.recetas.delete_one({"id": receta_id})
    return {"ok": True}


@api.post("/recetas/{receta_id}/ingredientes")
async def agregar_ingrediente(receta_id: str, ing: IngredienteIn, user=Depends(auth_mod.get_current_user)):
    prod = await db.productos.find_one({"id": ing.producto_id}, {"_id": 0})
    if not prod:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    item = {"ing_id": new_id(), "producto_id": ing.producto_id, "nombre": prod["nombre"], "cantidad": ing.cantidad, "unidad": prod["unidad"]}
    await db.recetas.update_one({"id": receta_id}, {"$push": {"ingredientes": item}})
    return await db.recetas.find_one({"id": receta_id}, {"_id": 0})


@api.delete("/ingredientes/{ing_id}")
async def borrar_ingrediente(ing_id: str, user=Depends(auth_mod.get_current_user)):
    await db.recetas.update_one({"ingredientes.ing_id": ing_id}, {"$pull": {"ingredientes": {"ing_id": ing_id}}})
    return {"ok": True}


# ------------------------------------------------------------------ Personal
@api.get("/personal")
async def listar_personal(user=Depends(auth_mod.get_current_user)):
    return await db.personal.find({}, {"_id": 0}).to_list(500)


@api.post("/personal")
async def crear_personal(e: EmpleadoIn, user=Depends(auth_mod.get_current_user)):
    doc = {"id": new_id(), **e.model_dump(), "created_at": now_iso()}
    await db.personal.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.put("/personal/{empleado_id}")
async def actualizar_personal(empleado_id: str, e: EmpleadoIn, user=Depends(auth_mod.get_current_user)):
    res = await db.personal.update_one({"id": empleado_id}, {"$set": e.model_dump()})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Empleado no encontrado")
    return await db.personal.find_one({"id": empleado_id}, {"_id": 0})


@api.delete("/personal/{empleado_id}")
async def borrar_personal(empleado_id: str, user=Depends(auth_mod.get_current_user)):
    await db.personal.delete_one({"id": empleado_id})
    return {"ok": True}


# ------------------------------------------------------------------ Compras
@api.get("/compras")
async def listar_compras(user=Depends(auth_mod.get_current_user)):
    return await db.compras.find({}, {"_id": 0}).to_list(500)


@api.post("/compras")
async def crear_compra(c: CompraIn, user=Depends(auth_mod.get_current_user)):
    lineas = []
    for l in c.lineas:
        prod = await db.productos.find_one({"id": l.producto_id}, {"_id": 0})
        lineas.append({"producto_id": l.producto_id, "nombre": prod["nombre"] if prod else "?", "cantidad": l.cantidad, "precio": l.precio})
    doc = {"id": new_id(), "proveedor": c.proveedor, "lineas": lineas, "recibida": False, "fecha": now_iso()}
    await db.compras.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.post("/compras/{compra_id}/recibir")
async def recibir_compra(compra_id: str, user=Depends(auth_mod.get_current_user)):
    compra = await db.compras.find_one({"id": compra_id}, {"_id": 0})
    if not compra:
        raise HTTPException(status_code=404, detail="Compra no encontrada")
    if compra.get("recibida"):
        raise HTTPException(status_code=400, detail="La compra ya fue recibida")
    for l in compra["lineas"]:
        await db.productos.update_one({"id": l["producto_id"]}, {"$inc": {"stock": l["cantidad"]}})
    await db.compras.update_one({"id": compra_id}, {"$set": {"recibida": True, "recibida_at": now_iso()}})
    return {"ok": True, "mensaje": "Compra recibida y stock actualizado"}


# ------------------------------------------------------------------ Cocina
@api.get("/cocina")
async def cocina(user=Depends(auth_mod.get_current_user)):
    recetas = await db.recetas.find({"activa": True}, {"_id": 0}).to_list(500)
    prods = {p["id"]: p for p in await db.productos.find({}, {"_id": 0}).to_list(500)}
    out = []
    for r in recetas:
        faltan = []
        for ing in r.get("ingredientes", []):
            p = prods.get(ing["producto_id"])
            if not p or p["stock"] < ing["cantidad"]:
                disp = p["stock"] if p else 0
                faltan.append({"nombre": ing["nombre"], "necesita": ing["cantidad"], "disponible": disp})
        out.append({"id": r["id"], "nombre": r["nombre"], "raciones": r.get("raciones", 1), "puede_producir": len(faltan) == 0, "faltantes": faltan})
    return out


@api.post("/cocina/producir/{receta_id}")
async def producir(receta_id: str, user=Depends(auth_mod.get_current_user)):
    r = await db.recetas.find_one({"id": receta_id}, {"_id": 0})
    if not r:
        raise HTTPException(status_code=404, detail="Receta no encontrada")
    for ing in r.get("ingredientes", []):
        p = await db.productos.find_one({"id": ing["producto_id"]}, {"_id": 0})
        if not p or p["stock"] < ing["cantidad"]:
            raise HTTPException(status_code=400, detail=f"Stock insuficiente de {ing['nombre']}")
    for ing in r.get("ingredientes", []):
        await db.productos.update_one({"id": ing["producto_id"]}, {"$inc": {"stock": -ing["cantidad"]}})
    return {"ok": True, "mensaje": f"Producida receta '{r['nombre']}'. Stock descontado."}


# ------------------------------------------------------------------ PARRAKE IA
@api.post("/parrake/chat")
async def parrake_chat(body: ChatIn, user=Depends(auth_mod.get_current_user)):
    ctx = await business_context()
    session_id = body.session_id or new_id()
    reply = await parrake_ai.chat_reply(session_id, body.message, ctx)
    await db.parrake_history.insert_one({"id": new_id(), "session_id": session_id, "role": "user", "text": body.message, "at": now_iso()})
    await db.parrake_history.insert_one({"id": new_id(), "session_id": session_id, "role": "parrake", "text": reply, "at": now_iso()})
    return {"reply": reply, "session_id": session_id}


@api.post("/parrake/chat/stream")
async def parrake_chat_stream(body: ChatIn, user=Depends(auth_mod.get_current_user)):
    ctx = await business_context()
    session_id = body.session_id or new_id()
    await db.parrake_history.insert_one({"id": new_id(), "session_id": session_id, "role": "user", "text": body.message, "at": now_iso()})

    async def gen():
        import json as _json
        yield f"data: {_json.dumps({'session_id': session_id})}\n\n"
        collected = []
        try:
            async for piece in parrake_ai.chat_stream(session_id, body.message, ctx):
                collected.append(piece)
                yield f"data: {_json.dumps({'delta': piece})}\n\n"
        except Exception as e:
            logger.exception("stream error")
            yield f"data: {_json.dumps({'delta': ' [error de conexión con la IA]'})}\n\n"
        full = "".join(collected)
        await db.parrake_history.insert_one({"id": new_id(), "session_id": session_id, "role": "parrake", "text": full, "at": now_iso()})
        yield f"data: {_json.dumps({'done': True})}\n\n"

    return StreamingResponse(gen(), media_type="text/event-stream", headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@api.post("/parrake/vision")
async def parrake_vision(body: VisionIn, user=Depends(auth_mod.get_current_user)):
    ctx = await business_context()
    img = body.image_base64.split(",", 1)[-1] if body.image_base64.startswith("data:") else body.image_base64
    reply = await parrake_ai.vision_reply(body.session_id or new_id(), body.prompt, img, ctx)
    return {"reply": reply}


@api.post("/parrake/transcribe-body")
async def parrake_transcribe(body: TranscribeIn, user=Depends(auth_mod.get_current_user)):
    raw = body.audio_base64.split(",", 1)[-1] if body.audio_base64.startswith("data:") else body.audio_base64
    audio_bytes = base64.b64decode(raw)
    text = await parrake_ai.transcribe_audio(audio_bytes, body.format)
    return {"text": text}


@api.post("/parrake/tts")
async def parrake_tts(body: TTSIn, user=Depends(auth_mod.get_current_user)):
    audio = await parrake_ai.synthesize(body.text, body.voice)
    return StreamingResponse(iter([audio]), media_type=parrake_ai.tts_media_type())


@api.post("/parrake/os")
async def parrake_os(body: OSCommandIn, user=Depends(auth_mod.get_current_user)):
    # Demo mirror: no ejecuta comandos del sistema; en tu servidor real lo gestiona el agente.
    return {"ok": True, "output": f"Comando recibido: '{body.command}'. (En este entorno de demostración no se ejecutan comandos del sistema.)"}


@api.get("/parrake/history")
async def parrake_history(session_id: str = "", user=Depends(auth_mod.get_current_user)):
    q = {"session_id": session_id} if session_id else {}
    items = await db.parrake_history.find(q, {"_id": 0}).sort("at", 1).to_list(500)
    return items


# ------------------------------------------------------------------ Settings
@api.get("/settings/agent")
async def get_agent_settings(user=Depends(auth_mod.get_current_user)):
    s = await db.settings.find_one({"id": "agent"}, {"_id": 0})
    return s or {"agent_url": "", "agent_token": ""}


@api.post("/settings/agent")
async def set_agent_settings(s: AgentSettings, user=Depends(auth_mod.get_current_user)):
    await db.settings.update_one({"id": "agent"}, {"$set": {"id": "agent", **s.model_dump()}}, upsert=True)
    return {"ok": True}


# ------------------------------------------------------------------ Waitlist (landing)
@api.post("/waitlist")
async def join_waitlist(payload: WaitlistCreate):
    if await db.waitlist.find_one({"email": payload.email}):
        raise HTTPException(status_code=409, detail="Este correo ya está en la lista de espera")
    entry = {"id": new_id(), "email": payload.email, "name": payload.name.strip(), "business": payload.business.strip(), "created_at": now_iso()}
    await db.waitlist.insert_one(entry)
    entry.pop("_id", None)
    return entry


@api.get("/waitlist/count")
async def waitlist_count():
    return {"count": await db.waitlist.count_documents({})}


@api.get("/")
async def root():
    return {"message": "GPS5.5 OS API online", "version": "0.0.1-alpha"}


app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=False,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


# ------------------------------------------------------------------ Seed
async def seed():
    await db.users.create_index("usuario", unique=True)
    await db.waitlist.create_index("email", unique=True)
    admin_user = os.environ.get("ADMIN_USER", "leo")
    admin_pass = os.environ.get("ADMIN_PASSWORD", "gps55")
    existing = await db.users.find_one({"usuario": admin_user})
    if not existing:
        await db.users.insert_one({"id": new_id(), "usuario": admin_user, "nombre": "Leo Minaya", "password_hash": auth_mod.hash_password(admin_pass), "created_at": now_iso()})
        logger.info("Seed user %s creado", admin_user)
    elif not auth_mod.verify_password(admin_pass, existing["password_hash"]):
        await db.users.update_one({"usuario": admin_user}, {"$set": {"password_hash": auth_mod.hash_password(admin_pass)}})

    if await db.productos.count_documents({}) == 0:
        base = [
            ("Tomate rama", "Verdura", "kg", 1.2, 5, 1.8, 0),
            ("Nata 35%", "Lácteo", "L", 0.4, 2, 2.5, 0),
            ("Arroz arborio", "Seco", "kg", 8, 3, 2.2, 0),
            ("Setas variadas", "Verdura", "kg", 4, 1, 6.0, 0),
            ("Atún rojo", "Pescado", "kg", 3, 1, 22.0, 0),
            ("Calabaza", "Verdura", "kg", 12, 2, 1.1, 0),
            ("Aceite AOVE", "Aceite", "ud", 2, 8, 7.5, 0),
        ]
        prod_ids = {}
        for nombre, cat, uni, stock, minimo, pc, pv in base:
            pid = new_id()
            prod_ids[nombre] = (pid, uni)
            await db.productos.insert_one({"id": pid, "nombre": nombre, "categoria": cat, "unidad": uni, "stock": stock, "stock_minimo": minimo, "precio_compra": pc, "precio_venta": pv, "created_at": now_iso()})
        # recetas de ejemplo
        risotto_id = new_id()
        await db.recetas.insert_one({"id": risotto_id, "nombre": "Risotto de setas", "raciones": 12, "activa": True, "created_at": now_iso(),
            "ingredientes": [
                {"ing_id": new_id(), "producto_id": prod_ids["Arroz arborio"][0], "nombre": "Arroz arborio", "cantidad": 1.5, "unidad": "kg"},
                {"ing_id": new_id(), "producto_id": prod_ids["Setas variadas"][0], "nombre": "Setas variadas", "cantidad": 1.0, "unidad": "kg"},
            ]})
        crema_id = new_id()
        await db.recetas.insert_one({"id": crema_id, "nombre": "Crema de calabaza", "raciones": 18, "activa": True, "created_at": now_iso(),
            "ingredientes": [
                {"ing_id": new_id(), "producto_id": prod_ids["Calabaza"][0], "nombre": "Calabaza", "cantidad": 4.0, "unidad": "kg"},
                {"ing_id": new_id(), "producto_id": prod_ids["Nata 35%"][0], "nombre": "Nata 35%", "cantidad": 1.0, "unidad": "L"},
            ]})
        await db.personal.insert_one({"id": new_id(), "nombre": "Ana García", "puesto": "Jefa de cocina", "telefono": "600123456", "salario": 2200, "activo": True, "created_at": now_iso()})
        await db.personal.insert_one({"id": new_id(), "nombre": "Marc Ruiz", "puesto": "Camarero", "telefono": "600654321", "salario": 1500, "activo": True, "created_at": now_iso()})
        logger.info("Datos de ejemplo creados")


@app.on_event("startup")
async def on_startup():
    await seed()
    logger.info("GPS5.5 OS API listo")


@app.on_event("shutdown")
async def on_shutdown():
    client.close()
