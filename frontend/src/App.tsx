import { useEffect, useMemo, useState, type ReactNode } from "react";
import "./App.css";

const API_BASE_URL = "http://localhost:5000";
const DEMO_USER_ID = "sanket";
const TASK_TYPE_FILTERS = ["All", "Coding", "Research", "Documentation", "General"];

type ApiResponse = {
  taskType?: string;
  response?: string;
  memoriesRetrieved?: number;
  error?: string;
};

type MemoryItem = {
  _id: string;
  task?: string;
  taskType?: string;
  response?: string;
  createdAt?: string;
};

type MemoryResponse = {
  success?: boolean;
  memories?: MemoryItem[];
  error?: string;
};

type DeleteMemoryResponse = {
  success?: boolean;
  deletedId?: string;
  error?: string;
};

function formatResponse(text: string) {
  const lines = text.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];
  let codeLines: string[] = [];
  let inCode = false;

  const flushList = () => {
    if (listItems.length === 0) return;
    const items = listItems;
    listItems = [];
    blocks.push(
      <ul className="response-list" key={`list-${blocks.length}`}>
        {items.map((item, index) => (
          <li key={`${item}-${index}`}>{item}</li>
        ))}
      </ul>,
    );
  };

  const flushCode = () => {
    if (codeLines.length === 0) return;
    const code = codeLines.join("\n");
    codeLines = [];
    blocks.push(
      <pre className="response-code" key={`code-${blocks.length}`}>
        <code>{code}</code>
      </pre>,
    );
  };

  lines.forEach((line) => {
    const trimmed = line.trim();

    if (trimmed.startsWith("```")) {
      if (inCode) {
        flushCode();
        inCode = false;
      } else {
        flushList();
        inCode = true;
      }
      return;
    }

    if (inCode) {
      codeLines.push(line);
      return;
    }

    if (!trimmed) {
      flushList();
      return;
    }

    const bulletMatch = trimmed.match(/^[-*]\s+(.+)$/);
    const numberedMatch = trimmed.match(/^\d+[.)]\s+(.+)$/);
    if (bulletMatch || numberedMatch) {
      listItems.push((bulletMatch?.[1] || numberedMatch?.[1] || "").trim());
      return;
    }

    flushList();
    blocks.push(<p key={`paragraph-${blocks.length}`}>{line}</p>);
  });

  flushList();
  flushCode();

  return blocks;
}

