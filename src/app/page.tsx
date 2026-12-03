"use client";

import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Code2,
  GitBranch,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";

type User = { id: string; name: string; email: string };
type Task = {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
};
type Repository = {
  id: number;
  name: string;
  fullName: string;
  url: string;
  description: string | null;
  stars: number;
  language: string | null;
};
type ApiError = { error?: string };

async function apiRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });
  const data = (await response.json()) as T & ApiError;
  if (!response.ok) {
    throw new Error(data.error ?? "Something went wrong. Please try again.");
  }
  return data;
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });

  const [tasks, setTasks] = useState<Task[]>([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [taskBusy, setTaskBusy] = useState(false);
  const [taskError, setTaskError] = useState("");
  const [taskForm, setTaskForm] = useState({ title: "", description: "" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [togglingTaskIds, setTogglingTaskIds] = useState<Set<string>>(
    () => new Set(),
  );
  const togglingTaskIdsRef = useRef(new Set<string>());
  const [filter, setFilter] = useState<"all" | "open" | "completed">("all");

  const [repoQuery, setRepoQuery] = useState("nextjs");
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [repoLoading, setRepoLoading] = useState(false);
  const [repoError, setRepoError] = useState("");
  const [repoSearched, setRepoSearched] = useState(false);

  const loadTasks = useCallback(async () => {
    setTasksLoading(true);
    setTaskError("");
    try {
      const result = await apiRequest<{ tasks: Task[] }>("/api/tasks");
      setTasks(result.tasks);
    } catch (error) {
      setTaskError(error instanceof Error ? error.message : "Could not load tasks.");
    } finally {
      setTasksLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const result = await apiRequest<{ user: User | null }>("/api/auth/me");
        if (active && result.user) {
          setUser(result.user);
          await loadTasks();
        }
      } catch {
        if (active) setAuthError("Could not check your session. Refresh the page to retry.");
      } finally {
        if (active) setAuthLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadTasks]);

  const searchRepositories = useCallback(async (query: string) => {
    setRepoLoading(true);
    setRepoError("");
    setRepoSearched(true);
    try {
      const result = await apiRequest<{ repositories: Repository[] }>(
        `/api/github/repos?q=${encodeURIComponent(query)}`,
      );
      setRepositories(result.repositories);
    } catch (error) {
      setRepoError(error instanceof Error ? error.message : "Could not search GitHub.");
    } finally {
      setRepoLoading(false);
    }
  }, []);

  const visibleTasks = useMemo(
    () =>
      tasks.filter((task) => {
        if (filter === "open") return !task.completed;
        if (filter === "completed") return task.completed;
        return true;
      }),
    [filter, tasks],
  );
  const completedCount = tasks.filter((task) => task.completed).length;
  const progress = tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0;

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthBusy(true);
    setAuthError("");
    try {
      const result = await apiRequest<{ user: User }>(
        authMode === "register" ? "/api/auth/register" : "/api/auth/login",
        { method: "POST", body: JSON.stringify(authForm) },
      );
      setUser(result.user);
      setAuthForm({ name: "", email: "", password: "" });
      await loadTasks();
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Authentication failed.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function signOut() {
    try {
      await apiRequest<{ success: boolean }>("/api/auth/logout", { method: "POST" });
      setUser(null);
      setTasks([]);
      setTaskForm({ title: "", description: "" });
      setEditingId(null);
    } catch (error) {
      setTaskError(error instanceof Error ? error.message : "Could not sign out.");
    }
  }

  async function saveTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!taskForm.title.trim()) return;

    setTaskBusy(true);
    setTaskError("");
    try {
      const result = await apiRequest<{ task: Task }>(
        editingId ? `/api/tasks/${editingId}` : "/api/tasks",
        {
          method: editingId ? "PATCH" : "POST",
          body: JSON.stringify(taskForm),
        },
      );
      setTasks((current) =>
        editingId
          ? current.map((task) => (task.id === editingId ? result.task : task))
          : [result.task, ...current],
      );
      setTaskForm({ title: "", description: "" });
      setEditingId(null);
    } catch (error) {
      setTaskError(error instanceof Error ? error.message : "Could not save your task.");
    } finally {
      setTaskBusy(false);
    }
  }

  async function toggleTask(task: Task) {
    if (togglingTaskIdsRef.current.has(task.id)) return;

    const completed = !task.completed;
    togglingTaskIdsRef.current.add(task.id);
    setTogglingTaskIds(new Set(togglingTaskIdsRef.current));
    setTasks((current) =>
      current.map((item) =>
        item.id === task.id ? { ...item, completed } : item,
      ),
    );
    setTaskError("");

    try {
      const result = await apiRequest<{ task: Task }>(`/api/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ completed }),
      });
      setTasks((current) =>
        current.map((item) => (item.id === task.id ? result.task : item)),
      );
    } catch (error) {
      setTasks((current) =>
        current.map((item) =>
          item.id === task.id ? { ...item, completed: task.completed } : item,
        ),
      );
      setTaskError(error instanceof Error ? error.message : "Could not update your task.");
    } finally {
      togglingTaskIdsRef.current.delete(task.id);
      setTogglingTaskIds(new Set(togglingTaskIdsRef.current));
    }
  }

  async function deleteTask(taskId: string) {
    try {
      await apiRequest<{ success: boolean }>(`/api/tasks/${taskId}`, {
        method: "DELETE",
      });
      setTasks((current) => current.filter((task) => task.id !== taskId));
      if (editingId === taskId) {
        setEditingId(null);
        setTaskForm({ title: "", description: "" });
      }
    } catch (error) {
      setTaskError(error instanceof Error ? error.message : "Could not delete your task.");
    }
  }

  function editTask(task: Task) {
    setEditingId(task.id);
    setTaskForm({ title: task.title, description: task.description });
    document.getElementById("task-title")?.focus();
  }

  async function submitRepoSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (repoQuery.trim().length < 2) {
      setRepoError("Enter at least 2 characters to search.");
      return;
    }
    await searchRepositories(repoQuery.trim());
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="Taskflow home">
          <span className="brand-mark"><Check size={19} strokeWidth={3} /></span>
          <span>taskflow<span className="brand-period">.</span></span>
        </Link>
        <div className="topbar-right">
          <span className="status-pill"><span className="status-dot" /> IQT-FSD-2026</span>
          {user ? (
            <div className="profile-menu">
              <span className="avatar">{initials(user.name)}</span>
              <span className="profile-name">{user.name}</span>
              <button className="icon-button signout-button" onClick={signOut} aria-label="Sign out" title="Sign out">
                <LogOut size={17} />
              </button>
            </div>
          ) : (
            <span className="secure-label"><ShieldCheck size={16} /> Private by design</span>
          )}
        </div>
      </header>

      {authLoading ? (
        <section className="loading-screen" aria-live="polite">
          <LoaderCircle className="spin" size={24} />
          <span>Getting your workspace ready…</span>
        </section>
      ) : user ? (
        <section className="dashboard">
          <div className="welcome-row">
            <div>
              <div className="eyebrow"><Sparkles size={14} /> YOUR PERSONAL WORKSPACE</div>
              <h1>Make room for <em>great work.</em></h1>
              <p className="welcome-copy">A little structure goes a long way. What are you focusing on today?</p>
            </div>
            <div className="date-chip">
              <span className="date-dot" />
              <span>{new Intl.DateTimeFormat("en", { weekday: "long", month: "short", day: "numeric" }).format(new Date())}</span>
            </div>
          </div>

          <div className="stats-grid">
            <article className="stat-card stat-card-primary">
              <div className="stat-label">ON YOUR LIST</div>
              <div className="stat-value">{tasks.length.toString().padStart(2, "0")}<span> tasks</span></div>
              <div className="stat-caption">Everything you want to get done</div>
              <div className="stat-icon"><Code2 size={20} /></div>
            </article>
            <article className="stat-card">
              <div className="stat-label">COMPLETED</div>
              <div className="stat-value">{completedCount.toString().padStart(2, "0")}<span> done</span></div>
              <div className="stat-caption">Small wins add up</div>
              <div className="stat-icon stat-icon-green"><CheckCircle2 size={20} /></div>
            </article>
            <article className="stat-card">
              <div className="stat-label">YOUR MOMENTUM</div>
              <div className="progress-value">{progress}<span>%</span></div>
              <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>
              <div className="stat-caption">Progress on your current list</div>
              <div className="stat-icon stat-icon-amber"><Sparkles size={19} /></div>
            </article>
          </div>

          <div className="content-grid">
            <section className="task-panel">
              <div className="section-heading">
                <div>
                  <div className="eyebrow">STAY IN YOUR FLOW</div>
                  <h2>Your tasks<span className="heading-count">{tasks.length}</span></h2>
                </div>
                <div className="filter-tabs" role="group" aria-label="Filter tasks">
                  {(["all", "open", "completed"] as const).map((value) => (
                    <button
                      key={value}
                      className={`filter-tab ${filter === value ? "active" : ""}`}
                      onClick={() => setFilter(value)}
                    >
                      {value === "open" ? "To do" : value[0]?.toUpperCase() + value.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              <form className="task-composer" onSubmit={saveTask}>
                <div className="composer-icon"><Plus size={19} /></div>
                <div className="composer-fields">
                  <input
                    id="task-title"
                    value={taskForm.title}
                    onChange={(event) => setTaskForm({ ...taskForm, title: event.target.value })}
                    placeholder="Add a task to your list…"
                    maxLength={140}
                    required
                    aria-label="Task title"
                  />
                  <input
                    value={taskForm.description}
                    onChange={(event) => setTaskForm({ ...taskForm, description: event.target.value })}
                    placeholder="Add a note (optional)"
                    maxLength={500}
                    aria-label="Task description"
                  />
                </div>
                <button className="primary-button add-button" type="submit" disabled={taskBusy}>
                  {taskBusy ? <LoaderCircle className="spin" size={17} /> : editingId ? <Check size={17} /> : <Plus size={17} />}
                  <span>{editingId ? "Save" : "Add task"}</span>
                </button>
                {editingId && (
                  <button
                    className="icon-button cancel-edit"
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setTaskForm({ title: "", description: "" });
                    }}
                    aria-label="Cancel editing"
                  >
                    <X size={18} />
                  </button>
                )}
              </form>

              {taskError && <p className="inline-error" role="alert">{taskError}</p>}

              <div className="task-list" aria-live="polite">
                {tasksLoading ? (
                  <div className="list-state"><LoaderCircle className="spin" size={21} /> Loading your tasks…</div>
                ) : visibleTasks.length ? (
                  visibleTasks.map((task) => (
                    <article className={`task-row ${task.completed ? "task-completed" : ""}`} key={task.id}>
                      <input
                        className="completion-checkbox"
                        type="checkbox"
                        checked={task.completed}
                        disabled={togglingTaskIds.has(task.id)}
                        onChange={() => void toggleTask(task)}
                        aria-label={task.completed ? `Mark ${task.title} as not completed` : `Mark ${task.title} as completed`}
                      />
                      <div className="task-copy">
                        <div className="task-title">{task.title}</div>
                        {task.description && <p>{task.description}</p>}
                      </div>
                      <div className="task-actions">
                        <span className="task-date">{new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(task.updatedAt))}</span>
                        <button className="icon-button" onClick={() => editTask(task)} aria-label={`Edit ${task.title}`} title="Edit task">
                          <Pencil size={15} />
                        </button>
                        <button className="icon-button delete-button" onClick={() => void deleteTask(task.id)} aria-label={`Delete ${task.title}`} title="Delete task">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </article>
                  ))
                ) : (
                  <div className="empty-state">
                    <span className="empty-icon"><CheckCircle2 size={24} /></span>
                    <strong>{filter === "completed" ? "No completed tasks yet" : filter === "open" ? "You’re all caught up" : "A fresh start"}</strong>
                    <p>{filter === "all" ? "Add your first task above and turn a plan into progress." : "Try another view or add something new to your list."}</p>
                  </div>
                )}
              </div>
              <div className="list-footer">
                <span><LockKeyhole size={13} /> Your tasks are private to your account</span>
                <button className="refresh-link" onClick={() => void loadTasks()}>Refresh list <ArrowRight size={13} /></button>
              </div>
            </section>

            <GitHubPanel
              query={repoQuery}
              setQuery={setRepoQuery}
              repositories={repositories}
              loading={repoLoading}
              error={repoError}
              searched={repoSearched}
              onSearch={submitRepoSearch}
            />
          </div>
          <footer className="app-footer"><span>Made for thoughtful work.</span><span>Taskflow <span className="brand-period">·</span> 2026</span></footer>
        </section>
      ) : (
        <section className="landing">
          <div className="landing-copy">
            <div className="eyebrow"><Sparkles size={14} /> LESS NOISE, MORE MOMENTUM</div>
            <h1>Good work starts<br />with a <em>clear list.</em></h1>
            <p>Keep your tasks close, your focus closer. A simple, secure space to turn the things on your mind into things you’ve done.</p>
            <div className="landing-points">
              <span><CheckCircle2 size={17} /> Stay on top of what matters</span>
              <span><ShieldCheck size={17} /> Your tasks stay yours</span>
            </div>
            <GitHubPanel
              query={repoQuery}
              setQuery={setRepoQuery}
              repositories={repositories}
              loading={repoLoading}
              error={repoError}
              searched={repoSearched}
              onSearch={submitRepoSearch}
              compact
            />
          </div>
          <section className="auth-card">
            <div className="auth-card-icon"><LockKeyhole size={19} /></div>
            <div className="auth-eyebrow">{authMode === "login" ? "WELCOME BACK" : "YOUR SPACE STARTS HERE"}</div>
            <h2>{authMode === "login" ? "Sign in to your space" : "Create your account"}</h2>
            <p className="auth-subtitle">{authMode === "login" ? "Pick up right where you left off." : "A calmer way to get things done."}</p>
            <form className="auth-form" onSubmit={submitAuth}>
              {authMode === "register" && (
                <label>
                  <span>Your name</span>
                  <input
                    value={authForm.name}
                    onChange={(event) => setAuthForm({ ...authForm, name: event.target.value })}
                    placeholder="e.g. Alex Morgan"
                    autoComplete="name"
                    minLength={2}
                    maxLength={80}
                    required
                  />
                </label>
              )}
              <label>
                <span>Email address</span>
                <input
                  type="email"
                  value={authForm.email}
                  onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })}
                  placeholder="you@example.com"
                  autoComplete="email"
                  maxLength={254}
                  required
                />
              </label>
              <label>
                <span>Password</span>
                <input
                  type="password"
                  value={authForm.password}
                  onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })}
                  placeholder="At least 8 characters"
                  autoComplete={authMode === "login" ? "current-password" : "new-password"}
                  minLength={authMode === "register" ? 8 : 1}
                  maxLength={72}
                  required
                />
              </label>
              {authError && <p className="inline-error" role="alert">{authError}</p>}
              <button className="primary-button auth-submit" type="submit" disabled={authBusy}>
                {authBusy ? <LoaderCircle className="spin" size={18} /> : null}
                <span>{authBusy ? "One moment…" : authMode === "login" ? "Sign in" : "Create account"}</span>
                {!authBusy && <ArrowRight size={17} />}
              </button>
            </form>
            <div className="auth-switch">
              {authMode === "login" ? "New to Taskflow?" : "Already have an account?"}
              <button
                onClick={() => {
                  setAuthMode(authMode === "login" ? "register" : "login");
                  setAuthError("");
                }}
              >
                {authMode === "login" ? "Create an account" : "Sign in"}
              </button>
            </div>
            <div className="auth-trust"><ShieldCheck size={15} /> Protected with encrypted sessions</div>
          </section>
        </section>
      )}
    </main>
  );
}

type GitHubPanelProps = {
  query: string;
  setQuery: (value: string) => void;
  repositories: Repository[];
  loading: boolean;
  error: string;
  searched: boolean;
  onSearch: (event: FormEvent<HTMLFormElement>) => void;
  compact?: boolean;
};

function GitHubPanel({
  query,
  setQuery,
  repositories,
  loading,
  error,
  searched,
  onSearch,
  compact = false,
}: GitHubPanelProps) {
  return (
    <section className={`github-panel ${compact ? "github-panel-compact" : ""}`}>
      <div className="github-heading">
        <div className="github-brand-icon"><GitBranch size={19} /></div>
        <div>
          <div className="github-title">Explore GitHub</div>
          <div className="github-subtitle">A little inspiration from the community</div>
        </div>
        <span className="api-badge"><span /> LIVE API</span>
      </div>
      <form className="repo-search" onSubmit={onSearch}>
        <Search size={16} />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search public repositories"
          aria-label="Search public GitHub repositories"
          minLength={2}
          maxLength={80}
        />
        <button type="submit" aria-label="Search GitHub" disabled={loading}>
          {loading ? <LoaderCircle className="spin" size={16} /> : <ArrowRight size={16} />}
        </button>
      </form>
      <div className="repo-list" aria-live="polite">
        {error ? (
          <div className="repo-message repo-error" role="alert">{error}</div>
        ) : loading && repositories.length === 0 ? (
          <div className="repo-message"><LoaderCircle className="spin" size={17} /> Searching GitHub…</div>
        ) : repositories.length ? (
          repositories.slice(0, compact ? 3 : 5).map((repository) => (
            <a className="repo-row" href={repository.url} target="_blank" rel="noreferrer" key={repository.id}>
              <div className="repo-code"><Code2 size={15} /></div>
              <div className="repo-copy">
                <strong>{repository.fullName}</strong>
                <span>{repository.description || repository.language || "Open source project"}</span>
              </div>
              <span className="repo-stars">★ {repository.stars.toLocaleString()}</span>
              <ArrowUpRight className="repo-open" size={14} />
            </a>
          ))
        ) : searched ? (
          <div className="repo-message">No repositories found. Try a broader search.</div>
        ) : (
          <div className="repo-message">Search GitHub for a project or language to explore top repositories.</div>
        )}
      </div>
      <div className="github-footer">
        <span><span className="github-live-dot" /> Results from GitHub Search API</span>
        <a href="https://docs.github.com/en/rest/search/search#search-repositories" target="_blank" rel="noreferrer">
          About this integration <ArrowUpRight size={12} />
        </a>
      </div>
    </section>
  );
}
