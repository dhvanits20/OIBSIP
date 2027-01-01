const STORAGE_KEY = "oibsip_todo_tasks_v1";

const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const formError = document.getElementById("form-error");
const pendingList = document.getElementById("pending-list");
const completedList = document.getElementById("completed-list");
const pendingCount = document.getElementById("pending-count");
const completedCount = document.getElementById("completed-count");
const pendingEmpty = document.getElementById("pending-empty");
const completedEmpty = document.getElementById("completed-empty");

let tasks = loadTasks();
let editingId = null;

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
  li.dataset.id = task.id;

  if (editingId === task.id) {
    const input = document.createElement("input");
    input.type = "text";
    input.className = "edit-input";
    input.value = task.text;
    input.setAttribute("aria-label", "Edit task text");

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "task-btn btn-complete";
    saveBtn.textContent = "Save";
    saveBtn.addEventListener("click", () => {
      const updated = input.value.trim();
      if (!updated) return;
      task.text = updated;
      editingId = null;
      saveTasks();
      render();
    });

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

  const textEl = document.createElement("p");
  textEl.className = "task-text";
  textEl.textContent = task.text;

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
  editBtn.className = "task-btn btn-edit";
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
  li.append(textEl, metaEl, actions);
  return li;
}

function render() {
  pendingList.innerHTML = "";
  completedList.innerHTML = "";

  const pendingTasks = tasks.filter((t) => !t.completed);
  const completedTasks = tasks.filter((t) => t.completed);

  pendingCount.textContent = `${pendingTasks.length} pending`;
  completedCount.textContent = `${completedTasks.length} completed`;

  pendingEmpty.classList.toggle("hidden", pendingTasks.length > 0);
  completedEmpty.classList.toggle("hidden", completedTasks.length > 0);

  pendingTasks.forEach((task) => pendingList.appendChild(createTaskElement(task)));
  completedTasks.forEach((task) => completedList.appendChild(createTaskElement(task)));
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = taskInput.value.trim();

  if (!text) {
    formError.textContent = "Please enter a task description before adding.";
    return;
  }

  formError.textContent = "";
  tasks.unshift({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    text,
    completed: false,
    createdAt: new Date().toISOString(),
    completedAt: null,
  });

  taskInput.value = "";
  saveTasks();
  render();
});

render();
