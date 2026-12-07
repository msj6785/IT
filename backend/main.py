import json
import os
from contextlib import contextmanager
from datetime import datetime
from typing import Literal
from threading import Lock
from zoneinfo import ZoneInfo

import pymysql
from fastapi import FastAPI, HTTPException, Response
from pydantic import BaseModel, Field

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
ACCOUNT = os.environ["APP_USERNAME"]
with open(os.environ.get("QUESTION_IDS_FILE", "/app/question-ids.json"), encoding="utf-8") as source:
    QUESTION_IDS = set(json.load(source))
schema_lock = Lock()
schema_ready = False
MistakeReason = Literal["concept", "command", "output", "sequence"]


class Change(BaseModel):
    action: str
    id: str = ""
    correct: bool = False
    saved: bool = False
    review: bool = False
    reason: MistakeReason | None = None
    date: str = ""
    goal: int = Field(default=5, ge=5, le=50)


class Day(BaseModel):
    answers: dict[str, bool]
    reasons: dict[str, MistakeReason] = Field(default_factory=dict)
    checked: bool
    goal: int = Field(ge=5, le=50)


class State(BaseModel):
    goal: int = Field(ge=5, le=50)
    saved: list[str]
    excluded: list[str] = Field(default_factory=list)
    reviewing: list[str] = Field(default_factory=list)
    days: dict[str, Day]


@contextmanager
def database():
    conn = pymysql.connect(
        host=os.environ["DB_HOST"], user=os.environ["DB_USER"],
        password=os.environ["DB_PASSWORD"], database=os.environ["DB_NAME"],
        charset="utf8mb4", connect_timeout=4, read_timeout=8, write_timeout=8,
    )
    try:
        with conn.cursor() as cursor:
            yield cursor
        conn.commit()
    finally:
        conn.close()


def initialize(cursor):
    cursor.execute("""CREATE TABLE IF NOT EXISTS learning_state (
        username VARCHAR(120) PRIMARY KEY, payload JSON NOT NULL
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin""")


@app.get("/api/health")
def health():
    return {"ok": True}


@app.get("/api/ready")
def ready():
    global schema_ready
    try:
        with database() as cursor:
            cursor.execute("SELECT 1")
            if not schema_ready:
                with schema_lock:
                    if not schema_ready:
                        initialize(cursor)
                        schema_ready = True
    except pymysql.MySQLError:
        raise HTTPException(503, "데이터베이스가 준비될 때까지 기다려 주세요.")
    return {"ok": True}


def empty():
    return {"goal": 5, "saved": [], "excluded": [], "reviewing": [], "days": {}}


