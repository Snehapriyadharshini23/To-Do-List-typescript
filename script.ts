// --- Types ---
interface Task {
  id: number;
  text: string;
  deadline: string; // stored as "YYYY-MM-DD" from <input type="date">
  completed: boolean;
}

// --- Helpers ---
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function isTask(obj: any): obj is Task {
  return (
    obj &&
    typeof obj === "object" &&
    typeof obj.id === "number" &&
    typeof obj.text === "string" &&
    typeof obj.deadline === "string" &&
    typeof obj.completed === "boolean"
  );
}

function loadTasks(): Task[] {
  const raw = localStorage.getItem("tasks");
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter(isTask);
    }
  } catch (e) {
    console.warn("Failed to parse tasks:", e);
  }
  return [];
}

function saveTasks(): void {
  localStorage.setItem("tasks", JSON.stringify(tasks));
}

function getById<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Element with id "${id}" not found.`);
  return el as T;
}

function toArray<T extends Element>(nodeList: NodeListOf<T>): T[] {
  return Array.prototype.slice.call(nodeList);
}

// --- DOM elements (typed) ---
const menuButtons: HTMLButtonElement[] = toArray(
  document.querySelectorAll<HTMLButtonElement>(".menu button")
);

const sections: HTMLElement[] = toArray(
  document.querySelectorAll<HTMLElement>(".content-section")
);

const taskForm = getById<HTMLFormElement>("task-form");
const taskInput = getById<HTMLInputElement>("task-input");
const deadlineInput = getById<HTMLInputElement>("deadline-input");
const pendingList = getById<HTMLUListElement>("pending-list");
const completedList = getById<HTMLUListElement>("completed-list");
const deleteList = getById<HTMLUListElement>("delete-list");

// --- State ---
let tasks: Task[] = loadTasks();
renderAll();

// --- Navigation ---
menuButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    sections.forEach(sec => sec.classList.remove("active"));
    const sectionId = btn.dataset.section;
    if (sectionId) {
      const target = document.getElementById(sectionId);
      if (target) target.classList.add("active");
    }
  });
});

// --- Add Task ---
taskForm.addEventListener("submit", (e: Event) => {
  e.preventDefault();

  const text = taskInput.value.trim();
  const deadline = deadlineInput.value;

  if (!text || !deadline) return;

  // Validate deadline
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const deadlineDate = new Date(deadline);

  if (isNaN(deadlineDate.getTime())) {
    alert("Invalid deadline date.");
    return;
  }
  if (deadlineDate < today) {
    alert("Deadline cannot be in the past!");
    return;
  }

  // Prevent duplicates
  const duplicate = tasks.some(
    t => t.text.toLowerCase() === text.toLowerCase() && t.deadline === deadline
  );
  if (duplicate) {
    alert("This task already exists!");
    return;
  }

  const task: Task = {
    id: Date.now(),
    text,
    deadline,
    completed: false
  };

  tasks.push(task);
  saveTasks();
  renderAll();

  taskInput.value = "";
  deadlineInput.value = "";
});

// --- Render functions ---
function renderAll(): void {
  renderPending();
  renderCompleted();
  renderDelete();
}

function renderPending(): void {
  pendingList.innerHTML = "";

  const pendingTasks = tasks
    .filter(t => !t.completed)
    .sort(
      (a, b) =>
        new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
    );

  pendingTasks.forEach(task => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span>${escapeHtml(task.text)}</span>
      <small>⏳ ${escapeHtml(task.deadline)}</small>
      <button class="task-btn complete-btn">Done</button>
    `;
    const completeBtn = li.querySelector(".complete-btn") as HTMLButtonElement | null;
    if (completeBtn) {
      completeBtn.addEventListener("click", () => {
        // find by ID safely
        for (let i = 0; i < tasks.length; i++) {
          if (tasks[i].id === task.id) {
            tasks[i].completed = true;
            break;
          }
        }
        saveTasks();
        renderAll();
      });
    }
    pendingList.appendChild(li);
  });
}

function renderCompleted(): void {
  completedList.innerHTML = "";
  const completedTasks = tasks.filter(t => t.completed);
  completedTasks.forEach(task => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span>${escapeHtml(task.text)}</span>
      <small>✔️ ${escapeHtml(task.deadline)}</small>
    `;
    completedList.appendChild(li);
  });
}

function renderDelete(): void {
  deleteList.innerHTML = "";

  tasks.forEach(task => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span>${escapeHtml(task.text)}</span>
      <small>${escapeHtml(task.deadline)}</small>
      <button class="task-btn delete-btn">Delete</button>
    `;
    const delBtn = li.querySelector(".delete-btn") as HTMLButtonElement | null;
    if (delBtn) {
      delBtn.addEventListener("click", () => {
        tasks = tasks.filter(t => t.id !== task.id);
        saveTasks();
        renderAll();
      });
    }
    deleteList.appendChild(li);
  });
}