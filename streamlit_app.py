import html
import sqlite3
from datetime import date, datetime, time, timezone
from pathlib import Path

import streamlit as st

st.set_page_config(page_title="TaskFlow", page_icon="✅", layout="wide")

PRIORITIES = ["Low", "Medium", "High"]
PRIORITY_COLORS = {
    "High": "background:#fff0ef;color:#d66c65",
    "Medium": "background:#fff6e9;color:#c78b3d",
    "Low": "background:#edf7f2;color:#4c9b76",
}

DB_PATH = Path(__file__).parent / "tasks.db"


def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute(
        """CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT DEFAULT '',
            completed INTEGER DEFAULT 0,
            priority TEXT DEFAULT 'Medium',
            dueDate TEXT,
            createdAt TEXT NOT NULL,
            updatedAt TEXT NOT NULL
        )"""
    )
    return conn


def now_iso():
    return datetime.now(timezone.utc).isoformat()


def parse_dt(value):
    if not value:
        return None
    try:
        return datetime.fromisoformat(value)
    except (ValueError, TypeError):
        return None


def fmt_date(value):
    dt = parse_dt(value)
    return dt.strftime("%b %d, %Y") if dt else ""


def load_tasks():
    try:
        with get_conn() as conn:
            rows = conn.execute("SELECT * FROM tasks ORDER BY createdAt DESC").fetchall()
        return [dict(r) for r in rows]
    except Exception as exc:
        st.error(f"Could not load tasks: {exc}")
        return []


def create_task(title, description, priority, due_iso):
    now = now_iso()
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO tasks (title, description, completed, priority, dueDate, createdAt, updatedAt) VALUES (?, ?, 0, ?, ?, ?, ?)",
            (title.strip(), description.strip(), priority, due_iso, now, now),
        )


def update_task(task_id, fields):
    fields["updatedAt"] = now_iso()
    assignments = ", ".join(f"{k} = ?" for k in fields)
    with get_conn() as conn:
        conn.execute(f"UPDATE tasks SET {assignments} WHERE id = ?", (*fields.values(), task_id))


def toggle_task(task):
    update_task(task["id"], {"completed": 0 if task["completed"] else 1})


def delete_task(task_id):
    with get_conn() as conn:
        conn.execute("DELETE FROM tasks WHERE id = ?", (task_id,))


def task_form():
    editing = st.session_state.get("editing")
    is_edit = editing is not None
    existing_due = parse_dt(editing.get("dueDate")).date() if is_edit and parse_dt(editing.get("dueDate")) else None

    with st.form("task-form", clear_on_submit=False):
        st.subheader("Edit task" if is_edit else "Create a task")
        title = st.text_input(
            "Task title",
            value=editing["title"] if is_edit else "",
            max_chars=120,
            placeholder="What needs to get done?",
        )
        description = st.text_area(
            "Description",
            value=editing.get("description", "") if is_edit else "",
            max_chars=1000,
            placeholder="Add a few details...",
            height=90,
        )
        left, right = st.columns(2)
        priority = left.selectbox(
            "Priority",
            PRIORITIES,
            index=PRIORITIES.index(editing.get("priority", "Medium")) if is_edit else 1,
        )
        has_due = right.checkbox("Set a due date", value=bool(existing_due))
        due = right.date_input("Due date", value=existing_due or date.today()) if has_due else None
        submitted = st.form_submit_button("Save changes" if is_edit else "Create task", type="primary", use_container_width=True)
        if st.form_submit_button("Cancel", use_container_width=True):
            st.session_state.editing = None
            st.session_state.show_form = False
            st.rerun()

    if submitted:
        if not title.strip():
            st.warning("Task title is required.")
            return
        due_iso = datetime.combine(due, time.min, tzinfo=timezone.utc).isoformat() if due else None
        try:
            if is_edit:
                update_task(editing["id"], {
                    "title": title.strip(),
                    "description": description.strip(),
                    "priority": priority,
                    "dueDate": due_iso,
                })
                st.session_state.editing = None
            else:
                create_task(title, description, priority, due_iso)
                st.session_state.show_form = False
            st.rerun()
        except Exception as exc:
            st.error(f"Could not save task: {exc}")


