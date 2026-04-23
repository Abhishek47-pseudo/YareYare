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
import json
import re
from zoneinfo import ZoneInfo

ROOT_DIR = Path(__file__).parent
DATA_DIR = ROOT_DIR / 'data'
load_dotenv(ROOT_DIR / '.env')

IST = ZoneInfo("Asia/Kolkata")


def _load_json(name):
    with open(DATA_DIR / name) as f:
        return json.load(f)


DAY_PLAN = _load_json('epoch1_day_plan.json')['epoch1_day_plan']
STRATEGY = _load_json('epoch1_strategy.json')
QUOTES = _load_json('daily_quotes.json')['daily_quotes']
PLAN_BY_DAY = {d['day']: d for d in DAY_PLAN}
QUOTE_BY_DAY = {q['day']: q for q in QUOTES}


def _ist_now():
    return datetime.now(IST)


def _ist_today_str():
    return _ist_now().date().isoformat()


def _parse_session_minutes(time_str: str, default=120):
    if not time_str:
        return default
    # "2-3 hrs" → take midpoint; "2 hrs" → 120
    nums = re.findall(r"[\d.]+", time_str)
    if not nums:
        return default
    nums = [float(n) for n in nums]
    hrs = sum(nums) / len(nums)
    return int(hrs * 60)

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
    today = _ist_today_str()
    tasks_done = await db.tasks.count_documents({"completed": True})
    tasks_today = await db.tasks.count_documents({"date": today})
    tasks_today_done = await db.tasks.count_documents({"date": today, "completed": True})
    dsa_count = await db.dsa.count_documents({})
    dsa_easy = await db.dsa.count_documents({"difficulty": "easy"})
    dsa_medium = await db.dsa.count_documents({"difficulty": "medium"})
    dsa_hard = await db.dsa.count_documents({"difficulty": "hard"})
    rizz_done = await db.rizz.count_documents({"completed": True})
    pomo_count = await db.pomodoro.count_documents({})

    # Blocks
    blocks_today = await db.blocks.find(
        {"date": today}, {"_id": 0, "start_min": 1, "end_min": 1, "completed": 1, "category": 1, "xp": 1}
    ).to_list(500)
    blocks_today_total = len(blocks_today)
    blocks_today_done = sum(1 for b in blocks_today if b.get("completed"))
    focus_minutes_today = sum(
        (b.get("end_min", 0) - b.get("start_min", 0))
        for b in blocks_today if b.get("completed")
    )
    # Category time breakdown (completed only)
    cat_minutes = {}
    for b in blocks_today:
        if b.get("completed"):
            cat = b.get("category", "general")
            cat_minutes[cat] = cat_minutes.get(cat, 0) + (b.get("end_min", 0) - b.get("start_min", 0))

    # All-time completed block XP
    all_blocks_done = await db.blocks.find(
        {"completed": True}, {"_id": 0, "xp": 1, "category": 1}
    ).to_list(5000)
    block_xp_total = sum(b.get("xp", 20) for b in all_blocks_done)
    blocks_done_total = len(all_blocks_done)

    # Calculate XP (unified pool: tasks + rizz + dsa + pomodoro + blocks)
    task_docs = await db.tasks.find({"completed": True}, {"_id": 0, "xp": 1}).to_list(5000)
    rizz_docs = await db.rizz.find({"completed": True}, {"_id": 0, "xp": 1}).to_list(1000)
    xp = sum(t.get("xp", 10) for t in task_docs) + sum(r.get("xp", 25) for r in rizz_docs)
    xp += dsa_count * 15 + pomo_count * 5 + block_xp_total

    level = 1 + xp // 200
    xp_in_level = xp % 200
    xp_to_next = 200

    # Best habit streak
    habits = await db.habits.find({}, {"_id": 0, "streak": 1}).to_list(100)
    best_streak = max((h.get("streak", 0) for h in habits), default=0)

    # Epoch info
    epoch_start = await _get_epoch_start()
    epoch_day = _compute_epoch_day(epoch_start)
    current_epoch = ((epoch_day - 1) // 21) + 1
    plan_day = ((epoch_day - 1) % 21) + 1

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
        "epoch_day": epoch_day,
        "current_epoch": current_epoch,
        "plan_day": plan_day,
        "focus_minutes_today": focus_minutes_today,
        "blocks_today_total": blocks_today_total,
        "blocks_today_done": blocks_today_done,
        "blocks_done_total": blocks_done_total,
        "category_minutes_today": cat_minutes,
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


# ===== EPOCH / DEEP WORK SYSTEM =====
class TimeBlock(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    date: str
    epoch_day: int = 0
    start_min: int
    end_min: int
    title: str
    category: str = "general"
    topic: str = ""
    completed: bool = False
    deferred: bool = False
    source: str = "manual"
    xp: int = 20
    notes: str = ""
    created_at: str = Field(default_factory=now_iso)


class BlockCreate(BaseModel):
    date: Optional[str] = None
    start_min: int
    end_min: int
    title: str
    category: str = "general"
    topic: str = ""
    source: str = "manual"
    epoch_day: Optional[int] = None
    xp: Optional[int] = None


class BlockUpdate(BaseModel):
    start_min: Optional[int] = None
    end_min: Optional[int] = None
    title: Optional[str] = None
    category: Optional[str] = None
    topic: Optional[str] = None
    completed: Optional[bool] = None
    deferred: Optional[bool] = None
    date: Optional[str] = None
    notes: Optional[str] = None


class EpochStart(BaseModel):
    start_date: str


class Reflection(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    date: str
    epoch_day: int = 0
    rating: int = 3
    wins: str = ""
    losses: str = ""
    confusions: str = ""
    notes: str = ""
    created_at: str = Field(default_factory=now_iso)


class ReflectionCreate(BaseModel):
    rating: int = 3
    wins: str = ""
    losses: str = ""
    confusions: str = ""
    notes: str = ""


async def _get_epoch_start():
    doc = await db.settings.find_one({"key": "epoch"}, {"_id": 0})
    if not doc:
        today = _ist_today_str()
        doc = {"key": "epoch", "start_date": today}
        await db.settings.insert_one(doc)
    return doc["start_date"]


def _compute_epoch_day(start_date_str: str) -> int:
    try:
        start = datetime.fromisoformat(start_date_str).date()
    except Exception:
        start = _ist_now().date()
    today = _ist_now().date()
    delta = (today - start).days
    return max(1, delta + 1)


async def _resolve_plan(epoch: int, day: int):
    """Return plan for (epoch, day). Checks custom in db.epoch_plans first,
    then falls back to static JSON for epoch 1. Otherwise returns empty."""
    doc = await db.epoch_plans.find_one({"epoch": epoch, "day": day}, {"_id": 0})
    if doc:
        return {"day": day, "theme": doc.get("theme", ""), "sessions": doc.get("sessions", [])}
    if epoch == 1:
        p = PLAN_BY_DAY.get(day)
        if p:
            return p
    return {"day": day, "theme": "", "sessions": []}


async def _resolve_full_epoch(epoch: int):
    days = []
    for d in range(1, 22):
        p = await _resolve_plan(epoch, d)
        days.append({"day": d, "theme": p.get("theme", ""), "sessions": p.get("sessions", [])})
    return days


class PlanDayUpdate(BaseModel):
    theme: Optional[str] = None
    sessions: Optional[List[dict]] = None


@api_router.get("/epoch/now")
async def epoch_now():
    start = await _get_epoch_start()
    day = _compute_epoch_day(start)
    current_epoch = ((day - 1) // 21) + 1
    plan_day = ((day - 1) % 21) + 1
    plan = await _resolve_plan(current_epoch, plan_day)
    quote = QUOTE_BY_DAY.get(plan_day) or QUOTE_BY_DAY.get(1)
    now = _ist_now()
    return {
        "epoch_start": start,
        "epoch_day": day,
        "plan_day": plan_day,
        "current_epoch": current_epoch,
        "date_ist": now.date().isoformat(),
        "time_ist": now.strftime("%H:%M:%S"),
        "theme": plan.get("theme", ""),
        "sessions": plan.get("sessions", []),
        "quote": quote,
        "total_epoch_days": 21,
    }


@api_router.post("/epoch/start")
async def set_epoch_start(payload: EpochStart):
    await db.settings.update_one(
        {"key": "epoch"},
        {"$set": {"start_date": payload.start_date}},
        upsert=True,
    )
    return {"start_date": payload.start_date}


@api_router.get("/epoch/plan/{day}")
async def get_plan(day: int, epoch: int = 1):
    p = await _resolve_plan(epoch, day)
    if not p.get("sessions") and epoch > 1:
        raise HTTPException(404, "no plan for that epoch/day; generate first")
    return p


@api_router.get("/epoch/plans/{epoch}")
async def get_full_epoch(epoch: int):
    days = await _resolve_full_epoch(epoch)
    return {"epoch": epoch, "days": days}


@api_router.patch("/epoch/plans/{epoch}/{day}")
async def upsert_plan_day(epoch: int, day: int, payload: PlanDayUpdate):
    if day < 1 or day > 21:
        raise HTTPException(400, "day must be 1..21")
    existing = await db.epoch_plans.find_one({"epoch": epoch, "day": day}, {"_id": 0}) or {}
    fallback = PLAN_BY_DAY.get(day, {}) if epoch == 1 else {}
    merged = {
        "epoch": epoch,
        "day": day,
        "theme": payload.theme if payload.theme is not None else (existing.get("theme") or fallback.get("theme", "")),
        "sessions": payload.sessions if payload.sessions is not None else (existing.get("sessions") or fallback.get("sessions", [])),
    }
    await db.epoch_plans.update_one(
        {"epoch": epoch, "day": day},
        {"$set": merged},
        upsert=True,
    )
    return merged


@api_router.delete("/epoch/plans/{epoch}/{day}")
async def reset_plan_day(epoch: int, day: int):
    r = await db.epoch_plans.delete_one({"epoch": epoch, "day": day})
    return {"deleted": r.deleted_count, "restored_default": epoch == 1}


class EpochGenRequest(BaseModel):
    epoch: int  # target epoch number (e.g., 2, 3, 4)
    focus_override: Optional[str] = None  # user can override default focus


@api_router.post("/epoch/generate-next")
async def generate_next_epoch(payload: EpochGenRequest):
    if not EMERGENT_LLM_KEY:
        raise HTTPException(500, "AI offline: missing key")
    target_epoch = payload.epoch
    if target_epoch < 2:
        raise HTTPException(400, "can only generate epoch >= 2")

    # Pull user context
    reflections = await db.reflections.find({}, {"_id": 0}).sort("date", -1).to_list(30)
    blocks_done = await db.blocks.find({"completed": True}, {"_id": 0, "category": 1}).to_list(5000)
    cat_count = {}
    for b in blocks_done:
        c = b.get("category", "general")
        cat_count[c] = cat_count.get(c, 0) + 1
    weak_confusions = "\n".join(f"- {r.get('confusions','')}" for r in reflections if r.get("confusions"))[:1500]

    # Strategy source
    timeline = STRATEGY.get("timeline", {}).get("epochs", [])
    target_meta = None
    for e in timeline:
        if e.get("name", "").lower().endswith(str(target_epoch)):
            target_meta = e
            break
    focus = payload.focus_override or (target_meta or {}).get("focus", "Depth")
    topics_hint = (target_meta or {}).get("topics", [])

    prompt = f"""You are designing a 21-day intensive study plan for a CSE (AI) student preparing for product-based company placements. This is Epoch {target_epoch}, focus: {focus}.

Target topics for this epoch (from strategy): {', '.join(topics_hint) if topics_hint else 'standard progression'}.

User context:
- Category completion counts so far: {cat_count}
- Recent confusions/blockers logged:
{weak_confusions or '(none)'}

Output STRICT JSON ONLY, no prose, no markdown:
{{
  "days": [
    {{"day": 1, "theme": "short theme", "sessions": [
        {{"type": "Core CS", "topic": "...", "time": "2-3 hrs"}},
        {{"type": "DSA", "topic": "...", "time": "2-3 hrs"}}
    ]}},
    ... exactly 21 days ...
  ]
}}

Rules:
- Exactly 21 day objects
- Each day has 3-5 sessions
- Types must be from: Core CS, AI/ML, DSA, Project, Review, Mock, System Design, Portfolio, Aptitude, Data, Planning
- Progressive difficulty; address the user's weak areas from confusions
- time format: "1.5 hrs" or "2-3 hrs"
- Day 21 should be a review/audit day"""

    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f"epoch-gen-{target_epoch}",
        system_message="You are a precise study-plan architect. Output valid JSON only.",
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")

    try:
        raw = await chat.send_message(UserMessage(text=prompt))
    except Exception as e:
        raise HTTPException(500, f"AI generation failed: {str(e)}")

    # Extract JSON
    text = str(raw).strip()
    m = re.search(r"\{[\s\S]*\}", text)
    if not m:
        raise HTTPException(500, "AI returned non-JSON")
    try:
        data = json.loads(m.group(0))
    except Exception as e:
        raise HTTPException(500, f"AI JSON parse failed: {str(e)}")

    days = data.get("days", [])
    if not days:
        raise HTTPException(500, "AI returned empty days")

    # Upsert all days
    saved = []
    for entry in days[:21]:
        d = int(entry.get("day", 0))
        if d < 1 or d > 21:
            continue
        doc = {
            "epoch": target_epoch,
            "day": d,
            "theme": entry.get("theme", ""),
            "sessions": entry.get("sessions", []),
        }
        await db.epoch_plans.update_one(
            {"epoch": target_epoch, "day": d},
            {"$set": doc},
            upsert=True,
        )
        saved.append(doc)
    return {"epoch": target_epoch, "days_saved": len(saved), "focus": focus}


class AdjustSuggestRequest(BaseModel):
    epoch: int
    day: int


@api_router.post("/epoch/suggest-adjust")
async def suggest_adjust(payload: AdjustSuggestRequest):
    if not EMERGENT_LLM_KEY:
        raise HTTPException(500, "AI offline")
    current = await _resolve_plan(payload.epoch, payload.day)

    # User recent performance
    reflections = await db.reflections.find({}, {"_id": 0}).sort("date", -1).to_list(7)
    # last 3 days' blocks
    recent_dates = []
    for i in range(3):
        d = (_ist_now().date().toordinal() - i)
        recent_dates.append(date.fromordinal(d).isoformat())
    recent_blocks = await db.blocks.find({"date": {"$in": recent_dates}}, {"_id": 0}).to_list(500)
    skipped = [b for b in recent_blocks if not b.get("completed") and not b.get("deferred")]
    deferred = [b for b in recent_blocks if b.get("deferred")]
    cat_skip = {}
    for b in skipped + deferred:
        c = b.get("category", "general")
        cat_skip[c] = cat_skip.get(c, 0) + 1

    prompt = f"""You are adapting tomorrow's study plan for a placement aspirant.

Current planned day (Epoch {payload.epoch} Day {payload.day}):
Theme: {current.get('theme','')}
Sessions: {json.dumps(current.get('sessions', []))}

Recent misses/deferrals by category (last 3 days): {cat_skip}
Recent reflections (last 7 days):
{chr(10).join('- ' + (r.get('confusions','') or r.get('losses','')) for r in reflections if r.get('confusions') or r.get('losses'))[:1200]}

Output STRICT JSON:
{{
  "theme": "revised theme",
  "sessions": [{{"type":"...","topic":"...","time":"..."}}],
  "rationale": "one-line why"
}}

Rules: keep 3-5 sessions; prioritize categories the user has been skipping; keep types from allowed set (Core CS, AI/ML, DSA, Project, Review, Mock, System Design, Portfolio, Aptitude, Data, Planning)."""

    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f"epoch-adjust-{payload.epoch}-{payload.day}",
        system_message="Output valid JSON only.",
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")
    try:
        raw = await chat.send_message(UserMessage(text=prompt))
    except Exception as e:
        raise HTTPException(500, f"AI failed: {str(e)}")
    m = re.search(r"\{[\s\S]*\}", str(raw))
    if not m:
        raise HTTPException(500, "AI returned non-JSON")
    try:
        data = json.loads(m.group(0))
    except Exception as e:
        raise HTTPException(500, f"parse failed: {str(e)}")
    return {
        "epoch": payload.epoch,
        "day": payload.day,
        "current": current,
        "suggested": data,
    }


@api_router.get("/epoch/strategy")
async def get_strategy():
    return STRATEGY


@api_router.get("/blocks", response_model=List[TimeBlock])
async def list_blocks(date_filter: Optional[str] = None, include_deferred: bool = False):
    q = {}
    if date_filter:
        q["date"] = date_filter
    if not include_deferred:
        q["deferred"] = {"$ne": True}
    items = await db.blocks.find(q, {"_id": 0}).sort("start_min", 1).to_list(1000)
    return items


@api_router.post("/blocks", response_model=TimeBlock)
async def create_block(payload: BlockCreate):
    data = payload.model_dump(exclude_none=True)
    if not data.get("date"):
        data["date"] = _ist_today_str()
    if data.get("epoch_day") is None:
        start = await _get_epoch_start()
        data["epoch_day"] = _compute_epoch_day(start)
    block = TimeBlock(**data)
    await db.blocks.insert_one(block.model_dump())
    return block


@api_router.patch("/blocks/{block_id}", response_model=TimeBlock)
async def update_block(block_id: str, payload: BlockUpdate):
    update = {k: v for k, v in payload.model_dump(exclude_none=True).items()}
    if not update:
        raise HTTPException(400, "no fields to update")
    result = await db.blocks.find_one_and_update(
        {"id": block_id}, {"$set": update}, return_document=True, projection={"_id": 0}
    )
    if not result:
        raise HTTPException(404, "block not found")
    return result


@api_router.delete("/blocks/{block_id}")
async def delete_block(block_id: str):
    r = await db.blocks.delete_one({"id": block_id})
    return {"deleted": r.deleted_count}


@api_router.post("/blocks/autofill")
async def autofill_day(date: Optional[str] = None, plan_day: Optional[int] = None, start_hour: int = 8, epoch: Optional[int] = None):
    target_date = date or _ist_today_str()
    start = await _get_epoch_start()
    abs_day = _compute_epoch_day(start)
    if plan_day is None:
        plan_day = ((abs_day - 1) % 21) + 1
    if epoch is None:
        epoch = ((abs_day - 1) // 21) + 1
    plan = await _resolve_plan(epoch, plan_day)
    if not plan.get("sessions"):
        raise HTTPException(404, "no plan for that epoch/day")

    await db.blocks.delete_many({"date": target_date, "source": "auto"})

    cursor_min = start_hour * 60
    break_min = 15
    created = []
    for s in plan.get("sessions", []):
        dur = _parse_session_minutes(s.get("time", ""))
        cat = s.get("type", "general")
        xp_val = 30 if cat in ("Core CS", "DSA", "System Design") else 20
        block = TimeBlock(
            date=target_date,
            epoch_day=abs_day,
            start_min=cursor_min,
            end_min=min(cursor_min + dur, 23 * 60 + 59),
            title=s.get("topic", cat),
            category=cat,
            topic=s.get("topic", ""),
            source="auto",
            xp=xp_val,
        )
        await db.blocks.insert_one(block.model_dump())
        created.append(block.model_dump())
        cursor_min += dur + break_min

    return {"created": len(created), "blocks": created, "date": target_date, "plan_day": plan_day, "epoch": epoch}


@api_router.post("/blocks/rollover")
async def rollover_backlog(from_date: Optional[str] = None):
    if not from_date:
        today = _ist_now().date()
        yesterday = today.fromordinal(today.toordinal() - 1)
        from_date = yesterday.isoformat()
    r = await db.blocks.update_many(
        {"date": from_date, "completed": False, "deferred": {"$ne": True}},
        {"$set": {"deferred": True}},
    )
    return {"moved_to_backlog": r.modified_count, "from_date": from_date}


@api_router.get("/backlog", response_model=List[TimeBlock])
async def list_backlog():
    items = await db.blocks.find(
        {"deferred": True, "completed": False}, {"_id": 0}
    ).sort("created_at", -1).to_list(500)
    return items


@api_router.post("/blocks/{block_id}/defer", response_model=TimeBlock)
async def defer_block(block_id: str):
    result = await db.blocks.find_one_and_update(
        {"id": block_id},
        {"$set": {"deferred": True}},
        return_document=True,
        projection={"_id": 0},
    )
    if not result:
        raise HTTPException(404, "block not found")
    return result


@api_router.post("/blocks/{block_id}/restore", response_model=TimeBlock)
async def restore_block(block_id: str, date: Optional[str] = None, start_min: Optional[int] = None):
    target_date = date or _ist_today_str()
    start = await _get_epoch_start()
    epoch_day = _compute_epoch_day(start)
    update = {"deferred": False, "date": target_date, "epoch_day": epoch_day, "source": "backlog"}
    if start_min is not None:
        block = await db.blocks.find_one({"id": block_id}, {"_id": 0})
        if block:
            dur = block["end_min"] - block["start_min"]
            update["start_min"] = start_min
            update["end_min"] = min(start_min + dur, 23 * 60 + 59)
    result = await db.blocks.find_one_and_update(
        {"id": block_id}, {"$set": update}, return_document=True, projection={"_id": 0}
    )
    if not result:
        raise HTTPException(404, "block not found")
    return result


@api_router.get("/reflection/{date}")
async def get_reflection(date: str):
    doc = await db.reflections.find_one({"date": date}, {"_id": 0})
    return doc or {}


@api_router.post("/reflection", response_model=Reflection)
async def create_reflection(payload: ReflectionCreate):
    today = _ist_today_str()
    start = await _get_epoch_start()
    epoch_day = _compute_epoch_day(start)
    data = payload.model_dump()
    data["date"] = today
    data["epoch_day"] = epoch_day
    r = Reflection(**data)
    await db.reflections.update_one(
        {"date": today},
        {"$set": r.model_dump()},
        upsert=True,
    )
    await db.blocks.update_many(
        {"date": today, "completed": False, "deferred": {"$ne": True}},
        {"$set": {"deferred": True}},
    )
    return r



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
