const PRAYER_NAMES = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

function getTodayKey() {
  const today = new Date();
  const y = today.getFullYear();
  const m = String(today.getMonth() + 1).padStart(2, "0");
  const d = String(today.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

let dailyData = {
  date: getTodayKey(),
  perMissedAmount: 10,
  prayers: {},
};

PRAYER_NAMES.forEach((name) => {
  dailyData.prayers[name] = {
    time: "",
    status: "pending", // 'pending' | 'prayed' | 'missed'
  };
});

function loadFromStorage() {
  const key = `salahTracker_${getTodayKey()}`;
  const stored = localStorage.getItem(key);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      dailyData = parsed;
    } catch (e) {
      console.error("Failed to parse stored data", e);
    }
  }
}

function saveToStorage() {
  const key = `salahTracker_${dailyData.date}`;
  localStorage.setItem(key, JSON.stringify(dailyData));
}

function updateSummaryUI() {
  let prayedCount = 0;
  let missedCount = 0;
  const perMissed = Number(dailyData.perMissedAmount) || 0;

  PRAYER_NAMES.forEach((name) => {
    const st = dailyData.prayers[name].status;
    if (st === "prayed") prayedCount++;
    if (st === "missed") missedCount++;
  });

  const charityToday = missedCount * perMissed;

  document.getElementById("prayedCount").textContent = prayedCount;
  document.getElementById("missedCount").textContent = missedCount;
  document.getElementById("charityToday").textContent = charityToday;
}

function renderPrayersUI() {
  const rows = document.querySelectorAll(".prayer-row");
  rows.forEach((row) => {
    const prayerName = row.getAttribute("data-prayer");
    const prayerObj = dailyData.prayers[prayerName];

    const timeInput = row.querySelector(".prayer-time");
    if (prayerObj.time) {
      timeInput.value = prayerObj.time;
    } else {
      prayerObj.time = timeInput.value;
    }

    const statusText = row.querySelector("[data-status-text]");
    statusText.classList.remove("prayed", "missed");
    if (prayerObj.status === "prayed") {
      statusText.textContent = "Prayed";
      statusText.classList.add("prayed");
    } else if (prayerObj.status === "missed") {
      statusText.textContent = "Missed";
      statusText.classList.add("missed");
    } else {
      statusText.textContent = "Pending";
    }

    const btns = row.querySelectorAll(".btn-status");
    btns.forEach((btn) => {
      btn.classList.remove("active");
      const st = btn.getAttribute("data-status");
      if (st === prayerObj.status) btn.classList.add("active");
    });
  });

  updateSummaryUI();
}

function handleStatusClick(e) {
  const btn = e.target.closest(".btn-status");
  if (!btn) return;

  const row = btn.closest(".prayer-row");
  const prayerName = row.getAttribute("data-prayer");
  const newStatus = btn.getAttribute("data-status");

  dailyData.prayers[prayerName].status = newStatus;
  saveToStorage();
  renderPrayersUI();
}

function handleTimeChange(e) {
  if (!e.target.classList.contains("prayer-time")) return;
  const row = e.target.closest(".prayer-row");
  const prayerName = row.getAttribute("data-prayer");
  dailyData.prayers[prayerName].time = e.target.value;
  saveToStorage();
}

function handleCharityChange(e) {
  const val = Number(e.target.value);
  dailyData.perMissedAmount = isNaN(val) ? 0 : val;
  saveToStorage();
  updateSummaryUI();
}

function formatCountdown(ms) {
  if (ms <= 0) return "It's time for this Salah now.";
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  return `${h}h ${m}m remaining (approx.)`;
}

function updateNextPrayer() {
  const now = new Date();
  let nextPrayer = null;
  let nextTime = null;

  PRAYER_NAMES.forEach((name) => {
    const t = dailyData.prayers[name].time;
    if (!t) return;
    const [hh, mm] = t.split(":").map(Number);
    if (isNaN(hh) || isNaN(mm)) return;

    const prayerDate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      hh,
      mm,
      0
    );

    if (prayerDate > now) {
      if (!nextTime || prayerDate < nextTime) {
        nextTime = prayerDate;
        nextPrayer = name;
      }
    }
  });

  const nextTextEl = document.getElementById("nextPrayerText");
  const countdownEl = document.getElementById("countdownText");

  if (!nextPrayer) {
    nextTextEl.textContent =
      "No upcoming Salah left today (based on the times you set).";
    countdownEl.textContent = "";
    return;
  }

  const diff = nextTime - now;
  nextTextEl.textContent = `Next Salah: ${nextPrayer} at ${dailyData.prayers[nextPrayer].time}`;
  countdownEl.textContent = formatCountdown(diff);
}

function init() {
  const todayEl = document.getElementById("todayDate");
  const today = new Date();
  const options = { weekday: "long", year: "numeric", month: "short", day: "numeric" };
  todayEl.textContent = today.toLocaleDateString(undefined, options);

  loadFromStorage();

  const charityInput = document.getElementById("charityPerMissed");
  charityInput.value = dailyData.perMissedAmount;
  charityInput.addEventListener("input", handleCharityChange);

  const prayersContainer = document.querySelector(".prayer-list");
  prayersContainer.addEventListener("click", handleStatusClick);
  prayersContainer.addEventListener("change", handleTimeChange);

  renderPrayersUI();
  updateNextPrayer();
  setInterval(updateNextPrayer, 60000); // update reminder every minute
}

document.addEventListener("DOMContentLoaded", init);
