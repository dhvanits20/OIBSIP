const STORAGE_KEY = "oibsip_taskflow_v2";

const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const prioritySelect = document.getElementById("priority-select");
const searchInput = document.getElementById("search-input");
const formError = document.getElementById("form-error");
const pendingList = document.getElementById("pending-list");
const completedList = document.getElementById("completed-list");
const pendingCount = document.getElementById("pending-count");
const completedCount = document.getElementById("completed-count");
const pendingEmpty = document.getElementById("pending-empty");
const completedEmpty = document.getElementById("completed-empty");
const clearCompletedBtn = document.getElementById("clear-completed");

let tasks = loadTasks();
let editingId = null;
let searchQuery = "";

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function formatTimestamp(isoString) {
  return new Date(isoString).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function createTaskElement(task) {
  const li = document.createElement("li");
  li.className = `task-item${task.completed ? " completed" : ""}`;

  if (editingId === task.id) {
    const input = document.createElement("input");
    input.type = "text";
    input.className = "edit-input";
    input.value = task.text;
    input.setAttribute("aria-label", "Edit task description");

    const commitEdit = () => {
      const nextText = input.value.trim();
      if (!nextText) return;
      task.text = nextText;
      editingId = null;
      saveTasks();
      render();
    };

    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") commitEdit();
      if (event.key === "Escape") {
        editingId = null;
        render();
      }
    });

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "task-btn btn-complete";
    saveBtn.textContent = "Save";
    saveBtn.addEventListener("click", commitEdit);

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "task-btn btn-delete";
    cancelBtn.textContent = "Cancel";
    cancelBtn.addEventListener("click", () => {
      editingId = null;
      render();
    });

    actions.append(saveBtn, cancelBtn);
    li.append(input, actions);
    return li;
  }

  const topRow = document.createElement("div");
  topRow.className = "task-top";

  const textEl = document.createElement("p");
  textEl.className = "task-text";
  textEl.textContent = task.text;

  const priorityTag = document.createElement("span");
  const level = task.priority || "medium";
  priorityTag.className = `priority-tag priority-${level}`;
  priorityTag.textContent = level;

  topRow.append(textEl, priorityTag);

  const metaEl = document.createElement("span");
  metaEl.className = "task-meta";
  metaEl.textContent = task.completed && task.completedAt
    ? `Added ${formatTimestamp(task.createdAt)} · Completed ${formatTimestamp(task.completedAt)}`
    : `Added ${formatTimestamp(task.createdAt)}`;

  const actions = document.createElement("div");
  actions.className = "task-actions";

  const toggleBtn = document.createElement("button");
  toggleBtn.type = "button";
  toggleBtn.className = "task-btn btn-complete";
  toggleBtn.textContent = task.completed ? "Move to Pending" : "Mark Complete";
  toggleBtn.addEventListener("click", () => {
    task.completed = !task.completed;
    task.completedAt = task.completed ? new Date().toISOString() : null;
    saveTasks();
    render();
  });

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "task-btn";
  editBtn.textContent = "Edit";
  editBtn.addEventListener("click", () => {
    editingId = task.id;
    render();
  });

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "task-btn btn-delete";
  deleteBtn.textContent = "Delete";
  deleteBtn.addEventListener("click", () => {
    tasks = tasks.filter((item) => item.id !== task.id);
    if (editingId === task.id) editingId = null;
    saveTasks();
    render();
  });

  actions.append(toggleBtn, editBtn, deleteBtn);
  li.append(topRow, metaEl, actions);
  return li;
}

function render() {
  pendingList.innerHTML = "";
  completedList.innerHTML = "";

  const allPending = tasks.filter((t) => !t.completed);
  const allCompleted = tasks.filter((t) => t.completed);

  pendingCount.textContent = `${allPending.length} pending`;
  completedCount.textContent = `${allCompleted.length} completed`;

  const matchesSearch = (t) =>
    !searchQuery || t.text.toLowerCase().includes(searchQuery.toLowerCase());

  const visiblePending = allPending.filter(matchesSearch);
  const visibleCompleted = allCompleted.filter(matchesSearch);

  pendingEmpty.classList.toggle("hidden", visiblePending.length > 0);
  completedEmpty.classList.toggle("hidden", visibleCompleted.length > 0);

  visiblePending.forEach((task) => pendingList.appendChild(createTaskElement(task)));
  visibleCompleted.forEach((task) => completedList.appendChild(createTaskElement(task)));
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = taskInput.value.trim();

  if (!text) {
    formError.textContent = "Please enter a task description.";
    return;
  }

  formError.textContent = "";
  tasks.unshift({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    text,
    priority: prioritySelect.value,
    completed: false,
    createdAt: new Date().toISOString(),
    completedAt: null,
  });

  taskInput.value = "";
  saveTasks();
  render();
});

searchInput.addEventListener("input", () => {
  searchQuery = searchInput.value.trim();
  render();
});

clearCompletedBtn.addEventListener("click", () => {
  tasks = tasks.filter((t) => !t.completed);
  saveTasks();
  render();
});

render();
