/* ============================================================
   Habit Tracker — vanilla JS, localStorage
   Data model:
     habit = { id, name, emoji, color, createdAt, history: { "YYYY-MM-DD": true } }
   ============================================================ */

"use strict";

const STORAGE_KEY = "habit-tracker.v1";

// AI backend. Nếu backend chạy port khác thì đổi ở đây.
const API_BASE_URL = "https://habit-tracker-server-itfs.onrender.com";

const EMOJIS = ["💧", "🏃", "📖", "🚭", "😴", "🇬🇧", "🧘", "🥗", "💪", "🎯", "🧠", "✍️"];
const COLORS = ["#6c8cff", "#34d399", "#fbbf24", "#f87171", "#a78bfa", "#22d3ee", "#fb923c", "#f472b6"];

/* ---------- State ---------- */
let habits = load();
let editingId = null;
let formEmoji = EMOJIS[0];
let formColor = COLORS[0];

/* ---------- Date helpers ---------- */
function toKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function todayKey() {
  return toKey(new Date());
}

function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function startOfWeek(date) {
  const d = new Date(date);
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day);
  d.setHours(0, 0, 0, 0);
  return d;
}

/* ---------- Persistence ---------- */
function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedDemo();

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
}

function seedDemo() {
  return [
    { name: "Uống 2 lít nước mỗi ngày", emoji: "💧", color: "#22d3ee" },
    { name: "Đọc sách 10 phút", emoji: "📖", color: "#fbbf24" },
  ].map((h, i) => ({
    id: `seed-${i}-${Date.now()}`,
    name: h.name,
    emoji: h.emoji,
    color: h.color,
    createdAt: toKey(addDays(new Date(), -10)),
    history: {},
  }));
}

/* ---------- Stats ---------- */
function isDone(habit, key) {
  return !!habit.history[key];
}

function currentStreak(habit) {
  let streak = 0;
  let cursor = new Date();

  if (!isDone(habit, toKey(cursor))) {
    cursor = addDays(cursor, -1);
  }

  while (isDone(habit, toKey(cursor))) {
    streak++;
    cursor = addDays(cursor, -1);
  }

  return streak;
}

function bestStreak(habit) {
  const keys = Object.keys(habit.history)
    .filter((k) => habit.history[k])
    .sort();

  if (keys.length === 0) return 0;

  let best = 1;
  let run = 1;

  for (let i = 1; i < keys.length; i++) {
    const prev = new Date(keys[i - 1]);
    const cur = new Date(keys[i]);
    const diff = Math.round((cur - prev) / 86400000);

    run = diff === 1 ? run + 1 : 1;
    if (run > best) best = run;
  }

  return best;
}

function completionRate(habit, days) {
  let done = 0;

  for (let i = 0; i < days; i++) {
    if (isDone(habit, toKey(addDays(new Date(), -i)))) {
      done++;
    }
  }

  return Math.round((done / days) * 100);
}

function totalDone(habit) {
  return Object.values(habit.history).filter(Boolean).length;
}

/* ---------- DOM ---------- */
const els = {
  habitList: document.getElementById("habitList"),
  emptyState: document.getElementById("emptyState"),
  statsRow: document.getElementById("statsRow"),
  todayPill: document.getElementById("todayPill"),
  todayProgressText: document.getElementById("todayProgressText"),
};

const habitModal = document.getElementById("habitModal");
const habitForm = document.getElementById("habitForm");
const habitNameInput = document.getElementById("habitName");
const emojiPicker = document.getElementById("emojiPicker");
const colorPicker = document.getElementById("colorPicker");
const modalTitle = document.getElementById("modalTitle");

const detailModal = document.getElementById("detailModal");
const detailTitle = document.getElementById("detailTitle");
const detailBody = document.getElementById("detailBody");

const aiModal = document.getElementById("aiModal");
const aiGoalInput = document.getElementById("aiGoal");
const aiExamples = document.getElementById("aiExamples");
const aiRunBtn = document.getElementById("aiRunBtn");
const aiError = document.getElementById("aiError");
const aiResults = document.getElementById("aiResults");

