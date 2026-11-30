(function () {
  "use strict";

  var CLOSED = [
    ["Artificial Intelligence.", "Artificial Intelligence", "", "Automatic Internet"],
    ["A voice assistant that understands spoken requests.", "A voice assistant on a phone", "", "A basic calculator"],
    ["It learns patterns from many examples of text (1) and uses them to predict a likely reply (1).", "It studies lots of example conversations, then guesses the words that fit best.", "It reads a lot of text.", "A person types every answer in advance."],
    ["False.", "False", "", "True"],
    ["Names the invented claim (1) and says how to check it (1).", "The part about the 1850 robot school is made up. I would check an encyclopedia.", "The part about the robot school sounds fake.", "Everything in the answer is correct."],
    ["The examples an AI system learns from.", "The examples the AI learns from", "", "The password for the AI"],
    ["Training data can be unfair or incomplete (1), the AI copies those patterns (1), with an example (1).", "If it only learns from some groups, it copies that. For example, it may not recognise some accents.", "Because the data it learns from can be unfair.", "Because the computer has feelings."],
    ["The prompt that states the topic, the audience and the length.", "Explain the water cycle to a 10-year-old in 5 sentences", "", "Tell me about water"],
    ["Adds a clear task (1) and a detail such as audience or format (1).", "Give me 3 healthy snack ideas for school, as a short list.", "Give me snack ideas for school.", "Snacks please"],
    ["Passwords, home address or other personal details.", "My home address and passwords", "", "My favourite colour"],
    ["AI-generated: the hands and the background text are distorted.", "AI-made, the fingers look wrong", "", "Real photo"],
    ["Find who wrote it (1), then compare with a second trusted source (1).", "First check who wrote it, then compare with another trusted website.", "Check who wrote it.", "Share it and see what people say."],
    ["A fake video or audio made by AI to look or sound real.", "A video made by AI that looks like a real person", "", "A very deep video"],
    ["One mark for each correct pair.", "Translate: translator app. Draw: image tool. Questions: chatbot.", "Translate: translator app. Draw: chatbot.", "Chatbot for all of them"],
    ["No, not without saying so. It must be your own work.", "No, it has to be my own words", "", "Yes, it is free to copy"],
    ["The people who build it (1) and the people who use it should check it (1).", "The company that made it, and the user should also check before using it.", "The company that made it.", "Nobody, it is just a machine."],
    ["Read the claim, find the source, compare, then decide.", "Read, find the source, compare with another, decide.", "Find the source, then decide.", "Decide, then share, then read."]
  ];

  var OPEN = [
    {
      guide: "A clear risk (1), why it happens (1), and an example or a way to reduce it (1).",
      levels: [
        ["AI is cool and I use it a lot.", "No risk is named, so there is nothing to award yet."],
        ["Students might cheat with it.", "Names a risk (cheating) but does not explain why it matters or give an example."],
        ["Students may copy AI answers, so they do not really learn the topic.", "Names a risk and explains the effect on learning. No example or way to reduce it."],
        ["Students may copy AI answers and not learn. For example, they fail the test without it. Teachers can ask them to explain in their own words.", "Names the risk, explains it, and gives both an example and a way to reduce it."]
      ]
    },
    {
      guide: "Keeps the meaning (1), uses own words (1), and is clear and complete (1).",
      levels: [
        ["I do not know.", "No rewritten answer is given."],
        ["AI is a computer that learns from data and can sometimes be wrong.", "The meaning is roughly kept, but most of the wording is copied from the original."],
        ["Computers can learn from many examples, but they still make mistakes.", "In own words and mostly correct. Leaves out that people should check the result."],
        ["AI learns from lots of examples to do tasks. It can still be wrong, so a person should check what it says.", "Same meaning, fully in own words, clear and complete."]
      ]
    },
    {
      guide: "A clear view (1), two reasons (2), and one limit or other side (1).",
      levels: [
        ["Maybe.", "No view or reason is given."],
        ["Yes, AI should mark homework.", "Gives a view but no reason."],
        ["Yes, because it is fast and students get results sooner.", "Gives a view with one reason. A second reason and the other side are missing."],
        ["Yes, because it is fast and it treats everyone the same way, so students get feedback sooner.", "Gives a view and two reasons. Does not consider a limit or the other side."],
        ["It can help because it is fast and consistent. But it may misread creative answers, so the teacher should check the open questions.", "Clear view, two reasons and a limit, with a sensible way to handle it."]
      ]
    }
  ];

  var data = window.QuestionListData;

  function picture(width, height, body) {
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + " " + height + '">' + body + "</svg>");
  }

  var bars = [["Ask AI to explain a topic", 63], ["Copy the AI answer directly", 41], ["Check the answer in a book", 22]];
  var chart = '<rect width="640" height="260" fill="#fff"/><text x="24" y="38" font-family="Arial" font-size="19" font-weight="bold" fill="#302574">Class survey: how students use AI for homework</text>' +
    bars.map(function (bar, i) {
      var y = 68 + i * 60;
      return '<text x="24" y="' + (y + 14) + '" font-family="Arial" font-size="15" fill="#4a4f63">' + bar[0] + '</text><rect x="24" y="' + (y + 22) + '" width="' + bar[1] * 8 + '" height="20" rx="4" fill="#0fb0f8"/>' +
        '<text x="' + (32 + bar[1] * 8) + '" y="' + (y + 37) + '" font-family="Arial" font-size="15" font-weight="bold" fill="#302574">' + bar[1] + "%</text>";
    }).join("");
  data.questions[17].passage = "Your school wants to let students use an AI chatbot for homework. The chatbot can explain topics, give examples and write full answers in seconds. Some teachers like it because students can get help at home. Others are worried, because the chatbot sometimes gives wrong facts with great confidence, and it is hard to tell who really wrote an answer.\n\nLook at the class survey below. Then explain one risk of using AI at school. Say why it happens, and give an example or a way to reduce it.";
  data.questions[17].image = picture(640, 260, chart);
  data.questions[17].imageAlt = "Bar chart: 63% ask AI to explain a topic, 41% copy the AI answer directly, 22% check the answer in a book.";

  function handwriting(text) {
    var lines = [""];
    text.split(" ").forEach(function (word) {
      var last = lines.length - 1;
      if ((lines[last] + " " + word).trim().length > 40) lines.push(word);
      else lines[last] = (lines[last] + " " + word).trim();
    });
    var height = Math.max(240, 80 + lines.length * 40);
    var body = '<rect width="640" height="' + height + '" fill="#fbf8ee"/>';
    for (var y = 70; y < height; y += 40) body += '<line x1="0" y1="' + y + '" x2="640" y2="' + y + '" stroke="#c5d6ee"/>';
    body += '<line x1="56" y1="0" x2="56" y2="' + height + '" stroke="#efb4b4"/>';
    body += lines.map(function (line, i) {
      return '<text x="72" y="' + (64 + i * 40) + '" font-family="Segoe Script, Bradley Hand, cursive" font-size="22" fill="#24325c">' + line.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</text>";
    }).join("");
    return picture(640, height, body);
  }

  data.questions.forEach(function (question, index) {
    question.guide = index < CLOSED.length ? CLOSED[index][0] : OPEN[index - CLOSED.length].guide;
  });

  data.students.forEach(function (student, position) {
    student.answers.forEach(function (answer, index) {
      if (answer.state !== "marked" && answer.state !== "pending") return;
      var max = data.questions[index].marks;
      var score = answer.state === "marked" ? answer.earned : 1 + (position % Math.max(1, max - 1));
      if (index < CLOSED.length) {
        answer.reply = CLOSED[index][score === max ? 1 : score > 0 ? 2 : 3];
      } else {
        var level = OPEN[index - CLOSED.length].levels[score];
        answer.reply = level[0];
        if (answer.by === "ai") answer.reason = level[1];
      }
    });
  });

  data.students.filter(function (student) { return student.answers[17].by === "ai"; }).forEach(function (student, i) {
    if (i % 2 === 0) student.answers[17].image = handwriting(student.answers[17].reply);
  });

  data.students.filter(function (s) { return s.status === "submitted"; }).forEach(function (student, n) {
    if (n !== 0 && n !== 1 && n % 4 !== 0) return;
    var earlier = n === 0 ? 2 : 1;
    student.attempts = [];
    for (var k = 0; k < earlier; k++) {
      student.attempts.push({
        pace: 1.4 - k * 0.2, // times the latest attempt's time
        answers: student.answers.map(function (answer, index) {
          var max = data.questions[index].marks;
          var shift = (index + k) % 4 === 0 ? 1 : (index + k) % 3 === 0 ? -1 : 0;
          return { state: "marked", earned: Math.max(0, Math.min(max, (answer.earned || 0) + shift - (k === 0 && index % 5 === 1 ? 1 : 0))) };
        })
      });
    }
  });

  data.withAttempts = function (list, open) {
    return list.reduce(function (out, student) {
      out.push(student);
      if (student.attempts && open[student.name]) {
        student.attempts.concat([{ answers: student.answers, pace: 1 }]).forEach(function (attempt, i) {
          out.push({ name: student.name, attemptNo: i + 1, status: "submitted", answers: attempt.answers, seconds: Math.round(student.seconds * attempt.pace), handRaisedOn: null });
        });
      }
      return out;
    }, []);
  };
})();
