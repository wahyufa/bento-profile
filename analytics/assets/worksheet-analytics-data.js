(function () {
  "use strict";

  function createRandom(seed) {
    var state = seed >>> 0;
    return function () {
      state = (state + 0x6d2b79f5) >>> 0;
      var t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var random = createRandom(20261202);

  var NAMES = [
    "Ava Lim", "Samantha Wardhana", "Zulika Citra", "Irfan Rahman", "Jayden Low", "Olivia Tay",
    "Isabelle Wong", "Grace Quek", "Natalie Heng", "Arjun Nair", "Siti Nurhaliza", "Lucas Ho",
    "Ethan Koh", "Chloe Ng", "Marcus Teo", "Aisyah Rahim", "Ryan Chua", "Priya Menon",
    "Daniel Goh", "Hannah Lee", "Wei Jie Tan", "Nur Amira", "Benjamin Ong", "Sophia Chen",
    "Haziq Iskandar", "Emily Seah", "Kai Xuan Lim", "Mei Ling Foo", "Rayyan Malik", "Zoe Yeo"
  ];
  var students = NAMES.map(function (name, index) { return { id: "s" + (index + 1), name: name }; });
  function ids(from, to) { return students.slice(from, to).map(function (s) { return s.id; }); }

  var classes = [
    { id: "c-rose", name: "Rose Class", level: "Primary 6", students: ids(0, 12) },
    { id: "c-violet", name: "Violet Class", level: "Primary 6", students: ids(8, 20) },
    { id: "c-valo-en", name: "Valo P6 English", level: "Primary 6", students: ids(18, 30) },
    { id: "c-valo-ma", name: "Valo P6 Maths", level: "Primary 6", students: ids(20, 30) },
    { id: "c-alice", name: "Alice Class", level: "Primary 5", students: ids(0, 6).concat(ids(24, 30)) },
    { id: "c-s3bio", name: "S3 Pure Biology Violet", level: "Secondary 3", students: ids(12, 22) }
  ];
  var groups = [
    { id: "g-1", name: "Group 1", students: ids(0, 5) },
    { id: "g-2", name: "Group 2", students: ids(5, 10) },
    { id: "g-remedial", name: "Remedial group", students: ["s3", "s5", "s9", "s14", "s17", "s23"] },
    { id: "g-olympiad", name: "Maths Olympiad", students: ["s2", "s7", "s12", "s19", "s26"] }
  ];
  var levels = [
    { id: "l-p5", name: "Primary 5", students: ids(0, 6).concat(ids(24, 30)) },
    { id: "l-p6", name: "Primary 6", students: ids(0, 30) },
    { id: "l-s3", name: "Secondary 3", students: ids(12, 22) }
  ];

  var SUBJECTS = [
    { id: "pe", name: "Primary English", tone: "#ffb84d", levels: [
      { name: "Primary 5", worksheets: [
        ["P5 Grammar Cloze: Tenses", "c-alice", "Tutor", "By Class", "2026-10-06"],
        ["P5 Comprehension: The Old Bridge", "c-alice", "Admin", "By Lesson", "2026-10-20"]
      ] },
      { name: "Primary 6", worksheets: [
        ["P6 Comprehension: The Lighthouse", "c-rose", "Admin", "By Lesson", "2026-11-03"],
        ["Synthesis & Transformation Drill 2", "c-rose", "Tutor", "By Class", "2026-11-10"],
        ["Vocabulary Cloze Week 7", "c-violet", "Tutor", "By Class", "2026-11-12"],
        ["Composition Writing (Rubric-based Marking)", "c-rose", "Tutor", "By Class", "2026-11-17"],
        ["Editing for Spelling and Grammar", "c-valo-en", "Admin", "By Lesson", "2026-11-19"],
        ["Oral Practice: Picture Discussion", "c-valo-en", "Tutor", "By Group", "2026-11-24"],
        ["PSLE Paper 2 Practice A", "c-violet", "Admin", "By Class", "2026-11-26"]
      ] }
    ] },
    { id: "pm", name: "Primary Maths", tone: "#ff7a6b", levels: [
      { name: "Primary 6", worksheets: [
        ["Fractions Mastery Check", "c-valo-ma", "Tutor", "By Class", "2026-10-28"],
        ["Ratio Word Problems", "c-valo-ma", "Admin", "By Lesson", "2026-11-05"],
        ["Speed, Distance and Time", "c-rose", "Tutor", "By Class", "2026-11-14"],
        ["Area and Perimeter of Composite Figures", "c-valo-ma", "Tutor", "By Group", "2026-11-21"]
      ] }
    ] },
    { id: "ps", name: "Primary Science", tone: "#46c3a8", levels: [
      { name: "Primary 6", worksheets: [
        ["Energy Conversion Quiz", "c-violet", "Admin", "By Lesson", "2026-11-04"],
        ["Food Chains and Webs", "c-rose", "Tutor", "By Class", "2026-11-18"]
      ] }
    ] },
    { id: "sb", name: "Secondary Pure Biology", tone: "#8bc34a", levels: [
      { name: "Secondary 3", worksheets: [
        ["Cells and Organisation", "c-s3bio", "Tutor", "By Class", "2026-10-30"],
        ["Enzymes Practical Review", "c-s3bio", "Admin", "By Lesson", "2026-11-13"]
      ] }
    ] }
  ];

  function classById(id) { return classes.filter(function (c) { return c.id === id; })[0]; }

  var worksheets = [];
  var subjects = SUBJECTS.map(function (subject) {
    return {
      id: subject.id, name: subject.name, tone: subject.tone,
      levels: subject.levels.map(function (level) {
        return {
          name: level.name,
          worksheets: level.worksheets.map(function (row) {
            var group = classById(row[1]);
            var sheet = {
              id: "w" + (worksheets.length + 1), title: row[0], subject: subject.name, level: level.name,
              className: group.name, source: row[2], relation: row[3], createdOn: row[4],
              assignedBy: "Ms Tan", marks: 10 + Math.round(random() * 30),
              assigned: group.students.filter(function () { return random() > 0.1; }),
              difficulty: 0.15 + random() * 0.45
            };
            worksheets.push(sheet);
            return sheet.id;
          })
        };
      })
    };
  });

  var strength = {};
  students.forEach(function (s) { strength[s.id] = 0.35 + random() * 0.6; });

  var results = {};
  var TODAY = Date.parse("2026-12-02T09:00:00+08:00");
  worksheets.forEach(function (sheet) {
    var created = Date.parse(sheet.createdOn + "T09:00:00+08:00");
    sheet.assigned.forEach(function (studentId) {
      var roll = random();
      var key = sheet.id + "|" + studentId;
      if (roll < 0.1) { results[key] = { state: "noRecord" }; return; }
      var attemptAt = new Date(created + random() * Math.max(1, TODAY - created));
      var minutes = 6 + Math.round(random() * 40);
      if (roll < 0.16) { results[key] = { state: "noAnswer", attemptAt: attemptAt, minutes: 1 + Math.round(random() * 3) }; return; }
      if (roll < 0.24 && sheet.source === "Tutor") { results[key] = { state: "pending", attemptAt: attemptAt, minutes: minutes }; return; }
      var share = Math.max(0, Math.min(1, strength[studentId] - sheet.difficulty + 0.35 + (random() - 0.5) * 0.3));
      var earned = Math.round(share * sheet.marks);
      results[key] = { state: "done", earned: earned, total: sheet.marks, percent: Math.round((earned / sheet.marks) * 100), attemptAt: attemptAt, minutes: minutes };
    });
  });

  window.WorksheetAnalyticsData = {
    students: students,
    classes: classes,
    groups: groups,
    levels: levels,
    subjects: subjects,
    worksheets: worksheets,
    result: function (worksheetId, studentId) {
      return results[worksheetId + "|" + studentId] || { state: "notAssigned" };
    },
    worksheet: function (id) { return worksheets.filter(function (w) { return w.id === id; })[0]; },
    student: function (id) { return students.filter(function (s) { return s.id === id; })[0]; },
    today: TODAY
  };
})();