const DOW_VI = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const MONTHS_VI = [
  "Tháng 1",
  "Tháng 2",
  "Tháng 3",
  "Tháng 4",
  "Tháng 5",
  "Tháng 6",
  "Tháng 7",
  "Tháng 8",
  "Tháng 9",
  "Tháng 10",
  "Tháng 11",
  "Tháng 12",
];

const AI_EXAMPLES = ["Sống khỏe hơn", "Tập trung học tập", "Giảm stress", "Ngủ ngon hơn"];

let detailHabitId = null;
let detailMonth = null;
let aiAdded = new Set();
let aiLastResults = [];

/* ---------- Rendering ---------- */
function renderTodayPill() {
  const now = new Date();
  els.todayPill.textContent = `${DOW_VI[now.getDay()]}, ${now.getDate()} ${MONTHS_VI[now.getMonth()]}`;
}

function renderStats() {
  const tKey = todayKey();
  const doneToday = habits.filter((h) => isDone(h, tKey)).length;
  const total = habits.length;

  const avgWeek = total
    ? Math.round(habits.reduce((sum, h) => sum + completionRate(h, 7), 0) / total)
    : 0;

  const longest = total ? Math.max(...habits.map(currentStreak)) : 0;

  const cards = [
    { value: `${doneToday}/${total}`, label: "Hoàn thành hôm nay" },
    { value: `${avgWeek}%`, label: "Trung bình tuần" },
    { value: `🔥 ${longest}`, label: "Streak dài nhất" },
    { value: total, label: "Tổng thói quen" },
  ];

  els.statsRow.innerHTML = cards
    .map(
      (c) => `
        <div class="stat-card">
          <div class="stat-value">${c.value}</div>
          <div class="stat-label">${c.label}</div>
        </div>
      `
    )
    .join("");
}

function weekDots(habit) {
  const start = startOfWeek(new Date());
  const tKey = todayKey();
  let html = "";

  for (let i = 0; i < 7; i++) {
    const d = addDays(start, i);
    const key = toKey(d);
    const cls = ["week-dot"];

    if (isDone(habit, key)) cls.push("done");
    if (key === tKey) cls.push("today");

    html += `<div class="${cls.join(" ")}" title="${key}"></div>`;
  }

  return `<div class="week-dots">${html}</div>`;
}

function renderHabits() {
  const tKey = todayKey();

  if (habits.length === 0) {
    els.habitList.innerHTML = "";
    els.emptyState.hidden = false;
    els.todayProgressText.textContent = "";
    return;
  }

  els.emptyState.hidden = true;

  const doneToday = habits.filter((h) => isDone(h, tKey)).length;
  els.todayProgressText.textContent = `${doneToday}/${habits.length} hoàn thành`;

  els.habitList.innerHTML = habits
    .map((h) => {
      const streak = currentStreak(h);
      const checked = isDone(h, tKey);
      const streakText = streak > 0 ? `🔥 ${streak} ngày liên tiếp` : "Chưa có streak";

      return `
        <div class="habit-card" style="--habit-color:${escapeAttr(h.color)}">
          <div class="habit-emoji">${escapeHtml(h.emoji)}</div>

          <div class="habit-info" data-detail="${escapeAttr(h.id)}">
            <div class="habit-name">${escapeHtml(h.name)}</div>
            <div class="habit-meta">
              <span class="streak-badge">${streakText}</span>
              <span>·</span>
              <span>${completionRate(h, 7)}% tuần này</span>
              ${weekDots(h)}
            </div>
          </div>

          <div class="habit-actions">
            <button class="done-btn ${checked ? "checked" : ""}" data-toggle="${escapeAttr(h.id)}">
              ${checked ? "✓ Done" : "Done"}
            </button>
          </div>
        </div>
      `;
    })
    .join("");
}

function render() {
  renderTodayPill();
  renderStats();
  renderHabits();
}

/* ---------- Habit actions ---------- */
function toggleToday(id) {
  const h = habits.find((x) => x.id === id);
  if (!h) return;

  const key = todayKey();

  if (h.history[key]) {
    delete h.history[key];
  } else {
    h.history[key] = true;
  }

  save();
  render();
}

