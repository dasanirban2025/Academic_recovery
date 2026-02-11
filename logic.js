


/* ================= CONFIG ================= */

const difficultyWeight = {
  Easy: 1,
  Medium: 2,
  Hard: 3,
};

const stressFactor = {
  Low: 1.0,
  Medium: 0.85,
  High: 0.6,
};

/* ================= PRIORITY ENGINE ================= */

function calculatePriority(subject) {
  const backlog = (100 - subject.completion) / 10; // syllabus left
  const urgency = subject.days_left <= 7 ? 3 : 1; // exam proximity
  const difficulty = difficultyWeight[subject.difficulty] || 2;

  return difficulty * 3 + backlog + urgency;
}

/* ================= MAIN LOGIC ================= */

function generatePlan(subjects, hoursPerDay, stressLevel) {
  // ---------- SAFETY ----------
  if (!subjects || subjects.length === 0) {
    return {
      recoveryScore: 0,
      stressValue: 20,
      daysNeeded: 0,
      fasterDays: 0,
      subjectsPending: 0,
      todayPlan: [],
      animationSeed: Date.now(),
    };
  }

  /* ---------- EFFECTIVE HOURS ---------- */
  const effectiveHours =
    (hoursPerDay || 3) * (stressFactor[stressLevel] || 0.85);

  /* ---------- PRIORITY SORT ---------- */
  subjects.forEach((s) => {
    s.priority = calculatePriority(s);
  });

  subjects.sort((a, b) => b.priority - a.priority);

  /* ---------- TODAY'S PLAN ---------- */
  let remaining = effectiveHours;
  const todayPlan = [];

  for (let s of subjects) {
    if (remaining <= 0) break;

    const maxTime =
      s.difficulty === "Hard"
        ? 1.5
        : s.difficulty === "Medium"
        ? 1.0
        : 0.75;

    const allocated = Math.min(remaining, maxTime);

    todayPlan.push({
      subject: s.subject_name,
      time: Number(allocated.toFixed(1)),
    });

    remaining -= allocated;
  }

  // Mandatory mental break
  todayPlan.push({
    subject: "Break",
    time: stressLevel === "High" ? 0.3 : 0.15, // hours
  });

  /* ---------- RECOVERY SCORE ---------- */
  const avgCompletion =
    subjects.reduce((sum, s) => sum + s.completion, 0) / subjects.length;

  let recoveryScore =
    avgCompletion +
    hoursPerDay * 8 +
    (stressLevel === "Low" ? 10 : stressLevel === "Medium" ? 5 : 0);

  recoveryScore = Math.min(100, Math.round(recoveryScore));

  /* ---------- STRESS VALUE (for needle) ---------- */
  let stressValue =
    stressLevel === "Low"
      ? 30
      : stressLevel === "Medium"
      ? 60
      : 85;

  // backlog pressure
  stressValue += subjects.length * 2;
  stressValue = Math.min(100, stressValue);

  /* ---------- DAYS NEEDED ---------- */
  const totalBacklog = subjects.reduce(
    (sum, s) => sum + (100 - s.completion),
    0
  );

  const dailyCapacity = effectiveHours * 10; // heuristic scale
  const daysNeeded = Math.max(
    1,
    Math.ceil(totalBacklog / dailyCapacity)
  );

  /* ---------- WHAT-IF SIMULATION ---------- */
  const fasterDays = Math.max(1, Math.round(daysNeeded * 0.8));

  /* ---------- FINAL RESPONSE ---------- */
  return {
    recoveryScore,
    stressValue,
    daysNeeded,
    fasterDays,
    subjectsPending: subjects.length,
    todayPlan,
    animationSeed: Date.now(), // triggers frontend animation
  };
}

/* ================= EXPORT ================= */

module.exports = { generatePlan };