def normalize_goal(goal):
    # The previous UI allowed every integer from 5 through 10.
    return max(5, min(50, ((goal + 4) // 5) * 5))


def mark(state, day):
    if not day["checked"]:
        day["goal"] = state["goal"]
        day["checked"] = len(day["answers"]) >= state["goal"]


def today_key():
    return datetime.now(ZoneInfo("Asia/Seoul")).date().isoformat()


def change_state(state, change, today=None):
    today = today or today_key()
    state["goal"] = normalize_goal(state["goal"])
    if change.action == "goal":
        if change.goal % 5:
            raise HTTPException(422, "목표는 5문제 단위로 설정하세요.")
        state["goal"] = change.goal
        if today in state["days"]:
            mark(state, state["days"][today])
        return
    if change.id not in QUESTION_IDS or change.action not in {"answer", "star", "reason", "exclude", "review"}:
        raise HTTPException(422, "유효한 문제와 동작을 지정하세요.")
    if change.action == "exclude":
        excluded = state.setdefault("excluded", [])
        if change.id not in excluded:
            excluded.append(change.id)
        if change.id in state.get("reviewing", ()):
            state["reviewing"].remove(change.id)
        return
    if change.action == "review":
        day = state["days"].get(change.date)
        if day is None or change.id not in day["answers"]:
            raise HTTPException(422, "풀이가 기록된 문제에서만 복습 여부를 정할 수 있습니다.")
        if change.id in state.get("excluded", ()):
            raise HTTPException(409, "이미 출제에서 제외된 문제입니다.")
        reviewing = state.setdefault("reviewing", [])
        if change.review and change.id not in reviewing:
            reviewing.append(change.id)
        elif not change.review and change.id in reviewing:
            reviewing.remove(change.id)
        return
    if change.action == "reason":
        day = state["days"].get(change.date)
        if day is None or day["answers"].get(change.id) is not False or change.reason is None:
            raise HTTPException(422, "오답이 기록된 문제에만 이유를 표시할 수 있습니다.")
        day.setdefault("reasons", {})[change.id] = change.reason
        return
    if change.action == "star":
        if change.saved and change.id not in state["saved"]:
            state["saved"].append(change.id)
        elif not change.saved and change.id in state["saved"]:
            state["saved"].remove(change.id)
        return
    if change.id in state.get("excluded", ()):
        raise HTTPException(409, "이미 출제에서 제외된 문제입니다.")
    day = state["days"].setdefault(today, {"answers": {}, "checked": False, "goal": state["goal"]})
    day["answers"].setdefault(change.id, change.correct)
    mark(state, day)


def merge_state(state, imported):
    incoming = imported.model_dump()
    if not state["days"] and not state["saved"] and state["goal"] == 5:
        state["goal"] = normalize_goal(incoming["goal"])
    state["saved"] = list(dict.fromkeys(state["saved"] + [
        item for item in incoming["saved"] if item in QUESTION_IDS
    ]))
    state["excluded"] = list(dict.fromkeys(state.get("excluded", []) + [
        item for item in incoming["excluded"] if item in QUESTION_IDS
    ]))
    excluded = set(state["excluded"])
    state["reviewing"] = list(dict.fromkeys(
        item for item in state.get("reviewing", []) + incoming["reviewing"]
        if item in QUESTION_IDS and item not in excluded
    ))
    today = today_key()
    for date, source in incoming["days"].items():
        try:
            parsed = datetime.strptime(date, "%Y-%m-%d").date()
        except ValueError:
            continue
        if parsed.isoformat() != date or date > today:
            continue
        answers = {key: value for key, value in source["answers"].items() if key in QUESTION_IDS}
        if not answers:
            continue
        day = state["days"].setdefault(date, {"answers": {}, "checked": False, "goal": source["goal"]})
        day["answers"] = answers | day["answers"]
        reasons = {key: value for key, value in source["reasons"].items()
                   if day["answers"].get(key) is False}
        if reasons:
            day["reasons"] = reasons | day.get("reasons", {})
        if not day["checked"] and len(day["answers"]) >= source["goal"]:
            day.update(checked=True, goal=source["goal"])
        if date == today:
            mark(state, day)


def mutate(operation):
    with database() as cursor:
        cursor.execute("INSERT IGNORE INTO learning_state (username, payload) VALUES (%s, %s)",
                       (ACCOUNT, json.dumps(empty())))
        cursor.execute("SELECT payload FROM learning_state WHERE username = %s FOR UPDATE", (ACCOUNT,))
        state = json.loads(cursor.fetchone()[0])
        operation(state)
        cursor.execute("UPDATE learning_state SET payload = %s WHERE username = %s",
                       (json.dumps(state), ACCOUNT))
    return state


@app.get("/api/state")
def load(response: Response):
    response.headers["Cache-Control"] = "no-store"
    with database() as cursor:
        cursor.execute("SELECT payload FROM learning_state WHERE username = %s", (ACCOUNT,))
        row = cursor.fetchone()
    state = json.loads(row[0]) if row else empty()
    state["goal"] = normalize_goal(state["goal"])
    return state


@app.post("/api/state")
def save(change: Change, compact: bool = False):
    today = today_key()
    state = mutate(lambda state: change_state(state, change, today))
    if compact:
        date = change.date if change.action in {"reason", "review"} else today
        return {
            "goal": state["goal"],
            "saved": state["saved"],
            "excluded": state.get("excluded", []),
            "reviewing": state.get("reviewing", []),
            "date": date,
            "day": state["days"].get(date),
        }
    return state


@app.post("/api/import")
def import_state(imported: State):
    return mutate(lambda state: merge_state(state, imported))