function toggleDay(habit, key) {
  if (key > todayKey()) return;

  if (habit.history[key]) {
    delete habit.history[key];
  } else {
    habit.history[key] = true;
  }

  save();
}

function deleteHabit(id) {
  habits = habits.filter((h) => h.id !== id);
  save();
  render();
}

/* ---------- Add / Edit modal ---------- */
function buildPickers() {
  emojiPicker.innerHTML = EMOJIS.map(
    (e) => `<button type="button" class="emoji-opt" data-emoji="${escapeAttr(e)}">${escapeHtml(e)}</button>`
  ).join("");

  colorPicker.innerHTML = COLORS.map(
    (c) =>
      `<button type="button" class="color-opt" data-color="${escapeAttr(c)}" style="background:${escapeAttr(c)};color:${escapeAttr(c)}"></button>`
  ).join("");
}

function syncPickerSelection() {
  emojiPicker.querySelectorAll(".emoji-opt").forEach((btn) => {
    btn.classList.toggle("selected", btn.dataset.emoji === formEmoji);
  });

  colorPicker.querySelectorAll(".color-opt").forEach((btn) => {
    btn.classList.toggle("selected", btn.dataset.color === formColor);
  });
}

function openModal(habit = null) {
  editingId = habit ? habit.id : null;

  modalTitle.textContent = habit ? "Sửa thói quen" : "Thêm thói quen";
  habitNameInput.value = habit ? habit.name : "";

  formEmoji = habit ? habit.emoji : EMOJIS[0];
  formColor = habit ? habit.color : COLORS[0];

  syncPickerSelection();

  habitModal.hidden = false;
  setTimeout(() => habitNameInput.focus(), 50);
}

function closeModal() {
  habitModal.hidden = true;
}

habitForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const name = habitNameInput.value.trim();
  if (!name) return;

  if (editingId) {
    const h = habits.find((x) => x.id === editingId);

    if (h) {
      h.name = name;
      h.emoji = formEmoji;
      h.color = formColor;
    }
  } else {
    habits.push({
      id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      emoji: formEmoji,
      color: formColor,
      createdAt: todayKey(),
      history: {},
    });
  }

  save();
  render();
  closeModal();
});

emojiPicker.addEventListener("click", (e) => {
  const btn = e.target.closest(".emoji-opt");
  if (!btn) return;

  formEmoji = btn.dataset.emoji;
  syncPickerSelection();
});

colorPicker.addEventListener("click", (e) => {
  const btn = e.target.closest(".color-opt");
  if (!btn) return;

  formColor = btn.dataset.color;
  syncPickerSelection();
});

/* ---------- Detail modal ---------- */
function openDetail(id) {
  detailHabitId = id;
  detailMonth = new Date();
  detailMonth.setDate(1);

  renderDetail();
  detailModal.hidden = false;
}

function closeDetail() {
  detailModal.hidden = true;
  detailHabitId = null;
}

function renderCalendar(habit) {
  const year = detailMonth.getFullYear();
  const month = detailMonth.getMonth();
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leading = (first.getDay() + 6) % 7;
  const tKey = todayKey();

  const labels = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"]
    .map((label) => `<div class="cal-label">${label}</div>`)
    .join("");

  let cells = "";

  for (let i = 0; i < leading; i++) {
    cells += `<div class="cal-cell empty"></div>`;
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const key = toKey(new Date(year, month, d));
    const cls = ["cal-cell"];

    if (isDone(habit, key)) cls.push("done");
    if (key === tKey) cls.push("today");
    if (key > tKey) cls.push("future");

    cells += `<div class="${cls.join(" ")}" data-day="${key}">${d}</div>`;
  }

  return `
    <div class="calendar-head">
      <button class="icon-btn" data-cal-nav="-1">‹</button>
      <h4>${MONTHS_VI[month]} ${year}</h4>
      <button class="icon-btn" data-cal-nav="1">›</button>
    </div>
    <div class="calendar">${labels}${cells}</div>
  `;
}

