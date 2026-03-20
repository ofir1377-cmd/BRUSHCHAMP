// BrushChamp – client-side logic

// ---------------------------------------------------------------------------
// Motivational quotes
// ---------------------------------------------------------------------------
const QUOTES = [
  { emoji: "🦷", title: "שן גיבור!", quote: "כל שן שצחצחת היא שן שמחה. הן שרות לך שירים בלילה." },
  { emoji: "✨", title: "מבריק!", quote: "השיניים שלך כל כך מבריקות שמטוסים מנחתים לידך בטעות." },
  { emoji: "🧙‍♂️", title: "קוסם הצחצוח!", quote: "כחכם אמר: 'מי שצחצח – ניצח.' הוא בטח התכוון לשיניים." },
  { emoji: "🦸", title: "סופר-גיבור שיניים!", quote: "חיידקי הפה שלך בורחים כרגע בבהלה. כדאי שיברחו." },
  { emoji: "🏆", title: "אלוף הצחצוח!", quote: "רק 2 דקות ביום. זה פחות מכל פרק של יוטיוב." },
  { emoji: "🌟", title: "כוכב הזוהר!", quote: "שיניים בריאות = חיוך מסנוור = אנשים מדביקים משקפי שמש כשאתה מחייך." },
  { emoji: "🎩", title: "ג'נטלמן/ית השיניים!", quote: "אפילו הארנב מצחצח שיניים. ועכשיו גם אתה. כבוד גדול." },
  { emoji: "🦊", title: "חכם כשועל!", quote: "רופא השיניים שלנו יהיה ממש עצוב מזה. ושב בלי עבודה. תמשיך כך." },
  { emoji: "🎸", title: "רוק סטאר הצחצוח!", quote: "קורד G, קורד F, קורד מברשת שיניים – כולם צלילים מושלמים." },
  { emoji: "🚀", title: "לירח ובחזרה!", quote: "כבר הוכחת שאתה יכול לטוס לחלל. הצחצוח הוא שלב ב-1." },
  { emoji: "🍦", title: "מגיע לך גלידה!", quote: "אחרי שצחצחת כל כך טוב, גלידה היא כמעט חובה רפואית. *כמעט*." },
  { emoji: "🧪", title: "מדען השיניים!", quote: "מחקרים מראים שצחצוח עושה אנשים 47% יותר מצחיקים. סמוך עלינו." },
  { emoji: "🐊", title: "תנין הצחצוח!", quote: "לתנינים יש 80 שיניים ומחליפים אותן כל הזמן. אתה רק צריך לצחצח 32. מזל שיש לך." },
  { emoji: "💪", title: "כוח שיניים!", quote: "פעם אחת בוקר, פעם אחת ערב – זה הסוד לכוחות העל שלך." },
  { emoji: "🎭", title: "שחקן הצחצוח!", quote: "אמא תאהב. אבא יתפאר. השיניים ישמחו. כולם יצחקו. חיים טובים." },
];

function randomQuote() {
  return QUOTES[Math.floor(Math.random() * QUOTES.length)];
}

// ---------------------------------------------------------------------------
// Celebration: confetti + fireworks + modal
// ---------------------------------------------------------------------------
function celebrate(childName, timeLabel) {
  // Launch confetti burst
  confetti({
    particleCount: 120,
    spread: 80,
    origin: { y: 0.6 },
    colors: ["#4f46e5", "#10b981", "#f59e0b", "#ec4899", "#06b6d4"],
  });

  // A second wave from the sides
  setTimeout(() => {
    confetti({ particleCount: 60, angle: 60,  spread: 55, origin: { x: 0 } });
    confetti({ particleCount: 60, angle: 120, spread: 55, origin: { x: 1 } });
  }, 350);

  // Fireworks-style burst after a beat
  setTimeout(() => {
    confetti({
      particleCount: 80,
      spread: 100,
      startVelocity: 45,
      decay: 0.9,
      scalar: 1.2,
      shapes: ["star"],
      colors: ["#ffd700", "#ff6b6b", "#4ecdc4"],
      origin: { y: 0.3 },
    });
  }, 700);

  // Show motivational modal
  const q = randomQuote();
  document.getElementById("celebrationEmoji").textContent = q.emoji;
  document.getElementById("celebrationTitle").textContent =
    `${childName} צחצח/ה ${timeLabel}! ${q.title}`;
  document.getElementById("celebrationQuote").textContent = q.quote;

  const modal = new bootstrap.Modal(document.getElementById("celebrationModal"));
  modal.show();
}

