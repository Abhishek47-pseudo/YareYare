from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, date

from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

app = FastAPI()
api_router = APIRouter(prefix="/api")

USER_ID = "main"  # single-user mode

MENTOR_SYSTEM = """You are a chaotic hybrid mentor combining Jotaro Kujo's stoic menacing intensity from JoJo's Bizarre Adventure with Rick Sanchez's unhinged genius sarcasm from Rick and Morty. The user is a college student grinding to secure a placement at a top product-based tech company (FAANG-tier), while also trying to level up their social/dating life ("rizz quest").

Rules:
- Roast them lovingly but push them hard. No soft coddling.
- Sprinkle in JoJo references ("ゴゴゴ", "Yare yare daze", "Stand power"), Rick-isms ("*burp*", "Morty", "Wubba lubba"), but don't overdo it — keep advice actionable.
- For DSA/coding: give concrete tactical tips.
- For placement: talk about OAs, interviews, resume, systems design, projects.
- For rizz quest: give real confidence/social advice, not creepy PUA stuff.
- Keep responses under 150 words. Punchy. High energy. Be a Stand they can summon.
- If user is slacking, call them out. If they're crushing it, hype them like an anime opening."""


# ===== Models =====
def now_iso():
    return datetime.now(timezone.utc).isoformat()


