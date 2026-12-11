import json
import os
import sys
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR))

# Keep Web UI progress unified with torch_judge's local data/progress.json
os.environ.setdefault("PROGRESS_PATH", str(ROOT_DIR / "data" / "progress.json"))

from torch_judge.tasks import TASKS, get_task
from torch_judge.web_engine import execute_code, execute_debug
from torch_judge import progress as judge_progress
from api.parser import get_all_templates, get_all_solutions, parse_welcome_categories

app = FastAPI(title="TorchCode UI Backend")

# The API runs submitted code, so only the local web UI may call it.
# CORS keeps other sites from sending JSON here; the Host check below also stops
# DNS-rebinding pages, which look same-origin to the browser.
ALLOWED_ORIGINS = ["http://localhost:3000", "http://127.0.0.1:3000"]
ALLOWED_HOSTNAMES = {"localhost", "127.0.0.1"}

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Content-Type"],
)


@app.middleware("http")
async def only_local_ui(request: Request, call_next):
    origin = request.headers.get("origin")
    hostname = request.headers.get("host", "").rsplit(":", 1)[0]
    if (origin is not None and origin not in ALLOWED_ORIGINS) or hostname not in ALLOWED_HOSTNAMES:
        return JSONResponse({"detail": "Only the local TorchCode UI may use this API."}, status_code=403)
    return await call_next(request)

# Parse once at startup — zero repeated disk I/O during practice
TEMPLATES = get_all_templates()
SOLUTIONS = get_all_solutions()
CATEGORY_MAP = parse_welcome_categories()

_ZH_PATH = ROOT_DIR / "api" / "translations_zh.json"
ZH_DATA = json.loads(_ZH_PATH.read_text(encoding="utf-8")) if _ZH_PATH.exists() else {}
ZH_CATEGORIES: dict[str, str] = ZH_DATA.get("categories", {})
ZH_TASKS: dict[str, dict] = ZH_DATA.get("tasks", {})

SUBMISSIONS_DIR = ROOT_DIR / "data" / "submissions"
_SAVED_CODE_CACHE: dict[str, str] = {}

DIFFICULTY_ORDER = {"Easy": 0, "Medium": 1, "Hard": 2}


def _load_saved_code(task_id: str) -> str | None:
    if task_id in _SAVED_CODE_CACHE:
        return _SAVED_CODE_CACHE[task_id]
    path = SUBMISSIONS_DIR / f"{task_id}.py"
    if path.exists():
        content = path.read_text(encoding="utf-8")
        _SAVED_CODE_CACHE[task_id] = content
        return content
    return None


def _save_code_if_changed(task_id: str, code: str) -> bool:
    """Write code to local disk only when content actually changed."""
    existing = _load_saved_code(task_id)
    if existing == code:
        return False

    initial = TEMPLATES.get(task_id, {}).get("initial_code", "")
    if existing is None and code == initial:
        return False

    SUBMISSIONS_DIR.mkdir(parents=True, exist_ok=True)
    path = SUBMISSIONS_DIR / f"{task_id}.py"
    tmp_path = path.with_suffix(".py.tmp")
    tmp_path.write_text(code, encoding="utf-8")
    tmp_path.replace(path)
    _SAVED_CODE_CACHE[task_id] = code
    return True


def _delete_saved_code(task_id: str) -> None:
    _SAVED_CODE_CACHE.pop(task_id, None)
    path = SUBMISSIONS_DIR / f"{task_id}.py"
    if path.exists():
        path.unlink()


def _get_solved_map() -> dict[str, bool]:
    data = judge_progress._load()
    return {tid: entry.get("status") == "solved" for tid, entry in data.items()}


class CodeRequest(BaseModel):
    code: str


@app.get("/api/tasks")
def list_tasks():
    solved_map = _get_solved_map()
    tasks_list = []
    for task_id, task_data in TASKS.items():
        cat_info = CATEGORY_MAP.get(task_id)
        if cat_info:
            category = cat_info["category"]
            category_order = cat_info["category_order"]
            order = cat_info["order"]
        else:
            category = task_data.get("category", "✨ Custom")
            category_order = task_data.get("category_order", 99)
            order = task_data.get("order", 999)

        zh_task = ZH_TASKS.get(task_id, {})
        tasks_list.append(
            {
                "id": task_id,
                "title": task_data["title"],
                "title_zh": zh_task.get("title") or task_data["title"],
                "difficulty": task_data.get("difficulty", "Unknown"),
                "category": category,
                "category_zh": ZH_CATEGORIES.get(category, category),
                "category_order": category_order,
                "order": order,
                "solved": solved_map.get(task_id, False),
            }
        )

    tasks_list.sort(
        key=lambda t: (
            t["category_order"],
            t["order"],
            DIFFICULTY_ORDER.get(t["difficulty"], 9),
            t["id"],
        )
    )
    return tasks_list


@app.get("/api/tasks/{task_id}")
def get_task_details(task_id: str):
    task = get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    template = TEMPLATES.get(task_id, {})
    solution = SOLUTIONS.get(task_id, {})
    cat_info = CATEGORY_MAP.get(task_id, {})
    solved_map = _get_solved_map()
    category = cat_info.get("category", task.get("category", "✨ Custom"))
    zh_task = ZH_TASKS.get(task_id, {})

    return {
        "id": task_id,
        "title": task["title"],
        "difficulty": task.get("difficulty", "Unknown"),
        "category": category,
        "hint": task.get("hint", ""),
        "description": template.get("description", "Description not found."),
        "initial_code": template.get("initial_code", "# Write your code here."),
        "debug_code": template.get("debug_code", ""),
        "solution_code": solution.get("solution_code", ""),
        "solution_notes": solution.get("solution_notes", ""),
        "zh": {
            "title": zh_task.get("title") or task["title"],
            "category": ZH_CATEGORIES.get(category, category),
            "hint": zh_task.get("hint") or task.get("hint", ""),
            "description": zh_task.get("description") or template.get("description", "Description not found."),
            "solution_notes": zh_task.get("solution_notes") or solution.get("solution_notes", ""),
        },
        "saved_code": _load_saved_code(task_id),
        "solved": solved_map.get(task_id, False),
    }


@app.put("/api/code/{task_id}")
def save_code(task_id: str, request: CodeRequest):
    if not get_task(task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    written = _save_code_if_changed(task_id, request.code)
    return {"ok": True, "written": written}


@app.delete("/api/code/{task_id}")
def reset_code(task_id: str):
    if not get_task(task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    _delete_saved_code(task_id)
    return {"ok": True}


@app.delete("/api/progress/{task_id}")
def mark_unsolved(task_id: str):
    if not get_task(task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    data = judge_progress._load()
    if task_id in data:
        del data[task_id]
        judge_progress._save(data)
    return {"ok": True, "solved": False}


@app.post("/api/debug/{task_id}")
def run_debug(task_id: str, request: CodeRequest):
    if not get_task(task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    _save_code_if_changed(task_id, request.code)
    debug_code = TEMPLATES.get(task_id, {}).get("debug_code", "")
    return execute_debug(request.code, debug_code)


@app.post("/api/submit/{task_id}")
def submit_code(task_id: str, request: CodeRequest):
    if not get_task(task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    _save_code_if_changed(task_id, request.code)
    result = execute_code(task_id, request.code)

    if result.get("success"):
        total_sec = (result.get("total_time_ms") or 0.0) / 1000.0
        judge_progress.mark_solved(task_id, exec_time=total_sec)
    else:
        judge_progress.mark_attempted(task_id)

    result["solved"] = _get_solved_map().get(task_id, False)
    return result