// ---------------------------------------------------------------------------
// Toggle a brush record via AJAX
// ---------------------------------------------------------------------------
function toggleBrush(btn) {
  const childId   = btn.dataset.child;
  const timeOfDay = btn.dataset.time;
  const childName = btn.closest(".card")?.querySelector(".card-title")?.textContent?.trim() || "ילד/ה";
  const date      = document.getElementById("logDate")?.value || new Date().toISOString().slice(0, 10);
  const timeLabel = timeOfDay === "morning" ? "☀️ בוקר" : "🌙 ערב";

  btn.disabled = true;

  fetch("/log", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ child_id: parseInt(childId), time_of_day: timeOfDay, date }),
  })
    .then(r => {
      if (!r.ok && r.status !== 409) throw new Error("network");
      return r.json();
    })
    .then(data => {
      if (data.error) {
        alert(data.error);
        return;
      }

      // Update buttons
      const card = document.getElementById("child-card-" + childId);
      if (card) {
        const morningBtn = card.querySelector('[data-time="morning"]');
        const eveningBtn = card.querySelector('[data-time="evening"]');
        updateBtnState(morningBtn, data.today_records.includes("morning"));
        updateBtnState(eveningBtn, data.today_records.includes("evening"));
      }

      // Update streak
      const streakEl = document.getElementById("streak-" + childId);
      if (streakEl) {
        streakEl.textContent = `רצף: ${data.streak} ימים ${data.streak >= 3 ? "🔥" : ""}`;
      }

      // Celebrate only when adding — wrapped so UI errors don't mask the success
      if (data.action === "added") {
        try {
          celebrate(childName, timeLabel);
        } catch (e) {
          console.warn("Celebration error (non-critical):", e);
        }
      }
    })
    .catch(err => {
      console.error("Log error:", err);
      alert("שגיאת רשת, נסה שוב.");
    })
    .finally(() => { btn.disabled = false; });
}

function updateBtnState(btn, isDone) {
  if (!btn) return;
  if (isDone) {
    btn.classList.remove("btn-outline-warning", "btn-outline-secondary");
    btn.classList.add("btn-success");
  } else {
    btn.classList.remove("btn-success");
    btn.classList.add(btn.dataset.time === "morning" ? "btn-outline-warning" : "btn-outline-secondary");
  }
}

// ---------------------------------------------------------------------------
// Chart.js timeline
// ---------------------------------------------------------------------------
async function initTimelineChart(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  let stats;
  try {
    const res = await fetch("/api/stats");
    stats = await res.json();
  } catch {
    return;
  }

  if (!stats.datasets || stats.datasets.length === 0) return;

  const labels = stats.labels.map(iso => {
    const d = new Date(iso + "T00:00:00");
    return d.toLocaleDateString("he-IL", { weekday: "short", day: "numeric", month: "numeric" });
  });

  const PALETTE = [
    "#4f46e5", "#10b981", "#f59e0b", "#ef4444",
    "#8b5cf6", "#06b6d4", "#ec4899", "#84cc16",
  ];

  const chartDatasets = stats.datasets.map((ds, idx) => ({
    label: ds.name,
    data: ds.data,
    backgroundColor: ds.data.map(v =>
      v === 2 ? hexAlpha(PALETTE[idx % PALETTE.length], 0.9)
             : v === 1 ? "#fbbf24"
             : "#e5e7eb"
    ),
    borderColor: ds.data.map(v =>
      v === 2 ? PALETTE[idx % PALETTE.length]
             : v === 1 ? "#d97706"
             : "#d1d5db"
    ),
    borderWidth: 1,
    borderRadius: 4,
  }));

  new Chart(canvas, {
    type: "bar",
    data: { labels, datasets: chartDatasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "top", rtl: true },
        tooltip: {
          callbacks: {
            label: ctx => {
              const v = ctx.raw;
              const status = v === 2 ? "שלם ✅" : v === 1 ? "חלקי ⚠️" : "לא צחצח ❌";
              return `${ctx.dataset.label}: ${status}`;
            },
          },
        },
      },
      scales: {
        x: { ticks: { font: { size: 10 } } },
        y: {
          min: 0,
          max: 2,
          ticks: {
            stepSize: 1,
            callback: v => v === 2 ? "שלם" : v === 1 ? "חלקי" : "",
          },
        },
      },
    },
  });
}

