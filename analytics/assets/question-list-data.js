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
  var random = createRandom(20261126);

  var QUESTIONS = [
    { text: "What does \"AI\" stand for?", marks: 1, difficulty: 0 },
    { text: "Which of these is an example of AI?", marks: 1, difficulty: 0.05 },
    { text: "How does a chatbot learn to answer?", marks: 2, difficulty: 0.15 },
    { text: "True or false: AI is always right", marks: 1, difficulty: 0.02 },
    { text: "Spot the made-up fact in this answer", marks: 2, difficulty: 0.25 },
    { text: "What is training data?", marks: 1, difficulty: 0.1 },
    { text: "Why can AI give biased answers?", marks: 3, difficulty: 0.3 },
    { text: "Pick the clearer prompt", marks: 1, difficulty: 0.08 },
    { text: "Improve this prompt", marks: 2, difficulty: 0.2 },
    { text: "Which data should you never share with AI?", marks: 1, difficulty: 0.05 },
    { text: "Is this image AI-generated?", marks: 1, difficulty: 0.22 },
    { text: "Check a source: which step comes first?", marks: 2, difficulty: 0.18 },
    { text: "What is a deepfake?", marks: 1, difficulty: 0.1 },
    { text: "Match the tool to the task", marks: 3, difficulty: 0.25 },
    { text: "Can you copy AI text into homework?", marks: 1, difficulty: 0.12 },
    { text: "Who is responsible for an AI mistake?", marks: 2, difficulty: 0.3 },
    { text: "Order the steps to fact-check", marks: 2, difficulty: 0.28 },
    { text: "Explain one risk of AI at school", marks: 3, difficulty: 0.2, open: true },
    { text: "Rewrite the answer in your own words", marks: 3, difficulty: 0.25, open: true },
    { text: "Your view: should AI help mark homework?", marks: 4, difficulty: 0.2, open: true }
  ].map(function (question, index) {
    question.id = "Q" + (index + 1);
    return question;
  });

  var NAMES = [
    "Ava Lim", "Sarah Lim", "Ethan Tan", "Chloe Ng", "Marcus Lee", "Isabelle Wong", "Ryan Goh", "Hannah Teo",
    "Daniel Chua", "Sophie Koh", "Aiden Ong", "Mei Ling Yeo", "Lucas Ho", "Nur Aisyah", "Jayden Low", "Zoe Chan",
    "Arjun Nair", "Emma Seah", "Caleb Sim", "Priya Menon", "Nathan Foo", "Grace Quek", "Irfan Rahman", "Olivia Tay",
    "Samuel Lau", "Kayla Poh", "Ben Wee", "Natalie Heng", "Haziq Ismail", "Rachel Toh", "Kai Ang", "Lydia Phua",
    "Joshua Kwek", "Amelia Loh", "Dylan Soh", "Faith Liew", "Ian Yap", "Clara Boey", "Ryder Lim", "Siti Nurhaliza",
    "Aaron Pang", "Tessa Gan"
  ];

  var STATUS_PLAN = [
    { status: "live", count: 14 },
    { status: "idle", count: 5 },
    { status: "submitted", count: 11 },
    { status: "notStarted", count: 12 }
  ];

  function shuffledIndexes(length) {
    var list = [];
    for (var i = 0; i < length; i++) list.push(i);
    for (var j = length - 1; j > 0; j--) {
      var k = Math.floor(random() * (j + 1));
      var swap = list[j]; list[j] = list[k]; list[k] = swap;
    }
    return list;
  }

  function makeAnswer(question, ability) {
    if (random() < 0.04) return { state: "skipped", earned: 0 };
    var chance = Math.max(0.05, Math.min(0.98, ability - question.difficulty + (random() - 0.5) * 0.3));
    if (question.marks === 1) return { state: "marked", earned: random() < chance ? 1 : 0 };
    return { state: "marked", earned: Math.round(chance * question.marks) };
  }

  var order = shuffledIndexes(NAMES.length);
  var students = [];
  var cursor = 0;
  STATUS_PLAN.forEach(function (plan) {
    for (var n = 0; n < plan.count; n++) {
      var name = NAMES[order[cursor++]];
      var ability = 0.35 + random() * 0.6;
      var reached = 0;
      var minutesAgo = 0;
      if (plan.status === "live") { reached = 3 + Math.floor(random() * 16); minutesAgo = 4 + Math.floor(random() * 20); }
      if (plan.status === "idle") { reached = 1 + Math.floor(random() * 8); minutesAgo = 15 + Math.floor(random() * 40); }
      if (plan.status === "submitted") { reached = QUESTIONS.length; minutesAgo = 30 + Math.floor(random() * 2800); }

      var answers = QUESTIONS.map(function (question, index) {
        if (index >= reached) return { state: "none", earned: 0 };
        if (question.open) return plan.status === "submitted" && random() < 0.6 ? { state: "pending", earned: 0 } : makeAnswer(question, ability);
        return makeAnswer(question, ability);
      });

      students.push({
        name: name,
        status: plan.status,
        reached: reached,
        minutesAgo: minutesAgo,
        handRaisedOn: null,
        answers: answers
      });
    }
  });

  var live = students.filter(function (student) { return student.status === "live"; });
  live[1].handRaisedOn = live[1].reached - 1;
  live[6].handRaisedOn = live[6].reached - 1;

  (function mixFirstPage() {
    var queue = students.slice();
    function take(test) {
      for (var i = 0; i < queue.length; i++) {
        if (test(queue[i])) return queue.splice(i, 1)[0];
      }
      return queue.shift();
    }
    var attempting = function (s) { return s.status === "live" && s.handRaisedOn === null; };
    var hand = function (s) { return s.handRaisedOn !== null; };
    var away = function (s) { return s.status === "idle"; };
    var submitted = function (s) { return s.status === "submitted"; };
    var pending = function (s) { return submitted(s) && s.answers.some(function (a) { return a.state === "pending"; }); };
    var never = function (s) { return s.status === "notStarted"; };

    var firstRows = [hand, pending, never, away, attempting, submitted, hand, never, away, pending, attempting, submitted]
      .map(take);
    students = firstRows.concat(queue);
  })();

  students.forEach(function (student) {
    student.answers.forEach(function (answer, index) {
      if (QUESTIONS[index].open && answer.state === "marked") { answer.by = "ai"; answer.aiScore = answer.earned; }
    });
  });

  window.QuestionListData = {
    worksheet: { title: "AI Literacy Pop Quiz", classLabel: "AI Literacy Workshop · 26 Nov", type: "Live quiz" },
    questions: QUESTIONS,
    students: students
  };
})();
