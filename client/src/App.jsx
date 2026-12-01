import { useEffect, useMemo, useState } from "react";
import { Check, Circle, ClipboardList, Clock3, Plus, Search, Trash2, Pencil, X, ListTodo } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Something went wrong");
  return data;
}

const blankForm = { title: "", description: "", priority: "Medium", dueDate: "" };

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(blankForm);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadTasks() {
    try {
      setError("");
      const data = await request("/tasks");
      setTasks(data);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  useEffect(() => { loadTasks(); }, []);

  const visibleTasks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return tasks.filter(task => {
      const matchesFilter = filter === "all" || (filter === "active" && !task.completed) || (filter === "completed" && task.completed);
      const matchesSearch = !query || `${task.title} ${task.description}`.toLowerCase().includes(query);
      return matchesFilter && matchesSearch;
    });
  }, [tasks, filter, search]);

  const completedCount = tasks.filter(t => t.completed).length;
  const activeCount = tasks.length - completedCount;
  const progress = tasks.length ? Math.round(completedCount / tasks.length * 100) : 0;

  function openCreate() {
    setEditing(null); setForm(blankForm); setShowForm(true);
  }

  function openEdit(task) {
    setEditing(task._id);
    setForm({
      title: task.title,
      description: task.description || "",
      priority: task.priority,
      dueDate: task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : ""
    });
    setShowForm(true);
  }

  async function saveTask(event) {
    event.preventDefault();
    if (!form.title.trim()) return;
    const payload = { ...form, title: form.title.trim(), dueDate: form.dueDate || null };
    try {
      const saved = editing
        ? await request(`/tasks/${editing}`, { method: "PUT", body: JSON.stringify(payload) })
        : await request("/tasks", { method: "POST", body: JSON.stringify(payload) });
      setTasks(current => editing ? current.map(t => t._id === editing ? saved : t) : [saved, ...current]);
      setShowForm(false); setEditing(null); setForm(blankForm); setError("");
    } catch (err) { setError(err.message); }
  }

  async function toggleTask(task) {
    try {
      const updated = await request(`/tasks/${task._id}`, {
        method: "PUT", body: JSON.stringify({ completed: !task.completed })
      });
      setTasks(current => current.map(t => t._id === task._id ? updated : t));
    } catch (err) { setError(err.message); }
  }

  async function deleteTask(id) {
    if (!window.confirm("Delete this task?")) return;
    try {
      await request(`/tasks/${id}`, { method: "DELETE" });
      setTasks(current => current.filter(t => t._id !== id));
    } catch (err) { setError(err.message); }
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-icon"><ListTodo size={22}/></span><span>taskflow</span></div>
        <div className="side-label">WORKSPACE</div>
        <button className={`nav-item ${filter === "all" ? "selected" : ""}`} onClick={() => setFilter("all")}><ClipboardList size={18}/> All tasks <span>{tasks.length}</span></button>
        <button className={`nav-item ${filter === "active" ? "selected" : ""}`} onClick={() => setFilter("active")}><Circle size={18}/> In progress <span>{activeCount}</span></button>
        <button className={`nav-item ${filter === "completed" ? "selected" : ""}`} onClick={() => setFilter("completed")}><Check size={18}/> Completed <span>{completedCount}</span></button>
        <div className="sidebar-bottom">
          <div className="mini-progress-title">Your progress</div>
          <div className="progress-line"><span style={{width: `${progress}%`}} /></div>
          <div className="progress-caption">{completedCount} of {tasks.length} tasks completed</div>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div><div className="eyebrow">YOUR PERSONAL WORKSPACE</div><h1>Good things happen<br className="mobile-break"/> when you get things done.</h1></div>
          <button className="primary-btn" onClick={openCreate}><Plus size={18}/> Add a task</button>
        </header>

        <section className="summary-grid">
          <div className="summary-card"><div className="summary-icon purple"><ClipboardList size={19}/></div><div><strong>{tasks.length}</strong><span>Total tasks</span></div></div>
          <div className="summary-card"><div className="summary-icon orange"><Clock3 size={19}/></div><div><strong>{activeCount}</strong><span>In progress</span></div></div>
          <div className="summary-card"><div className="summary-icon green"><Check size={19}/></div><div><strong>{completedCount}</strong><span>Completed</span></div></div>
        </section>

        <section className="tasks-section">
          <div className="section-heading"><div><div className="eyebrow">STAY ON TRACK</div><h2>{filter === "all" ? "Your tasks" : filter === "active" ? "In progress" : "Completed tasks"}</h2></div>
            <div className="search-box"><Search size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tasks..." /></div>
          </div>
          <div className="filter-row">
            {["all", "active", "completed"].map(item => <button key={item} className={filter === item ? "filter active-filter" : "filter"} onClick={() => setFilter(item)}>{item[0].toUpperCase() + item.slice(1)}</button>)}
            <span className="task-count">{visibleTasks.length} {visibleTasks.length === 1 ? "task" : "tasks"}</span>
          </div>

          {error && <div className="error-banner">{error} <button onClick={() => setError("")}><X size={15}/></button></div>}
          {loading ? <div className="empty-state">Loading your tasks...</div> :
            visibleTasks.length === 0 ? <div className="empty-state"><div className="empty-icon"><ClipboardList size={25}/></div><h3>{search ? "No matching tasks" : "Nothing on your list yet"}</h3><p>{search ? "Try a different search term." : "Add your first task and make today count."}</p>{!search && <button className="primary-btn" onClick={openCreate}><Plus size={17}/> Create your first task</button>}</div> :
            <div className="task-list">{visibleTasks.map(task => (
              <article className={`task-card ${task.completed ? "is-completed" : ""}`} key={task._id}>
                <button className={`check-btn ${task.completed ? "checked" : ""}`} onClick={() => toggleTask(task)} aria-label={task.completed ? "Mark as active" : "Mark as completed"}>{task.completed && <Check size={15}/>}</button>
                <div className="task-content"><div className="task-title-row"><h3>{task.title}</h3><span className={`priority ${task.priority.toLowerCase()}`}>{task.priority}</span></div>
                  {task.description && <p>{task.description}</p>}
                  <div className="task-meta">{task.dueDate && <span><Clock3 size={13}/> Due {new Date(task.dueDate).toLocaleDateString()}</span>}<span>Added {new Date(task.createdAt).toLocaleDateString()}</span></div>
                </div>
                <div className="task-actions"><button onClick={() => openEdit(task)} aria-label="Edit task"><Pencil size={16}/></button><button onClick={() => deleteTask(task._id)} aria-label="Delete task"><Trash2 size={16}/></button></div>
              </article>
            ))}</div>
          }
        </section>
        <footer>Small steps every day add up to big results.</footer>
      </section>

      {showForm && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setShowForm(false); }}>
        <form className="task-modal" onSubmit={saveTask}>
          <div className="modal-heading"><div><div className="eyebrow">{editing ? "UPDATE YOUR LIST" : "MAKE IT HAPPEN"}</div><h2>{editing ? "Edit task" : "Create a task"}</h2></div><button type="button" className="close-btn" onClick={() => setShowForm(false)}><X size={20}/></button></div>
          <label>Task title<input autoFocus maxLength="120" required placeholder="What needs to get done?" value={form.title} onChange={e => setForm({...form, title: e.target.value})}/></label>
          <label>Description <span className="optional">Optional</span><textarea rows="3" maxLength="1000" placeholder="Add a few details..." value={form.description} onChange={e => setForm({...form, description: e.target.value})}/></label>
          <div className="form-row"><label>Priority<select value={form.priority} onChange={e => setForm({...form, priority: e.target.value})}><option>Low</option><option>Medium</option><option>High</option></select></label><label>Due date <span className="optional">Optional</span><input type="date" value={form.dueDate} onChange={e => setForm({...form, dueDate: e.target.value})}/></label></div>
          <div className="modal-actions"><button type="button" className="cancel-btn" onClick={() => setShowForm(false)}>Cancel</button><button className="primary-btn" type="submit"><Plus size={17}/>{editing ? "Save changes" : "Create task"}</button></div>
        </form>
      </div>}
    </main>
  );
}