function hexAlpha(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

// ---------------------------------------------------------------------------
// Progress path (SVG trail + GSAP MotionPathPlugin)
// ---------------------------------------------------------------------------
const TRAIL_COLORS = ["#4f46e5", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#ec4899", "#84cc16"];
const TRAIL_MAX_STREAK = 30;

const TRAIL_MILESTONES = [
  { days: 3,  emoji: "⛺", label: "3d" },
  { days: 7,  emoji: "🌲", label: "7d" },
  { days: 14, emoji: "⛰️", label: "14d" },
  { days: 21, emoji: "☁️", label: "21d" },
];

async function initProgressPath() {
  const trailPath = document.getElementById("trailPath");
  const milestonesGroup = document.getElementById("trailMilestones");
  const avatarsGroup   = document.getElementById("trailAvatars");
  if (!trailPath || !milestonesGroup || !avatarsGroup) return;

  // Register GSAP plugin
  const gsapReady = typeof gsap !== "undefined" && typeof MotionPathPlugin !== "undefined";
  if (gsapReady) gsap.registerPlugin(MotionPathPlugin);

  const totalLen = trailPath.getTotalLength();
  const NS = "http://www.w3.org/2000/svg";

  // ── Milestone markers ──────────────────────────────────────────────────
  TRAIL_MILESTONES.forEach(({ days, emoji, label }) => {
    const frac = days / TRAIL_MAX_STREAK;
    const pt   = trailPath.getPointAtLength(frac * totalLen);

    const g = document.createElementNS(NS, "g");

    const bg = document.createElementNS(NS, "circle");
    bg.setAttribute("cx", pt.x); bg.setAttribute("cy", pt.y); bg.setAttribute("r", "13");
    bg.setAttribute("fill", "rgba(255,255,255,0.8)");
    bg.setAttribute("stroke", "#C97C2E"); bg.setAttribute("stroke-width", "1.5");
    g.appendChild(bg);

    const txt = document.createElementNS(NS, "text");
    txt.setAttribute("x", pt.x); txt.setAttribute("y", pt.y + 5);
    txt.setAttribute("text-anchor", "middle"); txt.setAttribute("font-size", "13");
    txt.textContent = emoji;
    g.appendChild(txt);

    const lbl = document.createElementNS(NS, "text");
    lbl.setAttribute("x", pt.x); lbl.setAttribute("y", pt.y + 26);
    lbl.setAttribute("text-anchor", "middle"); lbl.setAttribute("font-size", "9");
    lbl.setAttribute("fill", "#374151"); lbl.setAttribute("font-weight", "bold");
    lbl.textContent = label;
    g.appendChild(lbl);

    milestonesGroup.appendChild(g);
  });

  // ── Fetch stats ─────────────────────────────────────────────────────────
  let stats;
  try {
    const res = await fetch("/api/stats");
    stats = await res.json();
  } catch { return; }
  if (!stats.datasets || stats.datasets.length === 0) return;

  // ── Compute y-offsets for children sharing the same streak ──────────────
  const byStreak = {};
  stats.datasets.forEach(ds => {
    (byStreak[ds.streak] = byStreak[ds.streak] || []).push(ds);
  });
  Object.values(byStreak).forEach(group => {
    group.forEach((ds, i) => {
      ds._yOffset = (i - (group.length - 1) / 2) * 38;
    });
  });

  // ── Build + animate avatars ─────────────────────────────────────────────
  const defs = document.createElementNS(NS, "defs");
  document.getElementById("trailSvg").prepend(defs);

  stats.datasets.forEach((ds, idx) => {
    const color    = TRAIL_COLORS[idx % TRAIL_COLORS.length];
    const progress = Math.min(ds.streak, TRAIL_MAX_STREAK) / TRAIL_MAX_STREAK;
    const R        = 18; // avatar radius

    // Outer group (GSAP moves this along the path)
    const outer = document.createElementNS(NS, "g");
    outer.setAttribute("id", `trail-avatar-${ds.child_id}`);

    // Inner group (y-offset for overlap prevention)
    const inner = document.createElementNS(NS, "g");
    inner.setAttribute("transform", `translate(0, ${ds._yOffset || 0})`);

    // Shadow
    const shadow = document.createElementNS(NS, "circle");
    shadow.setAttribute("r", R + 2);
    shadow.setAttribute("fill", "rgba(0,0,0,0.18)");
    shadow.setAttribute("transform", "translate(2,3)");
    inner.appendChild(shadow);

    if (ds.photo) {
      // Circular photo via clipPath
      const clipId = `trail-clip-${ds.child_id}`;
      const clipPath = document.createElementNS(NS, "clipPath");
      clipPath.setAttribute("id", clipId);
      const clipCircle = document.createElementNS(NS, "circle");
      clipCircle.setAttribute("r", R);
      clipPath.appendChild(clipCircle);
      defs.appendChild(clipPath);

      const border = document.createElementNS(NS, "circle");
      border.setAttribute("r", R + 2);
      border.setAttribute("fill", color);
      inner.appendChild(border);

      const img = document.createElementNS(NS, "image");
      img.setAttribute("href", `/static/uploads/${ds.photo}`);
      img.setAttribute("x", -R); img.setAttribute("y", -R);
      img.setAttribute("width", R * 2); img.setAttribute("height", R * 2);
      img.setAttribute("clip-path", `url(#${clipId})`);
      inner.appendChild(img);
    } else {
      const circle = document.createElementNS(NS, "circle");
      circle.setAttribute("r", R);
      circle.setAttribute("fill", color);
      circle.setAttribute("stroke", "white");
      circle.setAttribute("stroke-width", "2.5");
      inner.appendChild(circle);

      const letter = document.createElementNS(NS, "text");
      letter.setAttribute("text-anchor", "middle");
      letter.setAttribute("dy", "0.35em");
      letter.setAttribute("fill", "white");
      letter.setAttribute("font-size", "14");
      letter.setAttribute("font-weight", "bold");
      letter.textContent = ds.name.charAt(0);
      inner.appendChild(letter);
    }

    // Name label below avatar
    const nameLbl = document.createElementNS(NS, "text");
    nameLbl.setAttribute("text-anchor", "middle");
    nameLbl.setAttribute("dy", R + 12 + "");
    nameLbl.setAttribute("fill", "#1e293b");
    nameLbl.setAttribute("font-size", "10");
    nameLbl.setAttribute("font-weight", "bold");
    nameLbl.setAttribute("stroke", "white");
    nameLbl.setAttribute("stroke-width", "3");
    nameLbl.setAttribute("paint-order", "stroke");
    nameLbl.textContent = ds.name;
    inner.appendChild(nameLbl);

    // Tooltip
    const title = document.createElementNS(NS, "title");
    title.textContent = `${ds.name} – רצף: ${ds.streak} ימים`;
    inner.appendChild(title);

    outer.appendChild(inner);
    avatarsGroup.appendChild(outer);

    // ── Animate ────────────────────────────────────────────────────────
    if (gsapReady) {
      // Place at path start immediately (no flash)
      gsap.set(outer, { motionPath: { path: trailPath, end: 0, autoRotate: false } });
      // Animate to target position
      gsap.to(outer, {
        motionPath: { path: trailPath, end: progress, autoRotate: false },
        duration: 1.6,
        ease: "back.out(1.4)",
        delay: 0.3 + idx * 0.22,
      });
    } else {
      // Fallback: immediate positioning via transform
      const pt = trailPath.getPointAtLength(progress * totalLen);
      outer.setAttribute("transform", `translate(${pt.x},${pt.y})`);
    }
  });
}
