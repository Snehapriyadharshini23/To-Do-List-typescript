// --- Helpers ---
function escapeHtml(str) {
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
function isTask(obj) {
    return (obj &&
        typeof obj === "object" &&
        typeof obj.id === "number" &&
        typeof obj.text === "string" &&
        typeof obj.deadline === "string" &&
        typeof obj.completed === "boolean");
}
function loadTasks() {
    var raw = localStorage.getItem("tasks");
    if (!raw)
        return [];
    try {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
            return parsed.filter(isTask);
        }
    }
    catch (e) {
        console.warn("Failed to parse tasks:", e);
    }
    return [];
}
function saveTasks() {
    localStorage.setItem("tasks", JSON.stringify(tasks));
}
function getById(id) {
    var el = document.getElementById(id);
    if (!el)
        throw new Error("Element with id \"".concat(id, "\" not found."));
    return el;
}
function toArray(nodeList) {
    return Array.prototype.slice.call(nodeList);
}
// --- DOM elements (typed) ---
var menuButtons = toArray(document.querySelectorAll(".menu button"));
var sections = toArray(document.querySelectorAll(".content-section"));
var taskForm = getById("task-form");
var taskInput = getById("task-input");
var deadlineInput = getById("deadline-input");
var pendingList = getById("pending-list");
var completedList = getById("completed-list");
var deleteList = getById("delete-list");
// --- State ---
var tasks = loadTasks();
renderAll();
// --- Navigation ---
menuButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
        sections.forEach(function (sec) { return sec.classList.remove("active"); });
        var sectionId = btn.dataset.section;
        if (sectionId) {
            var target = document.getElementById(sectionId);
            if (target)
                target.classList.add("active");
        }
    });
});
// --- Add Task ---
taskForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var text = taskInput.value.trim();
    var deadline = deadlineInput.value;
    if (!text || !deadline)
        return;
    // Validate deadline
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var deadlineDate = new Date(deadline);
    if (isNaN(deadlineDate.getTime())) {
        alert("Invalid deadline date.");
        return;
    }
    if (deadlineDate < today) {
        alert("Deadline cannot be in the past!");
        return;
    }
    // Prevent duplicates
    var duplicate = tasks.some(function (t) { return t.text.toLowerCase() === text.toLowerCase() && t.deadline === deadline; });
    if (duplicate) {
        alert("This task already exists!");
        return;
    }
    var task = {
        id: Date.now(),
        text: text,
        deadline: deadline,
        completed: false
    };
    tasks.push(task);
    saveTasks();
    renderAll();
    taskInput.value = "";
    deadlineInput.value = "";
});
// --- Render functions ---
function renderAll() {
    renderPending();
    renderCompleted();
    renderDelete();
}
function renderPending() {
    pendingList.innerHTML = "";
    var pendingTasks = tasks
        .filter(function (t) { return !t.completed; })
        .sort(function (a, b) {
        return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
    });
    pendingTasks.forEach(function (task) {
        var li = document.createElement("li");
        li.innerHTML = "\n      <span>".concat(escapeHtml(task.text), "</span>\n      <small>\u23F3 ").concat(escapeHtml(task.deadline), "</small>\n      <button class=\"task-btn complete-btn\">Done</button>\n    ");
        var completeBtn = li.querySelector(".complete-btn");
        if (completeBtn) {
            completeBtn.addEventListener("click", function () {
                // find by ID safely
                for (var i = 0; i < tasks.length; i++) {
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
function renderCompleted() {
    completedList.innerHTML = "";
    var completedTasks = tasks.filter(function (t) { return t.completed; });
    completedTasks.forEach(function (task) {
        var li = document.createElement("li");
        li.innerHTML = "\n      <span>".concat(escapeHtml(task.text), "</span>\n      <small>\u2714\uFE0F ").concat(escapeHtml(task.deadline), "</small>\n    ");
        completedList.appendChild(li);
    });
}
function renderDelete() {
    deleteList.innerHTML = "";
    tasks.forEach(function (task) {
        var li = document.createElement("li");
        li.innerHTML = "\n      <span>".concat(escapeHtml(task.text), "</span>\n      <small>").concat(escapeHtml(task.deadline), "</small>\n      <button class=\"task-btn delete-btn\">Delete</button>\n    ");
        var delBtn = li.querySelector(".delete-btn");
        if (delBtn) {
            delBtn.addEventListener("click", function () {
                tasks = tasks.filter(function (t) { return t.id !== task.id; });
                saveTasks();
                renderAll();
            });
        }
        deleteList.appendChild(li);
    });
}
