const STORAGE_KEY = "dailytasks.tasks.v1";

const taskForm = document.querySelector("#task-form");
const taskInput = document.querySelector("#task-input");
const taskList = document.querySelector("#task-list");
const emptyState = document.querySelector("#empty-state");
const remainingCount = document.querySelector("#remaining-count");
const totalCount = document.querySelector("#total-count");
const formMessage = document.querySelector("#form-message");

let tasks = loadTasks();

function loadTasks() {
  try {
    const savedTasks = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]"
    );

    if (!Array.isArray(savedTasks)) return [];

    return savedTasks.filter((task) =>
      task &&
      typeof task.id === "string" &&
      typeof task.title === "string" &&
      typeof task.completed === "boolean"
    );
  } catch {
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(tasks)
    );
  } catch {
    formMessage.textContent =
      "ذخیره‌سازی در مرورگر در دسترس نیست.";
  }
}

function createTask(title) {
  return {
    id: makeId(),
    title,
    completed: false
  };
}

function makeId() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function toPersianNumber(value) {
  return new Intl.NumberFormat("fa-IR").format(value);
}

function renderTasks() {
  taskList.replaceChildren();

  for (const task of tasks) {
    const item = document.createElement("li");

    item.className = `task-item${
      task.completed ? " is-completed" : ""
    }`;

    const checkbox = document.createElement("input");

    checkbox.className = "task-check";
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute(
      "aria-label",
      `انجام شد: ${task.title}`
    );

    checkbox.addEventListener("change", () => {
      toggleTask(task.id);
    });

    const title = document.createElement("span");

    title.className = "task-text";
    title.textContent = task.title;

    const deleteButton = document.createElement("button");

    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "×";
    deleteButton.setAttribute(
      "aria-label",
      `حذف کار: ${task.title}`
    );

    deleteButton.addEventListener("click", () => {
      deleteTask(task.id);
    });

    item.append(checkbox, title, deleteButton);
    taskList.append(item);
  }

  const remaining = tasks.filter(
    (task) => !task.completed
  ).length;

  remainingCount.textContent = toPersianNumber(remaining);

  totalCount.textContent =
    `${toPersianNumber(tasks.length)} کار`;

  emptyState.hidden = tasks.length > 0;
}

function addTask(title) {
  tasks.unshift(createTask(title));

  saveTasks();
  renderTasks();
}

function toggleTask(taskId) {
  tasks = tasks.map((task) =>
    task.id === taskId
      ? { ...task, completed: !task.completed }
      : task
  );

  saveTasks();
  renderTasks();
}

function deleteTask(taskId) {
  tasks = tasks.filter(
    (task) => task.id !== taskId
  );

  saveTasks();
  renderTasks();
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const title = taskInput.value.trim();

  if (!title) {
    formMessage.textContent =
      "لطفاً عنوان کار را وارد کن.";

    taskInput.focus();
    return;
  }

  formMessage.textContent = "";

  addTask(title);

  taskInput.value = "";
  taskInput.focus();
});

taskInput.addEventListener("input", () => {
  if (formMessage.textContent) {
    formMessage.textContent = "";
  }
});

renderTasks();
 // --- Theme Logic ---
const themeToggleBtn = document.getElementById("theme-toggle");
const rootElement = document.documentElement;

// Check saved preference or system preference
function getPreferredTheme() {
    const savedTheme = localStorage.getItem("dailytasks.theme");
    if (savedTheme) return savedTheme;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function setTheme(theme) {
    rootElement.setAttribute("data-theme", theme);
    localStorage.setItem("dailytasks.theme", theme);
    themeToggleBtn.textContent = theme === "dark" ? "☀️" : "🌙";
}

// Initialize theme
setTheme(getPreferredTheme());

// Toggle Event
themeToggleBtn.addEventListener("click", () => {
    const currentTheme = rootElement.getAttribute("data-theme");
    const newTheme = currentTheme === "dark" ? "light" : "dark";
    setTheme(newTheme);
});

// Listen for system changes
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
    if (!localStorage.getItem("dailytasks.theme")) {
        setTheme(e.matches ? "dark" : "light");
    }
});
