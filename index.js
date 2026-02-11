







// const express = require("express");
// const cors = require("cors");
// const db = require("./db");
// const { generatePlan } = require("./logic");

// const app = express();

// // ================== MIDDLEWARE ==================
// app.use(cors());
// app.use(express.json());

// // ================== CREATE STUDENT ==================
// app.post("/create-student", (req, res) => {
//   const { name, semester, stress, hours } = req.body;

//   if (!name || !semester || !stress || !hours) {
//     return res.status(400).json({ message: "Missing required fields" });
//   }

//   db.query(
//     "INSERT INTO students (name, semester, stress_level, hours_per_day) VALUES (?,?,?,?)",
//     [name, semester, stress, hours],
//     (err, result) => {
//       if (err) {
//         console.error(err);
//         return res.status(500).json({ message: "Database error" });
//       }
//       res.json({ studentId: result.insertId });
//     }
//   );
// });

// // ================== ADD SUBJECT ==================
// app.post("/add-subject", (req, res) => {
//   const { studentId, subject } = req.body;

//   if (
//     !studentId ||
//     !subject ||
//     !subject.name ||
//     !subject.difficulty ||
//     subject.completion === undefined ||
//     !subject.daysLeft
//   ) {
//     return res.status(400).json({ message: "Invalid subject data" });
//   }

//   db.query(
//     "INSERT INTO subjects (student_id, subject_name, difficulty, completion, days_left) VALUES (?,?,?,?,?)",
//     [
//       studentId,
//       subject.name,
//       subject.difficulty,
//       subject.completion,
//       subject.daysLeft,
//     ],
//     (err) => {
//       if (err) {
//         console.error(err);
//         return res.status(500).json({ message: "Failed to add subject" });
//       }
//       res.json({ message: "Subject added successfully" });
//     }
//   );
// });

// // ================== GENERATE RECOVERY PLAN ==================
// app.post("/generate-plan", (req, res) => {
//   const { studentId } = req.body;

//   if (!studentId) {
//     return res.status(400).json({ message: "Student ID required" });
//   }

//   db.query(
//     "SELECT * FROM students WHERE id = ?",
//     [studentId],
//     (err, studentResult) => {
//       if (err || studentResult.length === 0) {
//         return res.status(404).json({ message: "Student not found" });
//       }

//       const student = studentResult[0];

//       db.query(
//         "SELECT * FROM subjects WHERE student_id = ?",
//         [studentId],
//         (err, subjects) => {
//           if (err || subjects.length === 0) {
//             return res.status(400).json({ message: "No subjects found" });
//           }

//           // 🔥 PLAN GENERATION
//           const plan = generatePlan(
//             subjects,
//             student.hours_per_day,
//             student.stress_level
//           );

//           const avgCompletion =
//             subjects.reduce((sum, s) => sum + s.completion, 0) /
//             subjects.length;

//           const recoveryScore = Math.round(100 - avgCompletion);

//           db.query(
//             "INSERT INTO recovery_plans (student_id, recovery_score, days_needed) VALUES (?,?,?)",
//             [studentId, recoveryScore, 10],
//             (err, planResult) => {
//               if (err) {
//                 console.error(err);
//                 return res.status(500).json({ message: "Plan save failed" });
//               }

//               const planId = planResult.insertId;

//               plan.forEach((p) => {
//                 db.query(
//                   "INSERT INTO daily_plan (plan_id, subject_name, allocated_time) VALUES (?,?,?)",
//                   [planId, p.subject, p.time]
//                 );
//               });

//               res.json({
//                 recoveryScore,
//                 todayPlan: plan,
//               });
//             }
//           );
//         }
//       );
//     }
//   );
// });

// // ================== SERVER ==================
// app.listen(5000, () => {
//   console.log("✅ Backend running on http://localhost:5000");
// });






const express = require("express");
const cors = require("cors");
const db = require("./db");
const { generatePlan } = require("./logic");

const app = express();

/* ================== MIDDLEWARE ================== */
app.use(cors());
app.use(express.json());

/* ================== CREATE STUDENT ================== */
app.post("/create-student", (req, res) => {
  const { name, semester, stress, hours } = req.body;

  if (!name || !semester || !stress || !hours) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  db.query(
    "INSERT INTO students (name, semester, stress_level, hours_per_day) VALUES (?,?,?,?)",
    [name, semester, stress, hours],
    (err, result) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ message: "Student insert failed" });
      }
      res.json({ studentId: result.insertId });
    }
  );
});

/* ================== ADD SUBJECT ================== */
app.post("/add-subject", (req, res) => {
  const { studentId, subject } = req.body;

  if (
    !studentId ||
    !subject?.name ||
    !subject?.difficulty ||
    subject.completion === undefined ||
    !subject.daysLeft
  ) {
    return res.status(400).json({ message: "Invalid subject data" });
  }

  db.query(
    "INSERT INTO subjects (student_id, subject_name, difficulty, completion, days_left) VALUES (?,?,?,?,?)",
    [
      studentId,
      subject.name,
      subject.difficulty,
      subject.completion,
      subject.daysLeft,
    ],
    (err) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ message: "Subject insert failed" });
      }
      res.json({ message: "Subject added" });
    }
  );
});

/* ================== GENERATE PLAN ================== */
app.post("/generate-plan", (req, res) => {
  const { studentId } = req.body;

  if (!studentId) {
    return res.status(400).json({ message: "Student ID required" });
  }

  // 1️⃣ Fetch student
  db.query(
    "SELECT * FROM students WHERE id = ?",
    [studentId],
    (err, studentRows) => {
      if (err || studentRows.length === 0) {
        return res.status(404).json({ message: "Student not found" });
      }

      const student = studentRows[0];

      // 2️⃣ Fetch subjects
      db.query(
        "SELECT * FROM subjects WHERE student_id = ?",
        [studentId],
        (err, subjects) => {
          if (err || subjects.length === 0) {
            return res.status(400).json({ message: "No subjects found" });
          }

          // 3️⃣ CORE LOGIC (🔥 real brain)
          const planResult = generatePlan(
            subjects,
            student.hours_per_day,
            student.stress_level
          );

          // 4️⃣ Send FINAL response
          res.json(planResult);
        }
      );
    }
  );
});

/* ================== SERVER ================== */
app.listen(5000, () => {
  console.log("✅ Backend running on http://localhost:5000");
});