function App() {
  const [task, setTask] = useState("");
  const [response, setResponse] = useState("");
  const [taskType, setTaskType] = useState("");
  const [loading, setLoading] = useState(false);
  const [memoryCount, setMemoryCount] = useState(0);
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [memoryLoading, setMemoryLoading] = useState(true);
  const [deletingMemoryIds, setDeletingMemoryIds] = useState<string[]>([]);
  const [memoryError, setMemoryError] = useState("");
  const [selectedMemory, setSelectedMemory] = useState<MemoryItem | null>(null);
  const [memoryTypeFilter, setMemoryTypeFilter] = useState("All");
  const [memorySearch, setMemorySearch] = useState("");
  const [error, setError] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [lastResponseTime, setLastResponseTime] = useState<number | null>(null);

  const canSend = task.trim().length > 0 && !loading;
  const responseBlocks = useMemo(() => formatResponse(response), [response]);
  const activeStage = loading ? Math.min(Math.floor(elapsed / 3), 3) : -1;
  const filteredMemories = useMemo(() => {
    const searchTerm = memorySearch.trim().toLowerCase();

    return memories.filter((memory) => {
      const type = memory.taskType || "General";
      const matchesType = memoryTypeFilter === "All" || type.toLowerCase() === memoryTypeFilter.toLowerCase();
      const searchableText = `${memory.task || ""} ${memory.response || ""} ${type}`.toLowerCase();
      const matchesSearch = !searchTerm || searchableText.includes(searchTerm);

      return matchesType && matchesSearch;
    });
  }, [memories, memorySearch, memoryTypeFilter]);

  const refreshMemories = async (showLoading = true) => {
    if (showLoading) {
      setMemoryLoading(true);
    }
    setMemoryError("");

    try {
      const res = await fetch(`${API_BASE_URL}/memory/${DEMO_USER_ID}`);
      const data = (await res.json()) as MemoryResponse;

      if (!res.ok) {
        throw new Error(data.error || "Failed to load memory");
      }

      setMemories(data.memories || []);
    } catch (error) {
      console.error(error);
      setMemoryError(error instanceof Error ? error.message : "Failed to load memory");
    } finally {
      setMemoryLoading(false);
    }
  };

  const deleteMemory = async (memoryId: string) => {
    const previousMemories = memories;

    setMemoryError("");
    setDeletingMemoryIds((ids) => [...ids, memoryId]);
    setMemories((items) => items.filter((memory) => memory._id !== memoryId));

    try {
      const res = await fetch(`${API_BASE_URL}/memory/${memoryId}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as DeleteMemoryResponse;

      if (!res.ok) {
        throw new Error(data.error || "Failed to delete memory");
      }

      void refreshMemories(false);
    } catch (error) {
      console.error(error);
      setMemories(previousMemories);
      setMemoryError(error instanceof Error ? error.message : "Failed to delete memory");
    } finally {
      setDeletingMemoryIds((ids) => ids.filter((id) => id !== memoryId));
    }
  };

  useEffect(() => {
    if (!loading) {
      return;
    }

    const startedAt = Date.now();
    const interval = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    }, 500);

    return () => window.clearInterval(interval);
  }, [loading]);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialMemories() {
      try {
        const res = await fetch(`${API_BASE_URL}/memory/${DEMO_USER_ID}`);
        const data = (await res.json()) as MemoryResponse;

        if (!res.ok) {
          throw new Error(data.error || "Failed to load memory");
        }

        if (!cancelled) {
          setMemories(data.memories || []);
        }
      } catch (error) {
        console.error(error);
        setMemoryError(error instanceof Error ? error.message : "Failed to load memory");
      } finally {
        if (!cancelled) {
          setMemoryLoading(false);
        }
      }
    }

    void loadInitialMemories();

    return () => {
      cancelled = true;
    };
  }, []);

  const sendTask = async () => {
    const userInput = task.trim();
    if (!userInput || loading) {
      return;
    }

    setLoading(true);
    setResponse("");
    setTaskType("");
    setMemoryCount(0);
    setError("");
    setElapsed(0);
    setLastResponseTime(null);

    try {
      const startedAt = performance.now();
      const res = await fetch(`${API_BASE_URL}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userInput,
        }),
      });

      const data = (await res.json()) as ApiResponse;

      if (!res.ok) {
        throw new Error(data.error || "Something went wrong");
      }

      setTaskType(data.taskType || "General");
      setResponse(data.response || "No response text was returned.");
      setMemoryCount(data.memoriesRetrieved || 0);
      setLastResponseTime((performance.now() - startedAt) / 1000);
      void refreshMemories();
    } catch (error) {
      console.error(error);
      setError(error instanceof Error ? error.message : "Something went wrong. Please check the backend.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <div className="container">
        <header className="hero">
          <div>
            <p className="eyebrow">Skill Twin AI</p>
            <h1>Ask once. Get a clean answer.</h1>
            <p className="subtitle">
              A smoother demo workspace for task routing, memory retrieval, answer generation, and saved memory.
            </p>
          </div>
          <div className="status-pill">
            <span className={loading ? "status-dot loading" : "status-dot"} />
            {loading ? `Thinking ${elapsed}s` : "Ready"}
          </div>
        </header>

        <main className="workspace">
          <div className="left-column">
            <section className="composer" aria-label="Task composer">
              <label htmlFor="task">Your task</label>
              <textarea
                id="task"
                value={task}
                onChange={(e) => setTask(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                    void sendTask();
                  }
                }}
                placeholder="Tell Skill Twin what you want help with..."
                rows={7}
              />

              <div className="composer-footer">
                <p>{task.trim().length} characters</p>
                <button onClick={sendTask} disabled={!canSend}>
                  {loading ? (
                    <>
                      <span className="spinner" />
                      Thinking
                    </>
                  ) : (
                    "Send task"
                  )}
                </button>
              </div>
            </section>

            <section className="memory-panel" aria-label="Memory demo">
              <div className="panel-header">
                <div>
                  <p className="eyebrow">Memory demo</p>
                  <h2>Saved memories</h2>
                </div>
                <button className="secondary-button" onClick={() => void refreshMemories()} disabled={memoryLoading}>
                  {memoryLoading ? "Loading" : "Refresh"}
                </button>
              </div>

              <div className="memory-summary">
                <div>
                  <strong>{memoryCount}</strong>
                  <span>used in last answer</span>
                </div>
                <div>
                  <strong>{filteredMemories.length}</strong>
                  <span>matching memories</span>
                </div>
              </div>

              <div className="memory-filters">
                <label>
                  <span>Task type</span>
                  <select value={memoryTypeFilter} onChange={(event) => setMemoryTypeFilter(event.target.value)}>
                    {TASK_TYPE_FILTERS.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Search</span>
                  <input
                    value={memorySearch}
                    onChange={(event) => setMemorySearch(event.target.value)}
                    placeholder="Search task or response..."
                  />
                </label>
              </div>

              {memories.length === 0 ? (
                <p className="memory-empty">No saved memories yet. Send a task and the backend will save it.</p>
              ) : filteredMemories.length === 0 ? (
                <p className="memory-empty">No memories match this filter or search.</p>
              ) : (
                <div className="memory-list">
                  {filteredMemories.slice(0, 6).map((memory) => (
                    <article className="memory-card" key={memory._id}>
                      <div className="memory-card-header">
                        <span>{memory.taskType || "General"}</span>
                        <div className="memory-actions">
                          <time>
                            {memory.createdAt
                              ? new Date(memory.createdAt).toLocaleDateString(undefined, {
                                  month: "short",
                                  day: "numeric",
                                })
                              : "Saved"}
                          </time>
                          <button
                            className="delete-memory-button"
                            onClick={() => void deleteMemory(memory._id)}
                            disabled={deletingMemoryIds.includes(memory._id)}
                            title="Delete memory"
                          >
                            {deletingMemoryIds.includes(memory._id) ? "..." : "Delete"}
                          </button>
                        </div>
                      </div>
                      <button className="memory-title-button" onClick={() => setSelectedMemory(memory)}>
                        {memory.task || "Untitled task"}
                      </button>
                      {memory.response && <p className="memory-response">{memory.response}</p>}
                    </article>
                  ))}
                </div>
              )}
              {memoryError && <p className="memory-error">{memoryError}</p>}
            </section>
          </div>

          <section className="output" aria-live="polite" aria-busy={loading}>
            <div className="output-header">
              <div>
                <p className="eyebrow">Response</p>
                <h2>Skill Twin answer</h2>
              </div>

              {(taskType || memoryCount > 0) && (
                <div className="meta">
                  {taskType && <span>{taskType}</span>}
                  <span>{memoryCount} memories used</span>
                  {lastResponseTime !== null && <span>{lastResponseTime.toFixed(1)}s</span>}
                </div>
              )}
            </div>

            {loading && (
              <div className="loading-state">
                <div className="flow-steps">
                  {["Analyze task", "Retrieve memory", "Generate answer", "Save memory"].map((step, index) => (
                    <div className={index <= activeStage ? "flow-step active" : "flow-step"} key={step}>
                      <span>{index + 1}</span>
                      {step}
                    </div>
                  ))}
                </div>
                <div className="pulse-line wide" />
                <div className="pulse-line" />
                <div className="pulse-line short" />
                <p>The backend flow is running normally. The page stays responsive while the model answers.</p>
              </div>
            )}

            {error && <div className="error">{error}</div>}

            {!loading && !error && !response && (
              <div className="empty-state">
                Your answer will appear here with paragraphs and lists formatted for easier reading.
              </div>
            )}

            {!loading && response && (
              <div className="response">
                {taskType && (
                  <div className="response-task-type">
                    <span>Task type</span>
                    <strong>{taskType}</strong>
                  </div>
                )}
                {responseBlocks}
              </div>
            )}
          </section>
        </main>
      </div>

      {selectedMemory && (
        <div className="modal-backdrop" role="presentation" onClick={() => setSelectedMemory(null)}>
          <section
            className="memory-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="memory-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <p className="eyebrow">Saved memory</p>
                <h2 id="memory-modal-title">{selectedMemory.task || "Untitled task"}</h2>
              </div>
              <button className="close-button" onClick={() => setSelectedMemory(null)}>
                Close
              </button>
            </div>

            <div className="modal-meta">
              <span>Task type: {selectedMemory.taskType || "General"}</span>
              <span>
                Saved:{" "}
                {selectedMemory.createdAt
                  ? new Date(selectedMemory.createdAt).toLocaleString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })
                  : "Unknown"}
              </span>
            </div>

            <div className="modal-response">
              {selectedMemory.response ? formatResponse(selectedMemory.response) : <p>No response saved.</p>}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default App;