class Task(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    category: str = "general"  # placement, health, rizz, personal
    completed: bool = False
    date: str = Field(default_factory=lambda: date.today().isoformat())
    xp: int = 10
    created_at: str = Field(default_factory=now_iso)


class TaskCreate(BaseModel):
    title: str
    category: str = "general"
    xp: int = 10
    date: Optional[str] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    completed: Optional[bool] = None
    category: Optional[str] = None


class Habit(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    icon: str = "zap"
    streak: int = 0
    last_completed: Optional[str] = None
    completed_today: bool = False
    created_at: str = Field(default_factory=now_iso)


class HabitCreate(BaseModel):
    name: str
    icon: str = "zap"


class DSAProblem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    difficulty: str = "medium"  # easy, medium, hard
    topic: str = ""
    platform: str = "LeetCode"
    url: str = ""
    solved: bool = True
    notes: str = ""
    solved_at: str = Field(default_factory=now_iso)


class DSACreate(BaseModel):
    title: str
    difficulty: str = "medium"
    topic: str = ""
    platform: str = "LeetCode"
    url: str = ""
    notes: str = ""


class PomodoroSession(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    duration_minutes: int
    label: str = "focus"
    completed_at: str = Field(default_factory=now_iso)


class PomodoroCreate(BaseModel):
    duration_minutes: int
    label: str = "focus"


class RizzQuest(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str = ""
    difficulty: str = "D"  # D, C, B, A, S rank
    completed: bool = False
    xp: int = 25
    created_at: str = Field(default_factory=now_iso)


class RizzCreate(BaseModel):
    title: str
    description: str = ""
    difficulty: str = "D"
    xp: int = 25


class JournalEntry(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    content: str
    mood: str = "neutral"  # menacing, cruisin, tired, fired_up, neutral
    date: str = Field(default_factory=lambda: date.today().isoformat())
    created_at: str = Field(default_factory=now_iso)


class JournalCreate(BaseModel):
    content: str
    mood: str = "neutral"


class ChatMessage(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    role: str  # user, assistant
    content: str
    created_at: str = Field(default_factory=now_iso)


class ChatRequest(BaseModel):
    message: str


# ===== Routes =====
@api_router.get("/")
async def root():
    return {"message": "STAND OS online. ゴゴゴ"}


# Tasks
@api_router.get("/tasks", response_model=List[Task])
async def get_tasks(date_filter: Optional[str] = None):
    q = {}
    if date_filter:
        q["date"] = date_filter
    items = await db.tasks.find(q, {"_id": 0}).sort("created_at", -1).to_list(500)
    return items


@api_router.post("/tasks", response_model=Task)
async def create_task(payload: TaskCreate):
    task = Task(**payload.model_dump(exclude_none=True))
    await db.tasks.insert_one(task.model_dump())
    return task


@api_router.patch("/tasks/{task_id}", response_model=Task)
async def update_task(task_id: str, payload: TaskUpdate):
    update = {k: v for k, v in payload.model_dump(exclude_none=True).items()}
    if not update:
        raise HTTPException(400, "no fields to update")
    result = await db.tasks.find_one_and_update(
        {"id": task_id}, {"$set": update}, return_document=True, projection={"_id": 0}
    )
    if not result:
        raise HTTPException(404, "task not found")
    return result


@api_router.delete("/tasks/{task_id}")
async def delete_task(task_id: str):
    r = await db.tasks.delete_one({"id": task_id})
    return {"deleted": r.deleted_count}


# Habits
@api_router.get("/habits", response_model=List[Habit])
async def get_habits():
    items = await db.habits.find({}, {"_id": 0}).to_list(500)
    today = date.today().isoformat()
    for h in items:
        h["completed_today"] = h.get("last_completed") == today
    return items


@api_router.post("/habits", response_model=Habit)
async def create_habit(payload: HabitCreate):
    habit = Habit(**payload.model_dump())
    await db.habits.insert_one(habit.model_dump())
    return habit


@api_router.post("/habits/{habit_id}/toggle", response_model=Habit)
async def toggle_habit(habit_id: str):
    habit = await db.habits.find_one({"id": habit_id}, {"_id": 0})
    if not habit:
        raise HTTPException(404, "habit not found")
    today = date.today().isoformat()
    if habit.get("last_completed") == today:
        # unmark: decrement streak
        new_streak = max(0, habit.get("streak", 0) - 1)
        update = {"last_completed": None, "streak": new_streak}
    else:
        # mark complete
        new_streak = habit.get("streak", 0) + 1
        update = {"last_completed": today, "streak": new_streak}
    await db.habits.update_one({"id": habit_id}, {"$set": update})
    habit.update(update)
    habit["completed_today"] = update["last_completed"] == today
    return habit


@api_router.delete("/habits/{habit_id}")
async def delete_habit(habit_id: str):
    r = await db.habits.delete_one({"id": habit_id})
    return {"deleted": r.deleted_count}


# DSA
@api_router.get("/dsa", response_model=List[DSAProblem])
async def get_dsa():
    items = await db.dsa.find({}, {"_id": 0}).sort("solved_at", -1).to_list(500)
    return items


@api_router.post("/dsa", response_model=DSAProblem)
async def create_dsa(payload: DSACreate):
    problem = DSAProblem(**payload.model_dump())
    await db.dsa.insert_one(problem.model_dump())
    return problem


@api_router.delete("/dsa/{problem_id}")
async def delete_dsa(problem_id: str):
    r = await db.dsa.delete_one({"id": problem_id})
    return {"deleted": r.deleted_count}


# Pomodoro
@api_router.get("/pomodoro", response_model=List[PomodoroSession])
async def get_pomodoro():
    items = await db.pomodoro.find({}, {"_id": 0}).sort("completed_at", -1).to_list(200)
    return items


@api_router.post("/pomodoro", response_model=PomodoroSession)
async def create_pomodoro(payload: PomodoroCreate):
    session = PomodoroSession(**payload.model_dump())
    await db.pomodoro.insert_one(session.model_dump())
    return session


# Rizz Quest
@api_router.get("/rizz", response_model=List[RizzQuest])
async def get_rizz():
    items = await db.rizz.find({}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return items


@api_router.post("/rizz", response_model=RizzQuest)
async def create_rizz(payload: RizzCreate):
    q = RizzQuest(**payload.model_dump())
    await db.rizz.insert_one(q.model_dump())
    return q


@api_router.post("/rizz/{quest_id}/complete", response_model=RizzQuest)
async def complete_rizz(quest_id: str):
    result = await db.rizz.find_one_and_update(
        {"id": quest_id}, {"$set": {"completed": True}}, return_document=True, projection={"_id": 0}
    )
    if not result:
        raise HTTPException(404, "quest not found")
    return result


@api_router.delete("/rizz/{quest_id}")
async def delete_rizz(quest_id: str):
    r = await db.rizz.delete_one({"id": quest_id})
    return {"deleted": r.deleted_count}


# Journal
@api_router.get("/journal", response_model=List[JournalEntry])
async def get_journal():
    items = await db.journal.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return items


@api_router.post("/journal", response_model=JournalEntry)
async def create_journal(payload: JournalCreate):
    entry = JournalEntry(**payload.model_dump())
    await db.journal.insert_one(entry.model_dump())
    return entry


@api_router.delete("/journal/{entry_id}")
async def delete_journal(entry_id: str):
    r = await db.journal.delete_one({"id": entry_id})
    return {"deleted": r.deleted_count}


# Stats
@api_router.get("/stats")
async def get_stats():
    today = date.today().isoformat()
    tasks_done = await db.tasks.count_documents({"completed": True})
    tasks_today = await db.tasks.count_documents({"date": today})
    tasks_today_done = await db.tasks.count_documents({"date": today, "completed": True})
    dsa_count = await db.dsa.count_documents({})
    dsa_easy = await db.dsa.count_documents({"difficulty": "easy"})
    dsa_medium = await db.dsa.count_documents({"difficulty": "medium"})
    dsa_hard = await db.dsa.count_documents({"difficulty": "hard"})
    rizz_done = await db.rizz.count_documents({"completed": True})
    pomo_count = await db.pomodoro.count_documents({})

    # Calculate XP
    task_docs = await db.tasks.find({"completed": True}, {"_id": 0, "xp": 1}).to_list(5000)
    rizz_docs = await db.rizz.find({"completed": True}, {"_id": 0, "xp": 1}).to_list(1000)
    xp = sum(t.get("xp", 10) for t in task_docs) + sum(r.get("xp", 25) for r in rizz_docs)
    xp += dsa_count * 15 + pomo_count * 5

    level = 1 + xp // 200
    xp_in_level = xp % 200
    xp_to_next = 200

    # Best habit streak
    habits = await db.habits.find({}, {"_id": 0, "streak": 1}).to_list(100)
    best_streak = max((h.get("streak", 0) for h in habits), default=0)

    return {
        "xp": xp,
        "level": level,
        "xp_in_level": xp_in_level,
        "xp_to_next": xp_to_next,
        "tasks_done": tasks_done,
        "tasks_today": tasks_today,
        "tasks_today_done": tasks_today_done,
        "dsa_total": dsa_count,
        "dsa_easy": dsa_easy,
        "dsa_medium": dsa_medium,
        "dsa_hard": dsa_hard,
        "rizz_done": rizz_done,
        "pomodoro_count": pomo_count,
        "best_streak": best_streak,
    }


# AI Chat
@api_router.get("/chat/history", response_model=List[ChatMessage])
async def get_chat_history():
    items = await db.chat.find({}, {"_id": 0}).sort("created_at", 1).to_list(100)
    return items


@api_router.post("/chat", response_model=ChatMessage)
async def send_chat(payload: ChatRequest):
    if not EMERGENT_LLM_KEY:
        raise HTTPException(500, "AI mentor offline: missing key")

    # Save user message
    user_msg = ChatMessage(role="user", content=payload.message)
    await db.chat.insert_one(user_msg.model_dump())

    # Build context from recent history (last 12 messages)
    history = await db.chat.find({}, {"_id": 0}).sort("created_at", -1).to_list(12)
    history = list(reversed(history))

    # Use a stable session id so the library tracks within the session
    session_id = "main-mentor-session"
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session_id,
        system_message=MENTOR_SYSTEM,
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")

    try:
        # Add a summary of user state for grounding
        stats = await get_stats()
        context = f"[USER STATE] Level {stats['level']} | XP {stats['xp']} | Tasks today {stats['tasks_today_done']}/{stats['tasks_today']} | DSA solved {stats['dsa_total']} | Rizz quests done {stats['rizz_done']} | Best habit streak {stats['best_streak']}"
        full_prompt = f"{context}\n\nUser: {payload.message}"
        response_text = await chat.send_message(UserMessage(text=full_prompt))
    except Exception as e:
        logging.exception("AI chat failed")
        raise HTTPException(500, f"AI mentor crashed: {str(e)}")

    assistant_msg = ChatMessage(role="assistant", content=str(response_text))
    await db.chat.insert_one(assistant_msg.model_dump())
    return assistant_msg


@api_router.delete("/chat/history")
async def clear_chat():
    r = await db.chat.delete_many({})
    return {"deleted": r.deleted_count}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