tasks = load_tasks()
total = len(tasks)
completed_count = sum(1 for t in tasks if t["completed"])
active_count = total - completed_count
progress = round(completed_count / total * 100) if total else 0

with st.sidebar:
    st.markdown("### ✅ TaskFlow")
    st.caption("YOUR PERSONAL WORKSPACE")
    filter_choice = st.radio(
        "Workspace",
        ["All tasks", "In progress", "Completed"],
        format_func=lambda x: f"{x}  ({ {'All tasks': total, 'In progress': active_count, 'Completed': completed_count}[x] })",
        label_visibility="collapsed",
    )
    st.divider()
    st.markdown("**Your progress**")
    st.progress(progress / 100)
    st.caption(f"{completed_count} of {total} tasks completed")

st.title("Good things happen when you get things done.")
st.caption("YOUR PERSONAL WORKSPACE")

if st.button("Add a task", type="primary"):
    st.session_state.editing = None
    st.session_state.show_form = True

if st.session_state.get("show_form") or st.session_state.get("editing"):
    task_form()

m1, m2, m3 = st.columns(3)
m1.metric("Total tasks", total)
m2.metric("In progress", active_count)
m3.metric("Completed", completed_count)

st.subheader("Your tasks" if filter_choice == "All tasks" else filter_choice)
search = st.text_input("Search tasks", placeholder="Search tasks...", label_visibility="collapsed")
query = search.strip().lower()

status_filter = {"All tasks": None, "In progress": 0, "Completed": 1}[filter_choice]
filtered = [
    t for t in tasks
    if (status_filter is None or t["completed"] == status_filter)
    and (not query or query in f"{t.get('title', '')} {t.get('description', '')}".lower())
]

st.caption(f"{len(filtered)} {'task' if len(filtered) == 1 else 'tasks'}")

pending_delete = st.session_state.get("confirm_delete")
if pending_delete is not None:
    st.warning("Delete this task?")
    c_yes, c_no = st.columns(2)
    if c_yes.button("Yes, delete", type="primary"):
        delete_task(pending_delete)
        st.session_state.confirm_delete = None
        st.rerun()
    if c_no.button("Cancel"):
        st.session_state.confirm_delete = None
        st.rerun()

if not filtered:
    st.info("No matching tasks." if query else "Nothing on your list yet — add your first task.")

for task in filtered:
    tid = task["id"]
    done = bool(task["completed"])
    with st.container(border=True):
        head, actions = st.columns([6, 2])
        with head:
            check_col, text_col = st.columns([0.15, 5])
            new_state = check_col.checkbox(
                "done", value=done, key=f"done-{tid}", label_visibility="collapsed",
            )
            if new_state != done:
                toggle_task(task)
                st.rerun()
            priority = task.get("priority", "Medium")
            badge = f"<span style='padding:2px 8px;border-radius:5px;font-size:12px;font-weight:700;{PRIORITY_COLORS.get(priority, '')}'>{priority}</span>"
            escaped = html.escape(task["title"])
            title_html = f"<span style='font-size:1.05rem;font-weight:700'>{'<s>' + escaped + '</s>' if done else escaped}</span> {badge}"
            st.markdown(title_html, unsafe_allow_html=True)
            if task.get("description"):
                st.caption(task["description"])
            meta = []
            if parse_dt(task.get("dueDate")):
                meta.append(f"Due {fmt_date(task['dueDate'])}")
            meta.append(f"Added {fmt_date(task.get('createdAt'))}")
            st.caption(" · ".join(m for m in meta if m))
        with actions:
            if st.button("Edit", key=f"edit-{tid}", use_container_width=True):
                st.session_state.editing = task
                st.session_state.show_form = True
                st.rerun()
            if st.button("Delete", key=f"del-{tid}", use_container_width=True):
                st.session_state.confirm_delete = tid
                st.rerun()

st.divider()
st.caption("Small steps every day add up to big results.")
