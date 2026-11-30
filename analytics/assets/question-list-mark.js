(function () {
  "use strict";

  var job = null;

  function esc(value) {
    var map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
    return String(value).replace(/[&<>"]/g, function (c) { return map[c]; });
  }

  function marksText(n) { return n + (n === 1 ? " mark" : " marks"); }

  function needsTeacher(answer) { return answer.state === "pending" || (answer.by === "ai" && !answer.checked); }

  function aiNote(answer, max) {
    if (answer.by !== "ai") return "";
    var text = !answer.checked ? "Marked by AI"
      : answer.earned === answer.aiScore ? "Marked by AI · checked by teacher" : "Changed by teacher · AI gave " + answer.aiScore + " / " + max;
    return '<div class="qm-ai' + (answer.checked ? " is-checked" : "") + '"><b>' + text + "</b></div>";
  }

  function nextPending() {
    var list = job.list;
    var start = list.indexOf(job.student);
    for (var step = 1; step <= list.length; step++) {
      var s = list[(start + step) % list.length];
      if (s !== job.student && needsTeacher(s.answers[job.number])) return s;
    }
    return null;
  }

  function extra(number) {
    var q = window.QuestionListData.questions[number];
    return (q.passage ? '<div class="qm-passage">' + q.passage.split("\n\n").map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") + "</div>" : "") +
      (q.image ? zoomable(q.image, q.imageAlt) : "");
  }

  function zoomable(src, alt) {
    return '<button type="button" class="qm-figure" title="Click to enlarge"><img src="' + src + '" alt="' + esc(alt || "") + '"></button>';
  }

  function reply(answer) {
    if (answer.state === "skipped" || !answer.reply) return '<div class="qm-reply"><i>No answer submitted.</i></div>';
    return answer.image ? zoomable(answer.image, "Student’s handwritten answer: " + answer.reply) : '<div class="qm-reply">' + esc(answer.reply) + "</div>";
  }

  function prepare(dialog, number, answer) {
    var q = window.QuestionListData.questions[number];
    dialog.classList.remove("is-marking");
    dialog.classList.toggle("is-long", Boolean(q.passage || q.image || answer.image));
    dialog.scrollTop = 0;
    if (!dialog.dataset.sizeBound) {
      dialog.dataset.sizeBound = "1";
      dialog.addEventListener("close", function () { dialog.classList.remove("is-marking", "is-long"); });
    }
  }

  document.addEventListener("click", function (event) {
    var figure = event.target.closest(".qm-figure");
    if (!figure) return;
    event.stopPropagation();
    var box = document.createElement("dialog");
    box.className = "qm-lightbox";
    box.appendChild(figure.querySelector("img").cloneNode());
    box.addEventListener("click", function (e) { e.stopPropagation(); box.close(); });
    box.addEventListener("close", function () { box.remove(); });
    document.body.appendChild(box);
    box.showModal();
  }, true);

  function summary(dialog, number, students) {
    var question = window.QuestionListData.questions[number];
    var groups = [];
    var total = 0;
    students.forEach(function (student) {
      var a = student.answers[number];
      if (a.state === "none") return;
      var tone = a.state === "pending" ? "pm" : a.state === "skipped" || a.earned === 0 ? "bad" : a.earned === question.marks ? "good" : "warn";
      var text = a.state === "skipped" || !a.reply ? "No Answer" : a.reply;
      var group = groups.filter(function (g) { return g.text === text && g.tone === tone; })[0];
      if (!group) { group = { text: text, tone: tone, count: 0 }; groups.push(group); }
      group.count++;
      total++;
    });
    var order = { good: 0, warn: 1, pm: 2, bad: 3 };
    groups.sort(function (a, b) { return order[a.tone] - order[b.tone] || b.count - a.count; });

    prepare(dialog, number, {});
    dialog.classList.add("is-long");
    dialog.innerHTML =
      '<header><h2 class="qm-sum__title">Question Summary</h2><form method="dialog"><button aria-label="Close">×</button></form></header>' +
      '<label class="qm-sum__show"><input type="checkbox" role="switch" data-qm="show"><span>Show question</span></label>' +
      '<div class="qm-sum__question" hidden><p>' + esc(question.text) + "</p>" + extra(number) + "</div>" +
      '<div class="qm-sum__heading">Answers</div>' +
      (groups.length ? groups.map(function (g) {
        var share = Math.round((g.count / total) * 100);
        return '<div class="qm-sum__answer is-' + g.tone + '" style="--share:' + share + '%"><span>' + esc(g.text) + (g.tone === "pm" ? " <small>Pending marking</small>" : "") +
          "</span><b>" + g.count + (g.count === 1 ? " attempt (" : " attempts (") + share + "%)</b></div>";
      }).join("") : '<p class="qm-sum__empty">No attempts yet.</p>');
    if (!dialog.open) dialog.showModal();
  }

  document.addEventListener("change", function (event) {
    if (event.target.getAttribute("data-qm") !== "show") return;
    event.target.closest("dialog").querySelector(".qm-sum__question").hidden = !event.target.checked;
  });

  function draw() {
    var q = job.question;
    var answer = job.student.answers[job.number];
    var waiting = job.list.filter(function (s) { return needsTeacher(s.answers[job.number]); }).length;
    var next = nextPending();
    var current = answer.state === "marked" ? answer.earned : null;
    var scores = "";
    for (var n = 0; n <= q.marks; n++) {
      scores += '<button type="button" class="qm-score" data-mk-score="' + n + '" aria-pressed="' + (current === n) + '">' + n + "</button>";
    }

    job.dialog.innerHTML =
      '<header><h2>' + esc(q.id) + " <small>Mark answer · " + marksText(q.marks) + '</small></h2><form method="dialog"><button aria-label="Close">×</button></form></header>' +
      '<div class="qm-who"><img src="' + job.avatar + '" alt=""><span><b>' + esc(job.name(job.student)) + "</b><small>" + job.status(job.student) + "</small></span>" +
      (waiting ? '<em class="qm-waiting">' + waiting + " to check on " + esc(q.id) + "</em>" : "") + "</div>" +
      '<div class="qm-cols"><div class="qm-col">' +
      '<p class="qm-question">' + esc(q.text) + "</p>" + extra(job.number) +
      '<h3 class="qm-label">Student’s answer</h3>' + reply(answer) +
      '</div><div class="qm-col">' +
      aiNote(answer, q.marks) +
      '<details class="qm-guide"><summary>' + (window.QuestionListData.questions[job.number].open ? "Expected answer" : "Correct answer") + '</summary><p>' + esc(window.QuestionListData.questions[job.number].guide) + '</p></details>' +
      '<h3 class="qm-label" id="qm-score-label">Marks given</h3>' +
      '<div class="qm-scores" role="group" aria-labelledby="qm-score-label">' + scores + "<span>out of " + q.marks + "</span></div>" +
      '<label class="qm-label" for="qm-comment">Comment to student <small>(optional)</small></label>' +
      '<textarea class="qm-comment" id="qm-comment" rows="2">' + esc(answer.comment || "") + "</textarea>" +
      "</div></div>" +
      '<div class="qm-actions">' +
      '<button type="button" data-mk="back">‹ Back</button>' +
      (next
        ? '<button type="button" class="qm-push" data-mk="save">Save</button><button type="button" class="qm-primary" data-mk="next">Save &amp; next student ›</button>'
        : '<button type="button" class="qm-push qm-primary" data-mk="save">Save mark</button>') +
      "</div>";
    job.dialog.classList.add("is-marking");
    job.dialog.scrollTop = 0;
    setReady(current !== null);
  }

  function setReady(ready) {
    job.dialog.querySelectorAll('[data-mk="save"], [data-mk="next"]').forEach(function (b) { b.disabled = !ready; });
  }

  function save() {
    var picked = job.dialog.querySelector('[data-mk-score][aria-pressed="true"]');
    var answer = job.student.answers[job.number];
    answer.state = "marked";
    if (!answer.by) answer.by = "teacher";
    answer.checked = true;
    answer.earned = Number(picked.dataset.mkScore);
    answer.comment = job.dialog.querySelector(".qm-comment").value.trim();
    job.onSave();
    job.toast("Saved " + job.name(job.student) + ", " + job.question.id + ": " + answer.earned + " / " + job.question.marks + ".");
  }

  function onClick(event) {
    var button = event.target.closest("button");
    if (!button || !job) return;
    if (button.dataset.mkScore !== undefined) {
      job.dialog.querySelectorAll("[data-mk-score]").forEach(function (b) { b.setAttribute("aria-pressed", b === button); });
      setReady(true);
    } else if (button.dataset.mk === "back") {
      job.onBack(job.student);
    } else if (button.dataset.mk === "save") {
      save();
      job.onBack(job.student);
    } else if (button.dataset.mk === "next") {
      var next = nextPending();
      save();
      job.student = next;
      draw();
    }
  }

  window.QuestionListMark = {
    note: aiNote,
    extra: extra,
    reply: reply,
    prepare: prepare,
    summary: summary,
    open: function (options) {
      job = options;
      if (!job.dialog.dataset.markBound) {
        job.dialog.dataset.markBound = "1";
        job.dialog.addEventListener("click", onClick);
      }
      draw();
    }
  };
})();
