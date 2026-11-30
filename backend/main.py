import hashlib
import hmac
import json
import os
import time
from contextlib import contextmanager
from datetime import datetime
from threading import Lock
from zoneinfo import ZoneInfo

import pymysql
from fastapi import FastAPI, HTTPException, Request, Response
from pydantic import BaseModel, Field

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
ACCOUNT = os.environ["APP_USERNAME"]
PASSWORD = os.environ["APP_PASSWORD"]
SIGNING_KEY = os.environ["SESSION_SECRET"].encode()
COOKIE_SECURE = os.environ.get("COOKIE_SECURE", "true") == "true"
SESSION_AGE = 7 * 24 * 3600
with open(os.environ.get("QUESTION_IDS_FILE", "/app/question-ids.json"), encoding="utf-8") as source:
    QUESTION_IDS = set(json.load(source))
schema_lock = Lock()
schema_ready = False


class Login(BaseModel):
    username: str = Field(max_length=120)
    password: str = Field(max_length=1024)


class Change(BaseModel):
    action: str
    id: str = ""
    correct: bool = False
    saved: bool = False
    goal: int = Field(default=5, ge=5, le=10)


class Day(BaseModel):
    answers: dict[str, bool]
    checked: bool
    goal: int = Field(ge=5, le=10)


class State(BaseModel):
    goal: int = Field(ge=5, le=10)
    saved: list[str]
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


def signature(expires):
    material = f"{ACCOUNT}:{expires}:{hashlib.sha256(PASSWORD.encode()).hexdigest()}"
    return hmac.new(SIGNING_KEY, material.encode(), hashlib.sha256).hexdigest()


def require_session(request):
    expires, _, signed = request.cookies.get("infra_session", "").partition(".")
    if not expires.isascii() or not expires.isdecimal() or len(expires) > 12:
        raise HTTPException(401, "로그인이 필요합니다.")
    if int(expires) <= time.time() or not hmac.compare_digest(signature(expires).encode(), signed.encode()):
        raise HTTPException(401, "로그인이 필요합니다.")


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


@app.post("/api/login")
def login(credentials: Login, response: Response):
    if not (hmac.compare_digest(credentials.username.encode(), ACCOUNT.encode())
            & hmac.compare_digest(credentials.password.encode(), PASSWORD.encode())):
        raise HTTPException(401, "아이디 또는 비밀번호를 확인하세요.")
    expires = str(int(time.time()) + SESSION_AGE)
    response.set_cookie("infra_session", expires + "." + signature(expires),
                        max_age=SESSION_AGE, httponly=True, secure=COOKIE_SECURE, samesite="strict")
    return {"ok": True}


@app.post("/api/logout")
def logout(response: Response):
    response.delete_cookie("infra_session", httponly=True, secure=COOKIE_SECURE, samesite="strict")
    return {"ok": True}


def empty():
    return {"goal": 5, "saved": [], "days": {}}


def mark(state, day):
    if not day["checked"]:
        day["goal"] = state["goal"]
        day["checked"] = len(day["answers"]) >= state["goal"]


def change_state(state, change):
    today = datetime.now(ZoneInfo("Asia/Seoul")).date().isoformat()
    if change.action == "goal":
        state["goal"] = change.goal
        if today in state["days"]:
            mark(state, state["days"][today])
        return
    if change.id not in QUESTION_IDS or change.action not in {"answer", "star"}:
        raise HTTPException(422, "유효한 문제와 동작을 지정하세요.")
    if change.action == "star":
        if change.saved and change.id not in state["saved"]:
            state["saved"].append(change.id)
        elif not change.saved and change.id in state["saved"]:
            state["saved"].remove(change.id)
        return
    day = state["days"].setdefault(today, {"answers": {}, "checked": False, "goal": state["goal"]})
    day["answers"].setdefault(change.id, change.correct)
    mark(state, day)


def merge_state(state, imported):
    incoming = imported.model_dump()
    if not state["days"] and not state["saved"] and state["goal"] == 5:
        state["goal"] = incoming["goal"]
    state["saved"] = list(dict.fromkeys(state["saved"] + [
        item for item in incoming["saved"] if item in QUESTION_IDS
    ]))
    today = datetime.now(ZoneInfo("Asia/Seoul")).date().isoformat()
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
def load(request: Request, response: Response):
    require_session(request)
    response.headers["Cache-Control"] = "no-store"
    with database() as cursor:
        cursor.execute("SELECT payload FROM learning_state WHERE username = %s", (ACCOUNT,))
        row = cursor.fetchone()
    return json.loads(row[0]) if row else empty()


@app.post("/api/state")
def save(change: Change, request: Request):
    require_session(request)
    return mutate(lambda state: change_state(state, change))


@app.post("/api/import")
def import_state(imported: State, request: Request):
    require_session(request)
    return mutate(lambda state: merge_state(state, imported))