function renderDetail() {
  const habit = habits.find((h) => h.id === detailHabitId);
  if (!habit) return;

  detailTitle.textContent = `${habit.emoji} ${habit.name}`;

  const stats = [
    { v: `🔥 ${currentStreak(habit)}`, l: "Streak hiện tại" },
    { v: `🏆 ${bestStreak(habit)}`, l: "Streak tốt nhất" },
    { v: totalDone(habit), l: "Tổng số ngày" },
    { v: `${completionRate(habit, 7)}%`, l: "Tuần này (7 ngày)" },
    { v: `${completionRate(habit, 30)}%`, l: "Tháng này (30 ngày)" },
    { v: `${completionRate(habit, 365)}%`, l: "Cả năm (365 ngày)" },
  ];

  detailBody.innerHTML = `
    <div class="detail-stats">
      ${stats
        .map(
          (s) => `
            <div class="detail-stat">
              <div class="v" style="color:${escapeAttr(habit.color)}">${s.v}</div>
              <div class="l">${s.l}</div>
            </div>
          `
        )
        .join("")}
    </div>

    <div style="--habit-color:${escapeAttr(habit.color)}">
      ${renderCalendar(habit)}
    </div>

    <div class="detail-danger">
      <button class="btn btn-ghost" data-edit="${escapeAttr(habit.id)}">✏️ Sửa</button>
      <button class="btn btn-danger" data-delete="${escapeAttr(habit.id)}">🗑️ Xóa thói quen</button>
    </div>
  `;
}

detailBody.addEventListener("click", (e) => {
  const habit = habits.find((h) => h.id === detailHabitId);
  if (!habit) return;

  const nav = e.target.closest("[data-cal-nav]");
  if (nav) {
    detailMonth.setMonth(detailMonth.getMonth() + Number(nav.dataset.calNav));
    renderDetail();
    return;
  }

  const cell = e.target.closest(".cal-cell[data-day]");
  if (cell && !cell.classList.contains("future")) {
    toggleDay(habit, cell.dataset.day);
    renderDetail();
    render();
    return;
  }

  const edit = e.target.closest("[data-edit]");
  if (edit) {
    closeDetail();
    openModal(habit);
    return;
  }

  const del = e.target.closest("[data-delete]");
  if (del) {
    if (confirm(`Xóa thói quen "${habit.name}"? Hành động này không thể hoàn tác.`)) {
      deleteHabit(habit.id);
      closeDetail();
    }
  }
});

/* ---------- AI suggest modal ---------- */
async function suggestHabits(goal, count = 5) {
  let res;

  try {
    res = await fetch(`${API_BASE_URL}/api/habits/suggest`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ goal, count }),
    });
  } catch {
    throw new Error("Không kết nối được tới server. Kiểm tra backend đã chạy và đúng địa chỉ.");
  }

  const text = await res.text();
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error("Server trả về dữ liệu không phải JSON hợp lệ.");
    }
  }

  if (!res.ok || (data && data.error)) {
    throw new Error((data && data.error) || `Server lỗi (${res.status})`);
  }

  return data;
}

function openAiModal() {
  aiGoalInput.value = "";
  aiResults.innerHTML = "";
  aiError.hidden = true;
  aiError.textContent = "";
  aiAdded = new Set();
  aiLastResults = [];

  aiExamples.innerHTML = AI_EXAMPLES.map(
    (ex) => `<button type="button" class="ai-chip" data-example="${escapeAttr(ex)}">${escapeHtml(ex)}</button>`
  ).join("");

  aiModal.hidden = false;
  setTimeout(() => aiGoalInput.focus(), 50);
}

function closeAiModal() {
  aiModal.hidden = true;
}

