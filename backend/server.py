from fastapi import FastAPI, APIRouter, HTTPException, Depends, Header
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import asyncio
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta, date
import bcrypt
import jwt as pyjwt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ.get('JWT_SECRET', 'dev-secret')
JWT_ALG = 'HS256'
ADMIN_USERNAME = os.environ.get('ADMIN_USERNAME', 'AdminDanieleRecens')
ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD', 'Solorecens.10!')
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

app = FastAPI(title="RecensPeople API")
api_router = APIRouter(prefix="/api")
security = HTTPBearer(auto_error=False)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger("recenspeople")

# Predefined Italian skills
DEFAULT_SKILLS = [
    "Carisma", "Affidabilità", "Puntualità", "Onestà", "Empatia",
    "Generosità", "Ascolto", "Umorismo", "Creatività", "Intelligenza",
    "Pazienza", "Coraggio", "Lealtà", "Sincerità", "Rispetto",
    "Umiltà", "Determinazione", "Ottimismo", "Cortesia", "Disponibilità",
    "Comunicazione", "Leadership", "Collaborazione", "Adattabilità", "Curiosità",
    "Eleganza", "Educazione", "Discrezione", "Maturità", "Gentilezza",
    "Saggezza", "Autocontrollo", "Resilienza", "Allegria", "Ordine",
    "Riservatezza", "Diplomazia", "Solidarietà", "Cultura generale", "Apertura mentale",
    "Tolleranza", "Coerenza", "Equilibrio", "Sensibilità", "Stabilità",
    "Spontaneità", "Tatto", "Riconoscenza", "Impegno", "Precisione",
    "Spirito di squadra", "Onestà intellettuale", "Iniziativa", "Etica", "Professionalità",
    "Affettività", "Sportività", "Trasparenza", "Autenticità", "Calma"
]


# ============== Models ==============
class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    username: str
    birth_date: str  # YYYY-MM-DD
    document_image: str  # base64 string (mock KYC)
    selfie_image: str  # base64 string (mock KYC)
    accepted_rules: bool
    accepted_privacy: bool

class LoginRequest(BaseModel):
    email: str
    password: str

class UserPublic(BaseModel):
    id: str
    username: str
    full_name: str
    bio: Optional[str] = ""
    photo_url: Optional[str] = ""
    verified: bool = False
    kyc_status: str = "pending"  # pending, approved, rejected
    public_skills: List[str] = []
    average_rating: float = 0.0
    reviews_count: int = 0
    created_at: str
    banned: bool = False
    role: str = "user"

class UpdateProfileRequest(BaseModel):
    bio: Optional[str] = None
    photo_url: Optional[str] = None
    public_skills: Optional[List[str]] = None

class ReviewCreate(BaseModel):
    target_user_id: str
    skill_ratings: Dict[str, int]  # {"Carisma": 5, "Onestà": 4}
    comment: str
    photo_url: Optional[str] = ""

class ReviewPublic(BaseModel):
    id: str
    author_id: str
    author_username: str
    author_photo: Optional[str] = ""
    target_user_id: str
    skill_ratings: Dict[str, int]
    comment: str
    photo_url: Optional[str] = ""
    moderation_status: str  # approved, pending, rejected
    moderation_reason: Optional[str] = ""
    created_at: str

class AdminChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None


# ============== Helpers ==============
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))
    except Exception:
        return False

def create_token(user_id: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(days=30)
    }
    return pyjwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)

def decode_token(token: str) -> Optional[dict]:
    try:
        return pyjwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except Exception:
        return None

async def get_current_user(credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=401, detail="Non autenticato")
    payload = decode_token(credentials.credentials)
    if not payload:
        raise HTTPException(status_code=401, detail="Token non valido")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Utente non trovato")
    if user.get("banned"):
        raise HTTPException(status_code=403, detail="Account sospeso")
    return user

async def get_admin_user(user=Depends(get_current_user)):
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Accesso admin richiesto")
    return user

def calc_age(birth_date_str: str) -> int:
    try:
        bd = datetime.strptime(birth_date_str, "%Y-%m-%d").date()
        today = date.today()
        return today.year - bd.year - ((today.month, today.day) < (bd.month, bd.day))
    except Exception:
        return 0

