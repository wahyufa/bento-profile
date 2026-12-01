(function () {
  "use strict";

  var data = window.QuestionListData;
  var AVATAR = "https://static-contents-smartjen.heyhi.sg/img/profile/user_placeholder.jpg";
  var MIN_STUDENT_COLUMN = 58;
  var SLANT_ROOM = 118;
  var MIN_QUESTION_COLUMN = 38; // narrowest column that still fits "Normal"

  var questions = data.questions.map(function (q, index) {
    var level = q.difficulty < 0.1 ? "Easy" : q.difficulty < 0.22 ? "Normal" : "Hard";
    return { index: index, id: q.id, marks: q.marks, text: q.text, level: level };
  });

  data.students.forEach(function (s, i) {
    s.seconds = s.status === "notStarted" ? null : s.reached * 42 + ((i * 97) % 240);
  });

  [["Faith Liew", "Charlotte Faith Liew Xin Yi"], ["Amelia Loh", "Muhammad Haziq Danial bin Abdullah"],
   ["Sophie Koh", "Priyadarshini Venkataraman"]].forEach(function (pair) {
    data.students.forEach(function (s) { if (s.name === pair[0]) s.name = pair[1]; });
  });

  var STATUSES = [
    { id: "active", label: "Active students", hint: "Opened this worksheet", match: function (s) { return s.status !== "notStarted"; } },
    { id: "live", label: "Live now", hint: "Doing the worksheet right now", match: function (s) { return s.status === "live"; } },
    { id: "idle", label: "Started & away", hint: "", match: function (s) { return s.status === "idle"; } },
    { id: "submitted", label: "Submitted", hint: "", match: function (s) { return s.status === "submitted"; } },
    { id: "notStarted", label: "Not started", hint: "Never opened it", match: function (s) { return s.status === "notStarted"; } },
    { id: "all", label: "All students", hint: "", match: function () { return true; } }
  ];

  var state = {
    rows: "question", audience: "registered", status: "all", page: 1, pageSize: 10, hideNames: false, selected: [], minMax: false, more: {},
    filter: { sortStudents: "random", attemptMinutes: "0", averageScope: "page" },
    studentSort: null,  // { key: question index | "total" | "percent" | "time", dir }
    questionSort: null  // { key: student name | "average", dir }
  };

  var table = document.getElementById("qe-table");
  var area = document.querySelector(".qe-area");
  var toolbar = document.querySelector(".qe-toolbar");
  var note = document.querySelector(".qe-note");
  var dialog = document.getElementById("qe-summary");
  var filterBar = document.querySelector(".report-option--filter-bar");
  var prevButton = filterBar.querySelector('[data-ql="prev"]');
  var nextButton = filterBar.querySelector('[data-ql="next"]');
  var pageInput = filterBar.querySelector('[data-ql="page"]');
  var pageTotal = filterBar.querySelector('[data-ql="pages"]');
  var showButton = filterBar.querySelector('[data-ql="show"]');
  var statusButton = document.getElementById("status-button");
  var statusMenu = document.getElementById("status-menu");
  var searchList = document.getElementById("__BVID__26");
  var searchInput = document.querySelector("#menuSelectStudent .custom-input--search");
  var searchInfo = document.querySelector("#menuSelectStudent .search--info b");
  var empty = document.getElementById("ql-empty");
  var currentList = [];
  var angle = "90";
  try { angle = localStorage.getItem("qe-angle") === "45" ? "45" : "90"; } catch (error) { /* private mode */ }


  function esc(text) {
    return String(text).replace(/[&<>"]/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[char];
    });
  }

  function nameOf(s) {
    return state.hideNames ? "Student " + (data.students.indexOf(s) + 1) : s.name;
  }

  function total(student, items) {
    var earned = 0;
    var possible = 0;
    items.forEach(function (q) {
      var a = student.answers[q.index];
      if (a.state === "marked" || a.state === "skipped") {
        earned += a.earned;
        possible += q.marks;
      }
    });
    return { earned: earned, possible: possible };
  }

  function ratio(student, items) {
    var t = total(student, items);
    return t.possible ? t.earned / t.possible : null;
  }

  function percentOf(list, items) {
    var earned = 0;
    var possible = 0;
    list.forEach(function (s) {
      var t = total(s, items);
      earned += t.earned;
      possible += t.possible;
    });
    return possible ? Math.round((earned / possible) * 100) : null;
  }

  function mean(values) {
    var real = values.filter(function (v) { return v !== null; });
    return real.length ? real.reduce(function (sum, v) { return sum + v; }, 0) / real.length : null;
  }

  function dash(value, suffix) { return value === null ? "–" : value + (suffix || ""); }

  function clock(seconds) {
    if (seconds === null) return "–";
    var s = Math.round(seconds);
    return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
  }

  function fullMarks() {
    return questions.reduce(function (sum, q) { return sum + q.marks; }, 0);
  }

  function summaryOf(s) {
    var earned = total(s, questions).earned;
    var none = s.status === "notStarted";
    return {
      total: none ? null : earned,
      percent: none ? null : Math.round((earned / fullMarks()) * 100),
      time: s.seconds
    };
  }

  function range(list, q) {
    var marks = list.map(function (s) { return s.answers[q.index]; })
      .filter(function (a) { return a.state === "marked" || a.state === "skipped"; })
      .map(function (a) { return a.earned; });
    return marks.length ? [Math.min.apply(null, marks), Math.max.apply(null, marks)] : [null, null];
  }

  function byValue(getValue, dir) {
    return function (a, b) {
      var va = getValue(a);
      var vb = getValue(b);
      if (va === null && vb === null) return 0;
      if (va === null) return 1;
      if (vb === null) return -1;
      return dir === "desc" ? vb - va : va - vb;
    };
  }


  function studentValue(s, key) {
    if (key === "total" || key === "percent" || key === "time") return summaryOf(s)[key];
    return ratio(s, [questions[Number(key)]]);
  }

  function studentList() {
    if (state.audience === "guests") return [];
    var status = STATUSES.filter(function (x) { return x.id === state.status; })[0];
    var minutes = Number(state.filter.attemptMinutes);
    var list = data.students.filter(function (s) {
      if (!status.match(s)) return false;
      if (state.selected.length && state.selected.indexOf(s.name) === -1) return false;
      return !minutes || (s.status !== "notStarted" && s.minutesAgo <= minutes);
    });
    if (state.studentSort) {
      var key = state.studentSort.key;
      return list.sort(byValue(function (s) { return studentValue(s, key); }, state.studentSort.dir));
    }
    var sort = state.filter.sortStudents;
    if (sort === "nameAsc") list.sort(function (a, b) { return a.name.localeCompare(b.name); });
    if (sort === "nameDesc") list.sort(function (a, b) { return b.name.localeCompare(a.name); });
    if (sort === "scoreDesc" || sort === "scoreAsc") {
      list.sort(byValue(function (s) { return summaryOf(s).percent; }, sort === "scoreDesc" ? "desc" : "asc"));
    }
    return list;
  }

  function questionList(averageList) {
    var sort = state.questionSort;
    if (!sort) return questions;
    var student = data.students.filter(function (s) { return s.name === sort.key; })[0];
    return questions.slice().sort(byValue(function (q) {
      return student ? ratio(student, [q]) : percentOf(averageList, [q]);
    }, sort.dir));
  }


  function sortable(kind, key, inner, title, axis) {
    var sort = kind === "students" ? state.studentSort : state.questionSort;
    var active = sort && String(sort.key) === String(key) ? sort.dir : "";
    var icons = axis === "h" ? ["left", "right"] : ["up", "down"];
    return inner + '<span class="qe-arrows qe-arrows--' + axis + '">' + ["asc", "desc"].map(function (dir, i) {
      return '<button type="button" class="qe-arrow' + (active === dir ? " is-on" : "") + '" data-sort="' + kind + '" data-key="' + esc(key) + '" data-dir="' + dir + '" title="' +
        esc(title) + (dir === "desc" ? ", highest first" : ", lowest first") + '"><i class="fe fe-chevron-' + icons[i] + '"></i></button>';
    }).join("") + "</span>";
  }

  var HAND_ICON = "https://elb-onlinequiz.heyhi.sg/images/main/icon-raise-hand.png";

  function inProgress(s) { return s.status === "live" || s.status === "idle"; }

  function currentQuestion(s) {
    if (s.status !== "live") return -1;
    return s.handRaisedOn !== null ? s.handRaisedOn : Math.min(s.reached, data.questions.length - 1);
  }

  function statusText(s) {
    if (s.status === "live") return '<em class="qe-state qe-state--live">Attempting...</em>';
    if (s.status === "idle") return '<em class="qe-state qe-state--away">Quiz Started &amp; Away</em>';
    return "";
  }

  function cellMarks(s, index) {
    return (s.handRaisedOn === index ? '<img class="qe-mark-hand" src="' + HAND_ICON + '" alt="Hand raised">' : "") +
      (currentQuestion(s) === index ? '<i class="qe-mark-now" aria-label="Student is here"></i>' : "");
  }

  function handIcon(index) {
    return data.students.some(function (s) { return s.handRaisedOn === index; })
      ? '<img class="qe-q-hand" src="' + HAND_ICON + '" alt="A student raised a hand here" title="A student raised a hand here">' : "";
  }

  function fullName(name, css) {
    return '<span class="' + css + '" data-fullname="' + esc(name) + '" title="' + esc(name) + '" tabindex="0">' + esc(name) + "</span>";
  }

  function answerCell(s, q) {
    var a = s.answers[q.index];
    var title = esc(nameOf(s)) + " · " + q.id + ": ";
    var tone = "qe-none";
    var text = "–";
    if (a.state === "pending") { tone = "qe-pm"; text = "PM"; title += "pending marking"; }
    else if (a.state === "skipped") { tone = "qe-bad"; text = "NA"; title += "no answer"; }
    else if (a.state === "marked") {
      tone = a.earned === q.marks ? "qe-good" : a.earned === 0 ? "qe-bad" : "qe-warn";
      text = a.earned;
      title += a.earned + " of " + q.marks;
    } else if (s.status === "notStarted") { tone = "qe-nr"; text = "NR"; title += "no record"; }
    else { text = "NA"; title += "not answered yet"; }
    if (inProgress(s)) { tone += " qe-draft"; title += " (not submitted)"; }
    if (currentQuestion(s) === q.index) title += " · student is here";
    if (s.handRaisedOn === q.index) title += " · hand raised";
    var open = s.attemptNo ? "" : ' tabindex="0" data-q="' + q.index + '" data-s="' + data.students.indexOf(s) + '"';
    return '<td class="' + tone + '"' + open + ' title="' + title + '">' + text + cellMarks(s, q.index) + "</td>";
  }

  function moreButton(s) {
    return '<button type="button" class="qe-more" data-more="' + esc(s.name) + '" aria-expanded="' + Boolean(state.more[s.name]) + '" title="' +
      (s.attempts.length + 1) + ' attempts">More</button>';
  }

  function dot(s) {
    return s.status === "live" ? " live" : "";
  }

  function avatar(s) {
    return '<span class="qe-avatar' + dot(s) + '"><img src="' + AVATAR + '" alt=""></span>';
  }

  function info(q) {
    return '<button type="button" class="qe-info" data-info="' + q.index + '" aria-label="Question summary for ' + q.id + '">i</button>';
  }

  function cornerCell(label) {
    return '<th class="qe-corner qe-stick" style="left:0" scope="col"><b>' + label + "</b>" +
      '<span class="qe-tools"><button type="button" class="qe-lower" data-qe="lower">Lower All Hands</button>' +
      '<label><input type="checkbox" role="switch" data-qe="hide"' + (state.hideNames ? " checked" : "") + "><span>Hide Names</span></label></span></th>";
  }

  function averageHead(axis) {
    return '<button type="button" class="qe-minmax" data-qe="minmax" aria-expanded="' + state.minMax + '" title="Show Min and Max">' +
      (axis === "h" ? (state.minMax ? "Hide" : "Min/Max") : '<i class="fe fe-chevron-' + (state.minMax ? "left" : "right") + '"></i>') + "</button>" +
      sortable("questions", "average", '<span class="qe-avg-title">' + (axis === "h" ? "Average" : "Average Score") + "</span>", "Sort questions by average score", axis);
  }

  function columns(widths) {
    var sum = widths.reduce(function (a, b) { return a + b; }, 0);
    table.style.width = sum + "px";
    return "<colgroup>" + widths.map(function (w) { return '<col style="width:' + w + 'px">'; }).join("") + "</colgroup>";
  }


  function renderQuestionRows(page, averageList, width, phone) {
    var labelW = phone ? 140 : Number(area.dataset.side) ? 232 : 260;
    var avgW = phone ? 64 : 80;
    var extraW = state.minMax ? 52 : 0;
    var slant = angle === "45" ? SLANT_ROOM : 0;
    var free = width - labelW - avgW - extraW * 2 - slant;
    var columnW = phone ? Math.max(angle === "45" ? 64 : MIN_STUDENT_COLUMN, MIN_STUDENT_COLUMN) : 88;
    var extra = state.minMax;

    var students = page;
    var retakes = students.some(function (s) { return s.attempts; });
    page = data.withAttempts(students, state.more);

    var widths = [labelW, avgW].concat(extra ? [extraW, extraW] : [], page.map(function () { return columnW; }), slant ? [slant] : []);

    var head = '<tr class="qe-head">' + cornerCell("Question") +
      '<th class="qe-avg qe-stick" style="left:' + labelW + 'px">' + averageHead("v") + "</th>" +
      (extra ? '<th class="qe-sub">Min</th><th class="qe-sub">Max</th>' : "") +
      page.map(function (s, i) {
        if (s.attemptNo) {
          return '<th class="qe-student qe-attempt" scope="col"><span class="qe-namebox"><span class="qe-name">Attempt ' + s.attemptNo + "</span></span>" +
            '<span class="qe-more-space qe-attempt__space"></span></th>';
        }
        return '<th class="qe-student" scope="col" style="z-index:' + (slant ? 60 - i : 3) + '" title="' + esc(nameOf(s)) + '"><span class="qe-namebox"><span class="qe-name">' + fullName(nameOf(s), "qe-nametext") + statusText(s) + "</span></span>" + avatar(s) +
          sortable("questions", s.name, "", "Sort questions by " + nameOf(s) + "'s score", "v") +
          (s.attempts ? moreButton(s) : retakes ? '<span class="qe-more-space"></span>' : "") + "</th>";
      }).join("") + "</tr>";

    var rows = [["total", "Total"], ["percent", "Total %"], ["time", "Spend time"]];
    head += rows.map(function (row, i) {
      var key = row[0];
      var average = mean(averageList.map(function (s) { return summaryOf(s)[key]; }));
      var format = function (v) {
        if (key === "time") return clock(v);
        return dash(v === null ? null : Math.round(v * 10) / 10, key === "percent" ? "%" : "");
      };
      return '<tr class="qe-summary qe-summary--' + i + '"><th class="qe-stick" style="left:0" scope="row">' +
        '<span class="qe-qrow">' + sortable("students", key, "<b>" + row[1] + "</b>", "Sort students by " + row[1], "h") + "</span></th>" +
        '<td class="qe-avg qe-stick" style="left:' + labelW + 'px">' + format(key === "percent" && average !== null ? Math.round(average) : average) + "</td>" +
        (extra ? ["min", "max"].map(function (which) {
          var values = averageList.map(function (x) { return summaryOf(x)[key]; }).filter(function (v) { return v !== null; });
          return '<td class="qe-sub">' + (values.length ? format(Math[which].apply(null, values)) : "–") + "</td>";
        }).join("") : "") +
        page.map(function (s) { return "<td>" + format(summaryOf(s)[key]) + "</td>"; }).join("") + "</tr>";
    }).join("");

    var body = questionList(averageList).map(function (q) {
      var minMax = range(averageList, q);
      return '<tr><th class="qe-stick" style="left:0" scope="row"><span class="qe-qrow">' +
        sortable("students", q.index, '<span class="qe-qid"><b class="qe-qlink" role="button" tabindex="0" data-qinfo="' + q.index + '" title="Open GRAR page">' + q.id + "</b><small>" + q.level + " | " + q.marks + (q.marks === 1 ? " Mark" : " Marks") + "</small></span>", "Sort students by " + q.id, "h") +
        handIcon(q.index) + info(q) + "</span></th>" +
        '<td class="qe-avg qe-stick" style="left:' + labelW + 'px">' + dash(percentOf(averageList, [q]), "%") + "</td>" +
        (extra ? '<td class="qe-sub">' + dash(minMax[0]) + '</td><td class="qe-sub">' + dash(minMax[1]) + "</td>" : "") +
        page.map(function (s) { return answerCell(s, q); }).join("") + "</tr>";
    }).join("");

    table.innerHTML = columns(widths) + "<thead>" + head + "</thead><tbody>" + body + "</tbody>";
    if (slant) {
      Array.prototype.forEach.call(table.rows, function (row) {
        var cell = document.createElement(row.parentElement.tagName === "THEAD" ? "th" : "td");
        cell.className = "qe-spacer";
        row.append(cell);
      });
    }
  }


  function renderStudentRows(list, averageList, width, phone) {
    var labelW = phone ? 150 : width > 1200 ? 250 : 220;
    if (!phone && list.some(function (s) { return s.attempts; })) labelW += 46;
    var sumW = 54;
    var shown = questionList(averageList);
    var columnW = phone ? MIN_QUESTION_COLUMN : 48;
    var widths = [labelW].concat(shown.map(function () { return columnW; }), [sumW, sumW, sumW]);
    var right = function (i) { return phone ? "" : ' qe-stick qe-end" style="right:' + (2 - i) * sumW + "px"; };

    var head = '<tr class="qe-head">' + cornerCell("Student") +
      shown.map(function (q) {
        return '<th class="qe-question" scope="col">' + handIcon(q.index) + '<b class="qe-qlink" role="button" tabindex="0" data-qinfo="' + q.index + '" title="Open GRAR page">' + q.id + "</b><small>" + q.marks + "m</small><small>" + q.level + "</small>" + info(q) +
          sortable("students", q.index, "", "Sort students by " + q.id, "v") + "</th>";
      }).join("") +
      [["total", "Total"], ["percent", "%"], ["time", "Time"]].map(function (col, i) {
        return '<th class="qe-sum' + right(i) + '">' + sortable("students", col[0], "<b>" + col[1] + "</b>", "Sort students by " + col[1], "v") + "</th>";
      }).join("") + "</tr>";

    var summaries = averageList.map(summaryOf);
    var avgTotal = mean(summaries.map(function (x) { return x.total; }));
    var avgPercent = mean(summaries.map(function (x) { return x.percent; }));
    var aggregate = [["Average", function (q) { return dash(percentOf(averageList, [q]), "%"); }]];
    if (state.minMax) {
      aggregate.push(["Min", function (q) { return dash(range(averageList, q)[0]); }]);
      aggregate.push(["Max", function (q) { return dash(range(averageList, q)[1]); }]);
    }
    head += aggregate.map(function (row, i) {
      var tail = i === 0
        ? [dash(avgTotal === null ? null : Math.round(avgTotal * 10) / 10), dash(avgPercent === null ? null : Math.round(avgPercent), "%"), clock(mean(summaries.map(function (x) { return x.time; })))]
        : ["total", "percent", "time"].map(function (key) {
          var values = summaries.map(function (x) { return x[key]; }).filter(function (v) { return v !== null; });
          if (!values.length) return "–";
          var v = Math[row[0] === "Min" ? "min" : "max"].apply(null, values);
          return key === "time" ? clock(v) : v + (key === "percent" ? "%" : "");
        });
      return '<tr class="qe-summary qe-summary--' + i + '"><th class="qe-stick" style="left:0" scope="row">' +
        (i === 0 ? '<span class="qe-avgrow">' + averageHead("h") + "</span>" : "<span>" + row[0] + "</span>") + "</th>" +
        shown.map(function (q) { return "<td>" + row[1](q) + "</td>"; }).join("") +
        tail.map(function (value, c) { return '<td class="qe-sum' + right(c) + '">' + value + "</td>"; }).join("") + "</tr>";
    }).join("");

    var retakes = list.some(function (s) { return s.attempts; });
    var body = data.withAttempts(list, state.more).map(function (s) {
      var sum = summaryOf(s);
      var label = s.attemptNo
        ? '<th class="qe-stick qe-attempt" style="left:0" scope="row"><span class="qe-attempt__label">Attempt ' + s.attemptNo + "</span></th>"
        : '<th class="qe-stick" style="left:0" scope="row" title="' + esc(nameOf(s)) + '"><span class="qe-qrow">' + avatar(s) +
          sortable("questions", s.name, '<span class="qe-rowname">' + fullName(nameOf(s), "qe-nametext") + statusText(s) + "</span>", "Sort questions by " + nameOf(s) + "'s score", "h") +
          (s.attempts ? moreButton(s) : retakes ? '<span class="qe-more-slot"></span>' : "") + "</span></th>";
      return "<tr>" + label +
        shown.map(function (q) { return answerCell(s, q); }).join("") +
        [dash(sum.total), dash(sum.percent, "%"), clock(sum.time)].map(function (value, c) {
          return '<td class="qe-sum' + right(c) + '">' + value + "</td>";
        }).join("") + "</tr>";
    }).join("");

    table.innerHTML = columns(widths) + "<thead>" + head + "</thead><tbody>" + body + "</tbody>";
  }


  function renderNote() {
    var parts = [];
    var way = function (dir) { return dir === "desc" ? ", highest first" : ", lowest first"; };
    if (state.studentSort) {
      var key = state.studentSort.key;
      var label = { total: "Total", percent: "Total %", time: "Spend time" }[key] || questions[Number(key)].id;
      parts.push("Students by " + label + way(state.studentSort.dir));
    }
    if (state.questionSort) {
      var student = data.students.filter(function (s) { return s.name === state.questionSort.key; })[0];
      parts.push("Questions by " + (student ? nameOf(student) + "'s score" : "average score") + way(state.questionSort.dir));
    }
    note.hidden = !parts.length;
    note.innerHTML = parts.length ? "Sorted: " + esc(parts.join(" · ")) + ' <button type="button" class="qe-link" data-qe="reset">Reset order</button>' : "";
  }

  function render() {
    var scroll = table.parentElement;
    var left = scroll.scrollLeft;
    var top = scroll.scrollTop;
    currentList = studentList();
    var phone = window.innerWidth < 760;
    var styles = getComputedStyle(area);
    var width = area.clientWidth - parseFloat(styles.paddingLeft) - parseFloat(styles.paddingRight) - 2 - 16 - (Number(area.dataset.side) || 0);

    scroll.hidden = !currentList.length;
    empty.hidden = currentList.length > 0;
    empty.textContent = state.audience === "guests" ? "No guest attempts on this worksheet." : "No students match this status.";
    var pages = Math.max(1, Math.ceil(currentList.length / state.pageSize));
    state.page = Math.max(1, Math.min(state.page, pages));
    var pageList = currentList.slice((state.page - 1) * state.pageSize, state.page * state.pageSize);
    pageInput.value = state.page;
    pageInput.max = pages;
    pageTotal.textContent = " / " + pages;
    prevButton.classList.toggle("disabled", state.page <= 1);
    nextButton.classList.toggle("disabled", state.page >= pages);
    var averageList = state.filter.averageScope === "all" ? currentList : pageList;
    if (currentList.length) {
      if (state.rows === "question") renderQuestionRows(pageList, averageList, width, phone);
      else renderStudentRows(pageList, averageList, width, phone);
    }

    table.dataset.rows = state.rows;
    table.dataset.angle = angle;
    var headRow = table.querySelector(".qe-head");
    if (headRow) area.style.setProperty("--qe-head", headRow.offsetHeight + "px");
    scroll.scrollLeft = left;
    scroll.scrollTop = top;
    renderNote();
    document.querySelector('[data-ql="hands"]').textContent = data.students.filter(function (s) { return s.handRaisedOn !== null; }).length;
    document.dispatchEvent(new CustomEvent("qe:render"));
  }


  function openSummary(q) {
    window.QuestionListMark.summary(dialog, q.index, currentList);
  }

  dialog.addEventListener("click", function (event) { if (event.target === dialog) dialog.close(); });

  function openAnswer(s, number) {
    var q = questions[number];
    var a = s.answers[number];
    var status = s.status === "live" ? "Attempting" : s.status === "idle" ? "Quiz started & away" : s.status === "submitted" ? "Submitted" : "Not opened";
    var tone = "qe-none";
    var result = "Not answered yet";
    if (a.state === "pending") { tone = "qe-pm"; result = "Pending marking"; }
    else if (a.state === "skipped") { tone = "qe-bad"; result = "No answer"; }
    else if (a.state === "marked") {
      tone = a.earned === q.marks ? "qe-good" : a.earned === 0 ? "qe-bad" : "qe-warn";
      result = a.earned + " / " + q.marks + (q.marks === 1 ? " mark" : " marks");
    } else if (s.status === "notStarted") result = "No record";

    var answers = currentList.map(function (x) { return x.answers[number]; });
    var count = function (test) { return answers.filter(test).length; };
    var spread = [
      ["qe-good", "Full marks", count(function (x) { return x.state === "marked" && x.earned === q.marks; }), true],
      ["qe-warn", "Part marks", count(function (x) { return x.state === "marked" && x.earned > 0 && x.earned < q.marks; }), q.marks > 1],
      ["qe-bad", "No marks", count(function (x) { return x.state === "skipped" || (x.state === "marked" && x.earned === 0); }), true],
      ["qe-pm", "Pending marking", count(function (x) { return x.state === "pending"; })],
      ["qe-none", "Not reached", count(function (x) { return x.state === "none"; })]
    ].filter(function (g) { return g[2] || g[3]; });

    window.QuestionListMark.prepare(dialog, number, a);
    var canMark = a.state === "marked" || a.state === "pending" || a.state === "skipped";
    dialog.innerHTML =
      '<header><h2 id="qe-summary-title">' + q.id + " <small>" + q.level + " · " + q.marks + (q.marks === 1 ? " Mark" : " Marks") + '</small></h2><form method="dialog"><button aria-label="Close">×</button></form></header>' +
      '<div class="qe-who-card">' + '<img src="' + AVATAR + '" alt="">' + "<span><b>" + esc(nameOf(s)) + "</b><small>" + status + " · " + clock(s.seconds) + " on this worksheet</small></span></div>" +
      '<p class="qe-question-text">' + esc(q.text) + "</p>" +
      window.QuestionListMark.extra(number) +
      (a.reply ? '<div class="qm-reply--popup">' + window.QuestionListMark.reply(a) + "</div>" : "") +
      '<div class="qe-answer ' + tone + '"><span>Result</span><span>' + result + "</span></div>" +
      window.QuestionListMark.note(a, q.marks) +
      "<h3>Class on this question</h3>" + spread.map(function (g) {
        return '<div class="qe-spread"><i class="' + g[0] + '"></i><span>' + g[1] + "</span><b>" + g[2] + "</b></div>";
      }).join("") +
      '<div class="qe-actions">' +
      '<button type="button" data-answer-step="-1"' + (number === 0 ? " disabled" : "") + ">‹ Previous question</button>" +
      '<button type="button" data-answer-step="1"' + (number === data.questions.length - 1 ? " disabled" : "") + ">Next question ›</button>" +
      (canMark ? '<button type="button" class="qe-primary" data-answer-mark>' + (a.by === "ai" && !a.checked ? "Check AI mark" : a.state === "marked" ? "Edit mark" : "Mark answer") + "</button>" : "") + "</div>";
    dialog.dataset.student = data.students.indexOf(s);
    dialog.dataset.question = number;
    if (!dialog.open) dialog.showModal();
  }

  dialog.addEventListener("click", function (event) {
    var button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.answerStep) openAnswer(data.students[Number(dialog.dataset.student)], Number(dialog.dataset.question) + Number(button.dataset.answerStep));
    if (button.hasAttribute("data-answer-mark")) markAnswer(data.students[Number(dialog.dataset.student)], Number(dialog.dataset.question));
  });

  function markAnswer(student, number) {
    var question = questions[number];
    window.QuestionListMark.open({
      dialog: dialog, number: number, student: student, question: question, list: currentList,
      name: nameOf, avatar: AVATAR, toast: toast,
      status: function (s) { return s.status === "live" ? "Attempting" : s.status === "idle" ? "Quiz started & away" : "Submitted"; },
      onSave: function () { render(); },
      onBack: function (s) { openAnswer(s, number); }
    });
  }

  function answerFrom(event) {
    var cell = event.target.closest("td[data-q][data-s]");
    if (!cell || !table.contains(cell)) return false;
    openAnswer(data.students[Number(cell.dataset.s)], Number(cell.dataset.q));
    return true;
  }
  if (document.body.dataset.qeVariant !== "g") {
  table.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && answerFrom(event)) event.preventDefault();
  });
  table.addEventListener("click", function (event) {
    if (!event.target.closest("button")) answerFrom(event);
  });
  }


  function toast(message) {
    var box = document.querySelector(".ql-toast");
    if (!box) {
      box = document.createElement("div");
      box.className = "ql-toast";
      box.setAttribute("role", "status");
      document.body.append(box);
    }
    box.textContent = message;
    box.hidden = false;
    clearTimeout(box.timer);
    box.timer = setTimeout(function () { box.hidden = true; }, 3000);
  }

  filterBar.querySelectorAll("[data-audience]").forEach(function (button) {
    button.addEventListener("click", function () {
      state.audience = button.dataset.audience;
      state.page = 1;
      filterBar.querySelectorAll("[data-audience]").forEach(function (b) { b.setAttribute("aria-pressed", b === button); });
      render();
    });
  });

  prevButton.addEventListener("click", function () { if (state.page > 1) { state.page--; render(); } });
  nextButton.addEventListener("click", function () { state.page++; render(); });
  pageInput.addEventListener("change", function () { state.page = Number(pageInput.value) || 1; render(); });
  showButton.nextElementSibling.addEventListener("click", function (event) {
    var item = event.target.closest(".dropdown-item");
    if (!item) return;
    state.pageSize = Number(item.textContent.replace(/\D/g, ""));
    state.page = 1;
    showButton.textContent = "Show: " + state.pageSize;
    closeMenus(null);
    render();
  });

  area.addEventListener("keydown", function (event) {
    var link = event.target.closest(".qe-qlink");
    if (link && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); link.click(); }
  });
  area.addEventListener("click", function (event) {
    var qlink = event.target.closest(".qe-qlink");
    if (qlink) {
      toast("Mockup: opens the GRAR page for " + questions[Number(qlink.dataset.qinfo)].id + ".");
      return;
    }
    var button = event.target.closest("button");
    if (!button || dialog.contains(button)) return;
    var d = button.dataset;

    if (d.sort) {
      var slot = d.sort === "students" ? "studentSort" : "questionSort";
      var now = state[slot];
      var same = now && String(now.key) === d.key && now.dir === d.dir;
      state[slot] = same ? null : { key: d.key, dir: d.dir };
      if (slot === "studentSort") state.page = 1;
    } else if (d.info) {
      if (window.QuestionListE.onInfo) window.QuestionListE.onInfo(Number(d.info));
      else openSummary(questions[Number(d.info)]);
      return;
    } else if (d.rows) {
      state.rows = d.rows;
      state.page = 1;
      table.parentElement.scrollTo(0, 0);
    } else if (d.more) state.more[d.more] = !state.more[d.more];
    else if (d.qe === "minmax") state.minMax = !state.minMax;
    else if (d.qe === "reset") { state.studentSort = null; state.questionSort = null; }
    else if (d.qe === "lower") {
      data.students.forEach(function (s) { s.handRaisedOn = null; });
      toast("All hands lowered.");
    } else return;

    toolbar.querySelectorAll("[data-rows]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.dataset.rows === state.rows);
    });
    render();
  });

  area.addEventListener("change", function (event) {
    if (event.target.dataset.qe !== "hide") return;
    state.hideNames = event.target.checked;
    render();
  });


  function renderStatusMenu() {
    statusButton.textContent = STATUSES.filter(function (s) { return s.id === state.status; })[0].label;
    statusMenu.innerHTML = STATUSES.map(function (status) {
      return '<a href="javascript:;" class="dropdown-item ql-status__item' + (status.id === state.status ? " active" : "") + '" data-status="' + status.id + '">' +
        "<span>" + status.label + (status.hint ? "<small>" + status.hint + "</small>" : "") + "</span><b>" + data.students.filter(status.match).length + "</b></a>";
    }).join("");
  }

  function renderSearchList() {
    var query = searchInput.value.trim().toLowerCase();
    searchList.innerHTML = data.students
      .filter(function (s) { return !query || s.name.toLowerCase().indexOf(query) !== -1; })
      .map(function (s, index) {
        var id = "qe-student-" + index;
        var checked = state.selected.indexOf(s.name) !== -1 ? " checked" : "";
        return '<div><div class="custom-control custom-checkbox"><input type="checkbox" class="custom-control-input" value="' + esc(s.name) + '" id="' + id + '"' + checked + ">" +
          '<label class="custom-control-label" for="' + id + '">' + esc(s.name) + "</label></div></div>";
      }).join("");
    searchInfo.textContent = state.selected.length + " selected students";
  }

  function closeMenus(except) {
    document.querySelectorAll(".report-option--filter-bar .dropdown-menu.show").forEach(function (menu) {
      if (menu !== except) menu.classList.remove("show");
    });
  }

  document.querySelectorAll(".report-option--filter-bar .dropdown > button").forEach(function (button) {
    button.addEventListener("click", function (event) {
      event.stopPropagation();
      var menu = button.nextElementSibling;
      closeMenus(menu);
      menu.classList.toggle("show");
      button.setAttribute("aria-expanded", menu.classList.contains("show"));
    });
  });
  document.querySelectorAll(".report-option--filter-bar .dropdown-menu").forEach(function (menu) {
    menu.addEventListener("click", function (event) { event.stopPropagation(); });
  });
  document.addEventListener("click", function () { closeMenus(null); });
  document.addEventListener("keydown", function (event) { if (event.key === "Escape") closeMenus(null); });

  statusMenu.addEventListener("click", function (event) {
    var item = event.target.closest("[data-status]");
    if (!item) return;
    state.status = item.dataset.status;
    state.page = 1;
    closeMenus(null);
    renderStatusMenu();
    render();
  });

  searchInput.addEventListener("input", renderSearchList);
  searchList.addEventListener("change", function (event) {
    var name = event.target.value;
    if (event.target.checked) state.selected.push(name);
    else state.selected = state.selected.filter(function (n) { return n !== name; });
    searchInfo.textContent = state.selected.length + " selected students";
  });
  var searchMenu = document.getElementById("menuSelectStudent");
  searchMenu.querySelector(".btn-primary").addEventListener("click", function () { state.page = 1; closeMenus(null); render(); });
  searchMenu.querySelector(".link-st a").addEventListener("click", function () { state.selected = []; renderSearchList(); render(); });

  document.querySelector('[data-ql="filter"]').addEventListener("click", function () {
    window.QuestionListFilter.open(state.filter, function (values) {
      state.filter = values;
      state.studentSort = null;
      state.page = 1;
      render();
    });
  });
  document.querySelector(".report-option--filter-bar .bg-blue").addEventListener("click", function () {
    toast("Mockup: the report downloads with the same student status filter.");
  });

  var resizeTimer = null;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(render, 120);
  });

  document.querySelectorAll("[data-angle-pick]").forEach(function (button) {
    button.setAttribute("aria-pressed", button.dataset.anglePick === angle);
    button.addEventListener("click", function () {
      angle = button.dataset.anglePick;
      try { localStorage.setItem("qe-angle", angle); } catch (error) { /* private mode */ }
      document.querySelectorAll("[data-angle-pick]").forEach(function (b) { b.setAttribute("aria-pressed", b === button); });
      render();
    });
  });

  window.QuestionListE = {
    state: state, questions: questions, render: render, toast: toast, esc: esc, nameOf: nameOf, total: total,
    percentOf: percentOf, summaryOf: summaryOf, avatar: avatar, clock: clock,
    list: function () { return currentList; },
    onInfo: null,
    refreshControls: function () { renderStatusMenu(); renderSearchList(); }
  };

  function pinControls() {
    var wrap = document.createElement("div");
    wrap.className = "qe-controls";
    var sentinel = document.createElement("div");
    area.prepend(sentinel, wrap);
    wrap.append(filterBar, toolbar);
    document.body.classList.add("qe-pinned");
    var box = table.parentElement;
    var stuck = false;

    function headerBottom() {
      var bottom = 0;
      document.querySelectorAll(".nav-bg, .performance-tabs").forEach(function (el) {
        if (getComputedStyle(el).position === "fixed" && el.offsetHeight) bottom = Math.max(bottom, el.getBoundingClientRect().bottom);
      });
      return bottom;
    }

    function update() {
      var top = headerBottom();
      var next = window.innerWidth >= 1200 && sentinel.getBoundingClientRect().top < top - 1;
      if (next !== stuck) {
        var full = wrap.offsetHeight;
        stuck = next;
        wrap.classList.toggle("is-stuck", stuck);
        closeMenus(null);
        wrap.style.marginBottom = stuck ? Math.max(0, full - wrap.offsetHeight) + "px" : "";
      }
      var stickAt = top + (stuck ? wrap.offsetHeight : 0);
      area.style.setProperty("--qe-top", top + "px");
      area.style.setProperty("--qe-stick", stickAt + "px");

      var compact = !window.matchMedia("(max-width: 760px)").matches && table.getBoundingClientRect().top < stickAt - 4;
      if (compact !== area.classList.contains("qe-compact")) {
        var tall = table.offsetHeight;
        area.classList.toggle("qe-compact", compact);
        box.style.marginBottom = "";
        if (compact) {
          var shrunk = tall - table.offsetHeight;
          var shrinkAt = window.scrollY + table.getBoundingClientRect().top - (stickAt - 4);
          var maxScroll = document.documentElement.scrollHeight - window.innerHeight;
          var keep = Math.max(0, Math.min(shrunk, shrinkAt + 8 - maxScroll));
          if (keep) box.style.marginBottom = keep + "px";
        }
        var headRow = table.querySelector(".qe-head");
        if (headRow) area.style.setProperty("--qe-head", headRow.offsetHeight + "px");
      }

      var shift = 0;
      if (box.classList.contains("qe-wide") && table.tHead) {
        var room = table.offsetHeight - table.tHead.offsetHeight - 48;
        shift = Math.max(0, Math.min(room, stickAt - table.getBoundingClientRect().top));
      }
      table.style.setProperty("--qe-shift", shift + "px");
    }

    function fit() {
      box.classList.remove("qe-wide");
      area.classList.remove("qe-overflow");
      window.pinPageSideways(area, false); // measure the page width, not the table's
      var styles = getComputedStyle(area);
      var room = area.clientWidth - parseFloat(styles.paddingLeft) - parseFloat(styles.paddingRight);
      var narrow = window.matchMedia("(max-width: 760px)").matches;
      box.classList.toggle("qe-wide", narrow && table.offsetWidth > room + 1);
      area.classList.toggle("qe-overflow", !narrow && table.offsetWidth > room + 1);
      window.pinPageSideways(area, area.classList.contains("qe-overflow"));
      update();
    }

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    document.addEventListener("qe:render", fit);
    fit();
  }

  renderStatusMenu();
  renderSearchList();
  render();
  if (!document.body.dataset.qeVariant) pinControls();
  requestAnimationFrame(render);
})();
