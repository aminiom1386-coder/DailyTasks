(() => {
  "use strict";

  const STORAGE_KEY = "dailytasks.tasks.v1";
  const THEME_KEY = "dailytasks.theme";
  const MAX_TITLE_LENGTH = 120;

  const elements = {
    taskForm: document.querySelector("#task-form"),
    taskInput: document.querySelector("#task-input"),
    prioritySelect: document.querySelector("#priority-select"),
    taskList: document.querySelector("#task-list"),
    emptyState: document.querySelector("#empty-state"),
    noResults: document.querySelector("#no-results"),
    remainingCount: document.querySelector("#remaining-count"),
    totalCount: document.querySelector("#total-count"),
    completedCount: document.querySelector("#completed-count"),
    visibleCount: document.querySelector("#visible-count"),
    formMessage: document.querySelector("#form-message"),
    searchInput: document.querySelector("#search-input"),
    filterButtons: [...document.querySelectorAll("[data-filter]")],
    clearCompleted: document.querySelector("#clear-completed"),
    themeToggle: document.querySelector("#theme-toggle"),
    themeColor: document.querySelector('meta[name="theme-color"]'),
    editModal: document.querySelector("#edit-modal"),
    editForm: document.querySelector("#edit-form"),
    editInput: document.querySelector("#edit-input"),
    editPriority: document.querySelector("#edit-priority"),
    cancelEdit: document.querySelector("#cancel-edit")
  };

  const requiredElements = [
    "taskForm", "taskInput", "prioritySelect", "taskList", "emptyState",
    "noResults", "remainingCount", "totalCount", "completedCount",
    "visibleCount", "formMessage", "searchInput", "clearCompleted",
    "themeToggle", "editModal", "editForm", "editInput", "editPriority",
    "cancelEdit"
  ];

  const missingElements = requiredElements.filter((key) => !elements[key]);
  if (missingElements.length) {
    console.error("DailyTasks could not start. Missing HTML elements:", missingElements);
    return;
  }

  const priorityLabels = {
    high: "زیاد",
    medium: "متوسط",
    low: "کم"
  };

  let tasks = loadTasks();
  let currentFilter = "all";
  let editingTaskId = null;
  let hasSavedThemePreference = false;

  function safeStorageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (error) {
      console.warn("DailyTasks could not read browser storage:", error);
      return null;
    }
  }

  function safeStorageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch (error) {
      console.warn("DailyTasks could not write browser storage:", error);
      return false;
    }
  }

  function loadTasks() {
    let savedValue;

    try {
      savedValue = window.localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      console.warn("DailyTasks could not access saved tasks:", error);
      return [];
    }

    if (!savedValue) return [];

    try {
      const parsed = JSON.parse(savedValue);
      if (!Array.isArray(parsed)) return [];

      return parsed
        .filter((task) =>
          task &&
          typeof task.id === "string" &&
          typeof task.title === "string" &&
          typeof task.completed === "boolean"
        )
        .map((task) => ({
          id: task.id,
          title: task.title.slice(0, MAX_TITLE_LENGTH),
          completed: task.completed,
          priority: isValidPriority(task.priority) ? task.priority : "medium",
          createdAt: isValidDate(task.createdAt) ? task.createdAt : null,
          updatedAt: isValidDate(task.updatedAt) ? task.updatedAt : null
        }));
    } catch (error) {
      console.warn("DailyTasks found invalid saved task data:", error);
      return [];
    }
  }

  function saveTasks() {
    const saved = safeStorageSet(STORAGE_KEY, JSON.stringify(tasks));
    if (!saved) {
      showMessage("ذخیره‌سازی در مرورگر در دسترس نیست؛ تغییرات ممکن است پس از بستن صفحه از بین بروند.");
    }
    return saved;
  }

  function isValidPriority(priority) {
    return Object.prototype.hasOwnProperty.call(priorityLabels, priority);
  }

  function isValidDate(value) {
    return typeof value === "string" && Number.isFinite(Date.parse(value));
  }

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function toPersianNumber(value) {
    return new Intl.NumberFormat("fa-IR").format(value);
  }

  function showMessage(message = "") {
    elements.formMessage.textContent = message;
  }

  function createTask(title, priority) {
    const now = new Date().toISOString();
    return {
      id: makeId(),
      title,
      completed: false,
      priority: isValidPriority(priority) ? priority : "medium",
      createdAt: now,
      updatedAt: now
    };
  }

  function addTask(title, priority) {
    tasks.unshift(createTask(title, priority));
    currentFilter = "all";
    elements.searchInput.value = "";
    saveTasks();
    renderTasks();
  }

  function toggleTask(taskId) {
    const now = new Date().toISOString();
    tasks = tasks.map((task) => task.id === taskId
      ? { ...task, completed: !task.completed, updatedAt: now }
      : task
    );
    saveTasks();
    renderTasks();
  }

  function deleteTask(taskId) {
    tasks = tasks.filter((task) => task.id !== taskId);
    saveTasks();
    renderTasks();
  }

  function updateTask(taskId, title, priority) {
    const now = new Date().toISOString();
    tasks = tasks.map((task) => task.id === taskId
      ? { ...task, title, priority, updatedAt: now }
      : task
    );
    saveTasks();
    renderTasks();
  }

  function clearCompletedTasks() {
    const completedCount = tasks.filter((task) => task.completed).length;
    if (!completedCount) return;

    const accepted = window.confirm(`تعداد ${toPersianNumber(completedCount)} کار انجام‌شده حذف شود؟`);
    if (!accepted) return;

    tasks = tasks.filter((task) => !task.completed);
    saveTasks();
    renderTasks();
    showMessage("کارهای انجام‌شده پاک شدند.");
  }

  function getVisibleTasks() {
    const query = elements.searchInput.value.trim().toLocaleLowerCase("fa");

    return tasks.filter((task) => {
      const matchesSearch = !query || task.title.toLocaleLowerCase("fa").includes(query);
      const matchesFilter = currentFilter === "all" ||
        (currentFilter === "active" && !task.completed) ||
        (currentFilter === "completed" && task.completed);

      return matchesSearch && matchesFilter;
    });
  }

  function formatTaskDate(value) {
    if (!isValidDate(value)) return "";

    try {
      return new Intl.DateTimeFormat("fa-IR", {
        year: "numeric",
        month: "short",
        day: "numeric"
      }).format(new Date(value));
    } catch {
      return "";
    }
  }

  function createActionButton(className, label, text, onClick) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = text;
    button.setAttribute("aria-label", label);
    button.title = label;
    button.addEventListener("click", onClick);
    return button;
  }

  function createTaskElement(task) {
    const item = document.createElement("li");
    item.className = `task-item${task.completed ? " is-completed" : ""}`;
    item.dataset.priority = task.priority;

    const checkbox = document.createElement("input");
    checkbox.className = "task-check";
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", `انجام شد: ${task.title}`);
    checkbox.addEventListener("change", () => toggleTask(task.id));

    const content = document.createElement("div");
    content.className = "task-content";

    const title = document.createElement("span");
    title.className = "task-text";
    title.textContent = task.title;

    const meta = document.createElement("div");
    meta.className = "task-meta";

    const priority = document.createElement("span");
    priority.className = `prio-badge ${task.priority}`;
    priority.textContent = `اولویت ${priorityLabels[task.priority]}`;
    meta.append(priority);

    const dateText = formatTaskDate(task.createdAt);
    if (dateText) {
      const date = document.createElement("span");
      date.textContent = `ثبت‌شده در ${dateText}`;
      meta.append(date);
    }

    content.append(title, meta);

    const actions = document.createElement("div");
    actions.className = "task-actions";
    actions.append(
      createActionButton("edit-button", `ویرایش کار: ${task.title}`, "✎", () => openEditDialog(task.id)),
      createActionButton("delete-button", `حذف کار: ${task.title}`, "×", () => deleteTask(task.id))
    );

    item.append(checkbox, content, actions);
    return item;
  }

  function renderTasks() {
    const visibleTasks = getVisibleTasks();
    const completed = tasks.filter((task) => task.completed).length;
    const remaining = tasks.length - completed;

    elements.taskList.replaceChildren();
    visibleTasks.forEach((task) => elements.taskList.append(createTaskElement(task)));

    elements.remainingCount.textContent = toPersianNumber(remaining);
    elements.totalCount.textContent = toPersianNumber(tasks.length);
    elements.completedCount.textContent = toPersianNumber(completed);
    elements.visibleCount.textContent = `${toPersianNumber(visibleTasks.length)} کار`;

    elements.emptyState.hidden = tasks.length !== 0;
    elements.noResults.hidden = tasks.length === 0 || visibleTasks.length !== 0;
    elements.clearCompleted.disabled = completed === 0;

    elements.filterButtons.forEach((button) => {
      const isActive = button.dataset.filter === currentFilter;
      button.classList.toggle("active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });
  }

  function openEditDialog(taskId) {
    const task = tasks.find((item) => item.id === taskId);
    if (!task) return;

    editingTaskId = taskId;
    elements.editInput.value = task.title;
    elements.editPriority.value = task.priority;

    if (typeof elements.editModal.showModal === "function") {
      elements.editModal.showModal();
      elements.editInput.focus();
      elements.editInput.select();
    } else {
      showMessage("مرورگر شما از پنجره ویرایش پشتیبانی نمی‌کند.");
    }
  }

  function closeEditDialog() {
    editingTaskId = null;
    if (elements.editModal.open) elements.editModal.close();
  }

  function initializeTheme() {
    const savedTheme = safeStorageGet(THEME_KEY);
    const validSavedTheme = savedTheme === "light" || savedTheme === "dark";
    hasSavedThemePreference = validSavedTheme;
    const prefersDark = typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;

    applyTheme(validSavedTheme ? savedTheme : (prefersDark ? "dark" : "light"), false);

    if (typeof window.matchMedia === "function") {
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      const handleSystemThemeChange = (event) => {
        if (!hasSavedThemePreference) applyTheme(event.matches ? "dark" : "light", false);
      };

      if (typeof mediaQuery.addEventListener === "function") {
        mediaQuery.addEventListener("change", handleSystemThemeChange);
      } else if (typeof mediaQuery.addListener === "function") {
        mediaQuery.addListener(handleSystemThemeChange);
      }
    }
  }

  function applyTheme(theme, persist = true) {
    const safeTheme = theme === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = safeTheme;
    elements.themeToggle.innerHTML = safeTheme === "dark" ? "<span aria-hidden=\"true\">☀️</span>" : "<span aria-hidden=\"true\">🌙</span>";
    elements.themeToggle.setAttribute(
      "aria-label",
      safeTheme === "dark" ? "فعال‌کردن حالت روشن" : "فعال‌کردن حالت تاریک"
    );
    if (elements.themeColor) {
      elements.themeColor.setAttribute("content", safeTheme === "dark" ? "#10131d" : "#f5f7fb");
    }
    if (persist) {
      hasSavedThemePreference = true;
      safeStorageSet(THEME_KEY, safeTheme);
    }
  }

  elements.taskForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const title = elements.taskInput.value.trim();
    const priority = elements.prioritySelect.value;

    if (!title) {
      showMessage("لطفاً عنوان کار را وارد کن.");
      elements.taskInput.focus();
      return;
    }

    if (title.length > MAX_TITLE_LENGTH) {
      showMessage(`عنوان کار نباید بیشتر از ${toPersianNumber(MAX_TITLE_LENGTH)} نویسه باشد.`);
      elements.taskInput.focus();
      return;
    }

    showMessage("");
    addTask(title, priority);
    elements.taskInput.value = "";
    elements.prioritySelect.value = "medium";
    elements.taskInput.focus();
  });

  elements.taskInput.addEventListener("input", () => showMessage(""));

  elements.searchInput.addEventListener("input", renderTasks);

  elements.filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      currentFilter = button.dataset.filter;
      renderTasks();
    });
  });

  elements.clearCompleted.addEventListener("click", clearCompletedTasks);

  elements.themeToggle.addEventListener("click", () => {
    const currentTheme = document.documentElement.dataset.theme;
    applyTheme(currentTheme === "dark" ? "light" : "dark");
  });

  elements.editForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const title = elements.editInput.value.trim();
    const priority = elements.editPriority.value;

    if (!title) {
      elements.editInput.focus();
      return;
    }

    if (title.length > MAX_TITLE_LENGTH || !editingTaskId) return;

    updateTask(editingTaskId, title, isValidPriority(priority) ? priority : "medium");
    closeEditDialog();
    showMessage("تغییرات کار ذخیره شد.");
  });

  elements.cancelEdit.addEventListener("click", closeEditDialog);

  elements.editModal.addEventListener("click", (event) => {
    if (event.target === elements.editModal) closeEditDialog();
  });

  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY) {
      tasks = loadTasks();
      renderTasks();
    }
    if (event.key === THEME_KEY) {
      hasSavedThemePreference = event.newValue === "light" || event.newValue === "dark";
      if (hasSavedThemePreference) {
        applyTheme(event.newValue, false);
      } else {
        const prefersDark = typeof window.matchMedia === "function" &&
          window.matchMedia("(prefers-color-scheme: dark)").matches;
        applyTheme(prefersDark ? "dark" : "light", false);
      }
    }
  });

  initializeTheme();
  renderTasks();
})();