def user_to_public(user: dict) -> dict:
    return {
        "id": user["id"],
        "username": user["username"],
        "full_name": user["full_name"],
        "bio": user.get("bio", ""),
        "photo_url": user.get("photo_url", ""),
        "verified": user.get("kyc_status") == "approved",
        "kyc_status": user.get("kyc_status", "pending"),
        "public_skills": user.get("public_skills", []),
        "average_rating": user.get("average_rating", 0.0),
        "reviews_count": user.get("reviews_count", 0),
        "created_at": user.get("created_at", ""),
        "banned": user.get("banned", False),
        "role": user.get("role", "user"),
    }


# ============== AI Moderation ==============
async def moderate_text(text: str) -> dict:
    """Return {status: approved|pending|rejected, reason: str}"""
    if not EMERGENT_LLM_KEY:
        return {"status": "approved", "reason": ""}
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"mod-{uuid.uuid4()}",
            system_message=(
                "Sei un moderatore AI severo per RecensPeople, un social di recensioni di persone. "
                "Analizza il testo. Rispondi SOLO con JSON valido in questo formato esatto: "
                '{"status":"approved"|"pending"|"rejected","reason":"breve motivo in italiano"}. '
                "Regole: rifiuta diffamazione, bullismo, insulti, minacce, contenuti sessuali espliciti, hate speech. "
                "Metti in 'pending' se ambiguo o critica non costruttiva. "
                "Approva recensioni costruttive (positive o negative ma rispettose)."
            )
        ).with_model("openai", "gpt-5.2")
        response = await chat.send_message(UserMessage(text=f"Testo da analizzare:\n{text}"))
        import json, re
        match = re.search(r'\{.*\}', response, re.DOTALL)
        if match:
            data = json.loads(match.group(0))
            if data.get("status") in ("approved", "pending", "rejected"):
                return {"status": data["status"], "reason": data.get("reason", "")}
        return {"status": "pending", "reason": "Analisi AI inconcludente"}
    except Exception as e:
        logger.error(f"Moderation error: {e}")
        return {"status": "pending", "reason": "Errore moderazione, in revisione umana"}


async def admin_ai_chat(message: str, session_id: str) -> str:
    if not EMERGENT_LLM_KEY:
        return "AI non configurata. Imposta EMERGENT_LLM_KEY."
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        # Build context with current stats
        users_count = await db.users.count_documents({"role": "user"})
        pending_kyc = await db.users.count_documents({"kyc_status": "pending"})
        pending_mod = await db.reviews.count_documents({"moderation_status": "pending"})
        launch = await db.settings.find_one({"key": "launched"}, {"_id": 0}) or {"value": False}

        context = (
            f"Stato sistema RecensPeople:\n"
            f"- Utenti totali: {users_count}\n"
            f"- KYC in attesa: {pending_kyc}\n"
            f"- Recensioni in moderazione: {pending_mod}\n"
            f"- App lanciata (illimitato): {launch.get('value')}\n"
            f"- Limite pre-lancio: 100.000 utenti\n"
        )
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=session_id or f"admin-{uuid.uuid4()}",
            system_message=(
                "Sei l'assistente AI dell'admin di RecensPeople. "
                "Rispondi in italiano, breve e operativo. "
                "Puoi spiegare statistiche, suggerire azioni di moderazione, riassumere lo stato. "
                "Per azioni reali (banna, approva, lancia app) suggerisci all'admin di usare i bottoni del pannello. "
                f"{context}"
            )
        ).with_model("openai", "gpt-5.2")
        response = await chat.send_message(UserMessage(text=message))
        return response
    except Exception as e:
        logger.error(f"Admin AI error: {e}")
        return f"Errore AI: {str(e)[:200]}"