function renderAiResults(items) {
  aiResults.innerHTML = items
    .map((h, i) => {
      const added = aiAdded.has(h.name);

      return `
        <div class="ai-card" style="border-left-color:${escapeAttr(h.color || COLORS[i % COLORS.length])}">
          <div class="ai-card-emoji">${escapeHtml(h.emoji || "✨")}</div>

          <div class="ai-card-info">
            <div class="ai-card-name">${escapeHtml(h.name || "")}</div>
            <div class="ai-card-reason">${escapeHtml(h.reason || "")}</div>
          </div>

          <button class="btn ${added ? "ai-add-done" : "btn-ghost"}" data-ai-add="${i}" ${added ? "disabled" : ""}>
            ${added ? "✓ Đã thêm" : "+ Thêm"}
          </button>
        </div>
      `;
    })
    .join("");
}

async function runAiSuggest() {
  const goal = aiGoalInput.value.trim();
  if (!goal) return;

  aiError.hidden = true;
  aiError.textContent = "";
  aiResults.innerHTML = `
  <div class="ai-card">
    <div class="ai-card-emoji">⏳</div>
    <div class="ai-card-info">
      <div class="ai-card-name">Đang tạo gợi ý...</div>
      <div class="ai-card-reason">AI đang phân tích mục tiêu của bạn, vui lòng chờ một chút.</div>
    </div>
  </div>
`;

  aiRunBtn.disabled = true;
  aiRunBtn.textContent = "Đang gợi ý…";

  try {
    const res = await suggestHabits(goal, 5);
    aiLastResults = Array.isArray(res && res.habits) ? res.habits : [];

    if (aiLastResults.length === 0) {
      aiError.textContent = "Không có gợi ý nào. Thử mô tả mục tiêu khác.";
      aiError.hidden = false;
      return;
    }

    renderAiResults(aiLastResults);
  } catch (e) {
    aiError.textContent = e && e.message ? e.message : "Có lỗi xảy ra.";
    aiError.hidden = false;
  } finally {
    aiRunBtn.disabled = false;
    aiRunBtn.textContent = "Gợi ý cho tôi";
  }
}

function addSuggested(h) {
  if (!h || !h.name) return;

  habits.push({
    id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: h.name,
    emoji: h.emoji || EMOJIS[0],
    color: h.color || COLORS[0],
    createdAt: todayKey(),
    history: {},
  });

  save();
  render();
}

/* ---------- Global event wiring ---------- */
els.habitList.addEventListener("click", (e) => {
  const toggle = e.target.closest("[data-toggle]");
  if (toggle) {
    toggleToday(toggle.dataset.toggle);
    return;
  }

  const detail = e.target.closest("[data-detail]");
  if (detail) {
    openDetail(detail.dataset.detail);
  }
});

document.getElementById("openAddBtn").addEventListener("click", () => openModal());
document.getElementById("emptyAddBtn").addEventListener("click", () => openModal());
document.getElementById("closeModalBtn").addEventListener("click", closeModal);
document.getElementById("cancelBtn").addEventListener("click", closeModal);
document.getElementById("closeDetailBtn").addEventListener("click", closeDetail);
document.getElementById("openAiBtn").addEventListener("click", openAiModal);
document.getElementById("closeAiBtn").addEventListener("click", closeAiModal);

[habitModal, detailModal, aiModal].forEach((overlay) => {
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) {
      overlay.hidden = true;
    }
  });
});

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;

  if (!habitModal.hidden) closeModal();
  if (!detailModal.hidden) closeDetail();
  if (!aiModal.hidden) closeAiModal();
});

aiExamples.addEventListener("click", (e) => {
  const chip = e.target.closest("[data-example]");
  if (!chip) return;

  aiGoalInput.value = chip.dataset.example;
  aiGoalInput.focus();
});

aiRunBtn.addEventListener("click", runAiSuggest);

aiGoalInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    runAiSuggest();
  }
});

aiResults.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-ai-add]");
  if (!btn) return;

  const h = aiLastResults[Number(btn.dataset.aiAdd)];
  if (!h || aiAdded.has(h.name)) return;

  addSuggested(h);
  aiAdded.add(h.name);
  renderAiResults(aiLastResults);
});

/* ---------- Utils ---------- */
function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = String(value ?? "");
  return div.innerHTML;
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/"/g, "&quot;");
}

/* ---------- Init ---------- */
buildPickers();
syncPickerSelection();
save();
render();