# ============== Auth Routes ==============
@api_router.post("/auth/register")
async def register(req: RegisterRequest):
    if not req.accepted_rules or not req.accepted_privacy:
        raise HTTPException(status_code=400, detail="Devi accettare regole e privacy")
    if calc_age(req.birth_date) < 18:
        raise HTTPException(status_code=400, detail="Devi essere maggiorenne")

    existing = await db.users.find_one({"$or": [{"email": req.email}, {"username": req.username}]}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email o username già usati")

    # Check launch limit
    launched = await db.settings.find_one({"key": "launched"}, {"_id": 0})
    if not (launched and launched.get("value")):
        count = await db.users.count_documents({"role": "user"})
        if count >= 100000:
            raise HTTPException(status_code=403, detail="Limite pre-lancio raggiunto (100.000 utenti)")

    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    user_doc = {
        "id": user_id,
        "email": req.email,
        "username": req.username,
        "full_name": req.full_name,
        "birth_date": req.birth_date,
        "password_hash": hash_password(req.password),
        "bio": "",
        "photo_url": "",
        "document_image": req.document_image,
        "selfie_image": req.selfie_image,
        "kyc_status": "pending",
        "public_skills": DEFAULT_SKILLS[:20],
        "average_rating": 0.0,
        "reviews_count": 0,
        "role": "user",
        "banned": False,
        "created_at": now,
        "accepted_rules": True,
        "accepted_privacy": True,
    }
    await db.users.insert_one(user_doc)
    token = create_token(user_id, "user")
    user_doc.pop("_id", None)
    return {"token": token, "user": user_to_public(user_doc)}


@api_router.post("/auth/login")
async def login(req: LoginRequest):
    # Allow login via email OR username (so admin can use AdminDanieleRecens)
    user = await db.users.find_one(
        {"$or": [{"email": req.email}, {"username": req.email}]}
    )
    if not user or not verify_password(req.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Credenziali non valide")
    if user.get("banned"):
        raise HTTPException(status_code=403, detail="Account sospeso")
    token = create_token(user["id"], user.get("role", "user"))
    user.pop("_id", None)
    return {"token": token, "user": user_to_public(user)}


@api_router.get("/auth/me")
async def me(user=Depends(get_current_user)):
    return user_to_public(user)


# ============== User Routes ==============
@api_router.get("/skills")
async def get_skills():
    return {"skills": DEFAULT_SKILLS}


@api_router.get("/users")
async def list_users(q: Optional[str] = None, limit: int = 30):
    query = {"role": "user", "banned": False}
    if q:
        query["$or"] = [
            {"username": {"$regex": q, "$options": "i"}},
            {"full_name": {"$regex": q, "$options": "i"}},
        ]
    users = await db.users.find(query, {"_id": 0, "password_hash": 0, "document_image": 0, "selfie_image": 0}).limit(limit).to_list(limit)
    return [user_to_public(u) for u in users]


@api_router.get("/users/{user_id}")
async def get_user(user_id: str):
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0, "document_image": 0, "selfie_image": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Utente non trovato")
    return user_to_public(user)


@api_router.put("/users/me")
async def update_me(req: UpdateProfileRequest, user=Depends(get_current_user)):
    update = {}
    if req.bio is not None:
        update["bio"] = req.bio[:500]
    if req.photo_url is not None:
        update["photo_url"] = req.photo_url
    if req.public_skills is not None:
        update["public_skills"] = [s for s in req.public_skills if s in DEFAULT_SKILLS]
    if update:
        await db.users.update_one({"id": user["id"]}, {"$set": update})
    updated = await db.users.find_one({"id": user["id"]}, {"_id": 0, "password_hash": 0, "document_image": 0, "selfie_image": 0})
    return user_to_public(updated)


# ============== Review Routes ==============
async def recompute_user_rating(user_id: str):
    pipeline = [
        {"$match": {"target_user_id": user_id, "moderation_status": "approved"}},
        {"$project": {"avg": {"$avg": {"$map": {"input": {"$objectToArray": "$skill_ratings"}, "as": "s", "in": "$$s.v"}}}}},
        {"$group": {"_id": None, "global_avg": {"$avg": "$avg"}, "count": {"$sum": 1}}}
    ]
    result = await db.reviews.aggregate(pipeline).to_list(1)
    if result:
        await db.users.update_one(
            {"id": user_id},
            {"$set": {"average_rating": round(result[0]["global_avg"] or 0.0, 2), "reviews_count": result[0]["count"]}}
        )
    else:
        await db.users.update_one({"id": user_id}, {"$set": {"average_rating": 0.0, "reviews_count": 0}})


@api_router.post("/reviews")
async def create_review(req: ReviewCreate, user=Depends(get_current_user)):
    if req.target_user_id == user["id"]:
        raise HTTPException(status_code=400, detail="Non puoi recensire te stesso")
    target = await db.users.find_one({"id": req.target_user_id}, {"_id": 0})
    if not target:
        raise HTTPException(status_code=404, detail="Utente target non trovato")
    # Validate skills
    valid_ratings = {}
    for skill, rating in req.skill_ratings.items():
        if skill in DEFAULT_SKILLS and 1 <= int(rating) <= 5:
            valid_ratings[skill] = int(rating)
    if not valid_ratings:
        raise HTTPException(status_code=400, detail="Almeno una skill da valutare")

    # AI moderation
    mod = await moderate_text(req.comment) if req.comment else {"status": "approved", "reason": ""}

    review_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    review_doc = {
        "id": review_id,
        "author_id": user["id"],
        "author_username": user["username"],
        "author_photo": user.get("photo_url", ""),
        "target_user_id": req.target_user_id,
        "skill_ratings": valid_ratings,
        "comment": req.comment,
        "photo_url": req.photo_url or "",
        "moderation_status": mod["status"],
        "moderation_reason": mod["reason"],
        "created_at": now,
    }
    await db.reviews.insert_one(review_doc)
    if mod["status"] == "approved":
        await recompute_user_rating(req.target_user_id)
    review_doc.pop("_id", None)
    return review_doc


@api_router.get("/reviews/user/{user_id}")
async def get_user_reviews(user_id: str, include_pending: bool = False):
    query = {"target_user_id": user_id}
    if not include_pending:
        query["moderation_status"] = "approved"
    reviews = await db.reviews.find(query, {"_id": 0}).sort("created_at", -1).to_list(200)
    return reviews


@api_router.get("/feed")
async def feed(limit: int = 30):
    reviews = await db.reviews.find(
        {"moderation_status": "approved"}, {"_id": 0}
    ).sort("created_at", -1).limit(limit).to_list(limit)
    # Enrich with target user
    for r in reviews:
        target = await db.users.find_one({"id": r["target_user_id"]}, {"_id": 0, "username": 1, "full_name": 1, "photo_url": 1})
        if target:
            r["target_username"] = target.get("username")
            r["target_full_name"] = target.get("full_name")
            r["target_photo"] = target.get("photo_url", "")
    return reviews


# ============== Admin Routes ==============
@api_router.get("/admin/stats")
async def admin_stats(admin=Depends(get_admin_user)):
    total_users = await db.users.count_documents({"role": "user"})
    verified = await db.users.count_documents({"kyc_status": "approved"})
    pending_kyc = await db.users.count_documents({"kyc_status": "pending"})
    rejected_kyc = await db.users.count_documents({"kyc_status": "rejected"})
    total_reviews = await db.reviews.count_documents({})
    approved_reviews = await db.reviews.count_documents({"moderation_status": "approved"})
    pending_reviews = await db.reviews.count_documents({"moderation_status": "pending"})
    rejected_reviews = await db.reviews.count_documents({"moderation_status": "rejected"})
    banned = await db.users.count_documents({"banned": True})
    launched = await db.settings.find_one({"key": "launched"}, {"_id": 0}) or {"value": False}
    return {
        "total_users": total_users,
        "verified_users": verified,
        "pending_kyc": pending_kyc,
        "rejected_kyc": rejected_kyc,
        "total_reviews": total_reviews,
        "approved_reviews": approved_reviews,
        "pending_reviews": pending_reviews,
        "rejected_reviews": rejected_reviews,
        "banned_users": banned,
        "launched": launched.get("value", False),
        "user_limit": 100000,
    }


@api_router.get("/admin/kyc-queue")
async def kyc_queue(admin=Depends(get_admin_user)):
    users = await db.users.find({"kyc_status": "pending", "role": "user"}, {"_id": 0, "password_hash": 0}).limit(100).to_list(100)
    return users


@api_router.post("/admin/kyc/{user_id}/approve")
async def kyc_approve(user_id: str, admin=Depends(get_admin_user)):
    await db.users.update_one({"id": user_id}, {"$set": {"kyc_status": "approved"}})
    return {"ok": True}


@api_router.post("/admin/kyc/{user_id}/reject")
async def kyc_reject(user_id: str, admin=Depends(get_admin_user)):
    await db.users.update_one({"id": user_id}, {"$set": {"kyc_status": "rejected"}})
    return {"ok": True}


@api_router.get("/admin/moderation-queue")
async def mod_queue(admin=Depends(get_admin_user)):
    reviews = await db.reviews.find({"moderation_status": {"$in": ["pending", "rejected"]}}, {"_id": 0}).sort("created_at", -1).limit(100).to_list(100)
    return reviews


@api_router.post("/admin/moderation/{review_id}/approve")
async def mod_approve(review_id: str, admin=Depends(get_admin_user)):
    r = await db.reviews.find_one({"id": review_id}, {"_id": 0})
    if not r:
        raise HTTPException(status_code=404, detail="Recensione non trovata")
    await db.reviews.update_one({"id": review_id}, {"$set": {"moderation_status": "approved"}})
    await recompute_user_rating(r["target_user_id"])
    return {"ok": True}


@api_router.post("/admin/moderation/{review_id}/reject")
async def mod_reject(review_id: str, admin=Depends(get_admin_user)):
    r = await db.reviews.find_one({"id": review_id}, {"_id": 0})
    if not r:
        raise HTTPException(status_code=404, detail="Recensione non trovata")
    await db.reviews.update_one({"id": review_id}, {"$set": {"moderation_status": "rejected"}})
    await recompute_user_rating(r["target_user_id"])
    return {"ok": True}


@api_router.get("/admin/users")
async def admin_users(q: Optional[str] = None, admin=Depends(get_admin_user)):
    query = {"role": "user"}
    if q:
        query["$or"] = [
            {"username": {"$regex": q, "$options": "i"}},
            {"email": {"$regex": q, "$options": "i"}},
            {"full_name": {"$regex": q, "$options": "i"}},
        ]
    users = await db.users.find(query, {"_id": 0, "password_hash": 0, "document_image": 0, "selfie_image": 0}).limit(200).to_list(200)
    return users


@api_router.post("/admin/users/{user_id}/ban")
async def admin_ban(user_id: str, admin=Depends(get_admin_user)):
    await db.users.update_one({"id": user_id}, {"$set": {"banned": True}})
    return {"ok": True}


@api_router.post("/admin/users/{user_id}/unban")
async def admin_unban(user_id: str, admin=Depends(get_admin_user)):
    await db.users.update_one({"id": user_id}, {"$set": {"banned": False}})
    return {"ok": True}


@api_router.post("/admin/launch")
async def admin_launch(admin=Depends(get_admin_user)):
    await db.settings.update_one({"key": "launched"}, {"$set": {"key": "launched", "value": True, "launched_at": datetime.now(timezone.utc).isoformat()}}, upsert=True)
    return {"ok": True, "launched": True}


@api_router.post("/admin/unlaunch")
async def admin_unlaunch(admin=Depends(get_admin_user)):
    await db.settings.update_one({"key": "launched"}, {"$set": {"key": "launched", "value": False}}, upsert=True)
    return {"ok": True, "launched": False}


@api_router.get("/admin/launch-status")
async def launch_status():
    launched = await db.settings.find_one({"key": "launched"}, {"_id": 0}) or {"value": False}
    user_count = await db.users.count_documents({"role": "user"})
    return {"launched": launched.get("value", False), "user_count": user_count, "limit": 100000}


@api_router.post("/admin/ai-chat")
async def admin_ai(req: AdminChatRequest, admin=Depends(get_admin_user)):
    session_id = req.session_id or f"admin-{admin['id']}"
    response = await admin_ai_chat(req.message, session_id)
    return {"response": response, "session_id": session_id}


# ============== Startup ==============
@app.on_event("startup")
async def startup():
    # Seed admin
    existing = await db.users.find_one({"username": ADMIN_USERNAME}, {"_id": 0})
    if not existing:
        admin_doc = {
            "id": str(uuid.uuid4()),
            "email": "admin@recenspeople.local",
            "username": ADMIN_USERNAME,
            "full_name": "Admin Daniele",
            "birth_date": "1990-01-01",
            "password_hash": hash_password(ADMIN_PASSWORD),
            "bio": "Amministratore RecensPeople",
            "photo_url": "",
            "document_image": "",
            "selfie_image": "",
            "kyc_status": "approved",
            "public_skills": [],
            "average_rating": 0.0,
            "reviews_count": 0,
            "role": "admin",
            "banned": False,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "accepted_rules": True,
            "accepted_privacy": True,
        }
        await db.users.insert_one(admin_doc)
        logger.info(f"Admin seeded: {ADMIN_USERNAME}")
    else:
        # Ensure password matches env (idempotent reset)
        await db.users.update_one(
            {"username": ADMIN_USERNAME},
            {"$set": {"password_hash": hash_password(ADMIN_PASSWORD), "role": "admin", "banned": False}}
        )
    # Init launch setting
    s = await db.settings.find_one({"key": "launched"}, {"_id": 0})
    if not s:
        await db.settings.insert_one({"key": "launched", "value": False})


@app.on_event("shutdown")
async def shutdown():
    client.close()


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)
