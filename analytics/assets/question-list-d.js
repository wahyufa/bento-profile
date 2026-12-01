(function () {
  "use strict";

  var data = window.QuestionListData;
  var MIN_COLUMN = 80;
  var AVATAR = "https://static-contents-smartjen.heyhi.sg/img/profile/user_placeholder.jpg";

  [["Faith Liew", "Charlotte Faith Liew Xin Yi"], ["Amelia Loh", "Muhammad Haziq Danial bin Abdullah"],
   ["Sophie Koh", "Priyadarshini Venkataraman"]].forEach(function (pair) {
    data.students.forEach(function (s) { if (s.name === pair[0]) s.name = pair[1]; });
  });
  data.students.forEach(function (s, i) {
    s.seconds = s.status === "notStarted" ? null : s.reached * 42 + ((i * 97) % 240);
  });

  var PARTS = [1, 4, 3, 1, 5, 3, 3];
  var groups = [];
  var cursor = 0;
  PARTS.forEach(function (count, groupIndex) {
    var number = groupIndex + 1;
    var items = [];
    for (var p = 0; p < count; p++) {
      var question = data.questions[cursor];
      items.push({ index: cursor, label: "Q" + number + (count > 1 ? String.fromCharCode(65 + p) : ""), question: question });
      cursor++;
    }
    groups.push({ label: "Q" + number, items: items, open: true });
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
    status: "all", page: 1, perPage: 10, hideNames: false, selected: [], more: {},
    rows: "question", audience: "registered", minMax: false,
    filter: { sortStudents: "random", attemptMinutes: "0", averageScope: "page" },
    studentsByQuestion: null,
    questionOrder: null
  };

  var table = document.getElementById("qd-table");
  var toolbar = document.querySelector(".qd-toolbar");
  var statusButton = document.getElementById("status-button");
  var statusMenu = document.getElementById("status-menu");
  var searchList = document.getElementById("__BVID__26");
  var searchInput = document.querySelector("#menuSelectStudent .custom-input--search");
  var searchInfo = document.querySelector("#menuSelectStudent .search--info b");
  var rangeLabel = document.querySelector('[data-qd="range"]');
  var prevButton = document.querySelector('[data-qd="prev"]');
  var nextButton = document.querySelector('[data-qd="next"]');
  var pager = document.querySelector(".qd-pager");
  var handCount = document.querySelector('[data-ql="hands"]');
  var sortNote = document.createElement("span");
  sortNote.className = "qd-sort-note";
  sortNote.hidden = true;
  document.querySelector(".qd-toolbar__left").append(sortNote);


  function escapeHtml(text) {
    return String(text).replace(/[&<>"]/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[char];
    });
  }

  function statusById(id) { return STATUSES.filter(function (s) { return s.id === id; })[0]; }

  function tone(earned, possible) {
    if (earned === possible) return "good";
    if (earned === 0) return "bad";
    return "warn";
  }

  function total(student, items) {
    var earned = 0;
    var possible = 0;
    var pending = 0;
    items.forEach(function (item) {
      var answer = student.answers[item.index];
      if (answer.state === "marked" || answer.state === "skipped") {
        earned += answer.earned;
        possible += item.question.marks;
      }
      if (answer.state === "pending") pending++;
    });
    return { earned: earned, possible: possible, pending: pending };
  }

  function marksOf(items) {
    return items.reduce(function (sum, item) { return sum + item.question.marks; }, 0);
  }

  function percentOf(list, items) {
    var earned = 0;
    var possible = 0;
    list.forEach(function (student) {
      var t = total(student, items);
      earned += t.earned;
      possible += t.possible;
    });
    return possible ? Math.round((earned / possible) * 100) : null;
  }

  function ratio(student, items) {
    var t = total(student, items);
    return t.possible ? t.earned / t.possible : null;
  }

  function level(question) { return question.difficulty < 0.1 ? "Easy" : question.difficulty < 0.22 ? "Normal" : "Hard"; }

  function clock(seconds) {
    if (seconds === null) return "–";
    var value = Math.round(seconds);
    return String(Math.floor(value / 60)).padStart(2, "0") + ":" + String(value % 60).padStart(2, "0");
  }

  function meanTime(list) {
    var times = list.map(function (s) { return s.seconds; }).filter(function (v) { return v !== null; });
    return times.length ? times.reduce(function (a, b) { return a + b; }, 0) / times.length : null;
  }

  function extreme(list, items, which) {
    var values = list.map(function (s) { return total(s, items); }).filter(function (t) { return t.possible; }).map(function (t) { return t.earned; });
    return values.length ? Math[which].apply(null, values) : "–";
  }

  function studentByName(name) { return data.students.filter(function (s) { return s.name === name; })[0]; }

  function displayName(s) { return state.hideNames ? "Student " + (data.students.indexOf(s) + 1) : s.name; }

  function itemsForKey(key) {
    if (String(key).charAt(0) === "g") return groups[Number(key.slice(1))].items;
    return [allItems()[Number(key)]];
  }

  function allItems() {
    return groups.reduce(function (list, g) { return list.concat(g.items); }, []);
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

  function filteredStudents() {
    if (state.audience === "guests") return [];
    var status = statusById(state.status);
    var minutes = Number(state.filter.attemptMinutes);
    var list = data.students
      .filter(function (s) { return status.match(s); })
      .filter(function (s) { return !state.selected.length || state.selected.indexOf(s.name) !== -1; })
      .filter(function (s) { return !minutes || (s.status !== "notStarted" && s.minutesAgo <= minutes); });

    var all = allItems();
    if (state.studentsByQuestion) {
      if (state.studentsByQuestion.key === "time") return list.sort(byValue(function (s) { return s.seconds; }, state.studentsByQuestion.dir));
      if (state.studentsByQuestion.key === "marks") return list.sort(byValue(SUMMARY[0].value, state.studentsByQuestion.dir));
      if (state.studentsByQuestion.key === "total") return list.sort(byValue(SUMMARY[1].value, state.studentsByQuestion.dir));
      var items = itemsForKey(state.studentsByQuestion.key);
      return list.sort(byValue(function (s) { return ratio(s, items); }, state.studentsByQuestion.dir));
    }
    var sort = state.filter.sortStudents;
    if (sort === "nameAsc") return list.sort(function (a, b) { return a.name.localeCompare(b.name); });
    if (sort === "nameDesc") return list.sort(function (a, b) { return b.name.localeCompare(a.name); });
    if (sort === "scoreDesc" || sort === "scoreAsc") {
      return list.sort(byValue(SUMMARY[1].value, sort === "scoreDesc" ? "desc" : "asc"));
    }
    return list; // "Random" = the order the server sends (sample data is shuffled)
  }


  var HAND_ICON = "https://elb-onlinequiz.heyhi.sg/images/main/icon-raise-hand.png";

  function inProgress(s) { return s.status === "live" || s.status === "idle"; }

  function currentQuestion(s) {
    if (s.status !== "live") return -1;
    return s.handRaisedOn !== null ? s.handRaisedOn : Math.min(s.reached, data.questions.length - 1);
  }

  function statusText(s) {
    if (s.status === "live") return '<em class="qd-state qd-state--live">Attempting...</em>';
    if (s.status === "idle") return '<em class="qd-state qd-state--away" title="Quiz Started &amp; Away">Started &amp; away</em>';
    return "";
  }

  function cellMarks(s, index) {
    return (s.handRaisedOn === index ? '<img class="qd-mark-hand" src="' + HAND_ICON + '" alt="Hand raised">' : "") +
      (currentQuestion(s) === index ? '<i class="qd-mark-now" aria-label="Student is here"></i>' : "");
  }

  function handIcon(index) {
    return data.students.some(function (s) { return s.handRaisedOn === index; })
      ? '<img class="qd-q-hand" src="' + HAND_ICON + '" alt="A student raised a hand here" title="A student raised a hand here">' : "";
  }

  function cellData(student, index) {
    return student.attemptNo ? "" : ' tabindex="0" data-q="' + index + '" data-s="' + data.students.indexOf(student) + '"';
  }

  function fullName(name, css) {
    return '<span class="' + css + '" data-fullname="' + escapeHtml(name) + '" title="' + escapeHtml(name) + '" tabindex="0">' + escapeHtml(name) + "</span>";
  }

  function answerCell(student, item) {
    var answer = student.answers[item.index];
    var marks = item.question.marks;
    var title = escapeHtml(student.name) + " · " + item.label + ": ";
    var tone_ = "qd-empty";
    var text = "NA";
    if (answer.state === "none" && student.status === "notStarted") return '<td class="qd-cell qd-nr"' + cellData(student, item.index) + ' title="' + title + 'no record">NR</td>';
    if (answer.state === "none") title += "not answered yet";
    else if (answer.state === "pending") { tone_ = "qd-pm"; text = "PM"; title += "pending marking"; }
    else if (answer.state === "skipped") { tone_ = "qd-bad"; title += "no answer"; }
    else {
      tone_ = "qd-" + tone(answer.earned, marks);
      text = answer.earned + "/" + marks;
      title += answer.earned + " of " + marks;
    }
    if (inProgress(student)) { tone_ += " qd-draft"; title += " (not submitted)"; }
    if (currentQuestion(student) === item.index) title += " · student is here";
    return '<td class="qd-cell ' + tone_ + '"' + cellData(student, item.index) + ' title="' + title + '">' + text + cellMarks(student, item.index) + "</td>";
  }

  function groupCell(student, group) {
    if (student.status === "notStarted") return '<td class="qd-cell qd-group-cell qd-nr">NR</td>';
    var t = total(student, group.items);
    var draft = inProgress(student) ? " qd-draft" : "";
    var marks = group.open ? "" : group.items.map(function (item) { return cellMarks(student, item.index); }).join("");
    if (!t.possible && !t.pending) return '<td class="qd-cell qd-group-cell qd-empty' + draft + '">NA' + marks + "</td>";
    if (!t.possible) return '<td class="qd-cell qd-group-cell qd-pm' + draft + '">PM' + marks + "</td>";
    var full = marksOf(group.items);
    var percent = Math.round((t.earned / full) * 100);
    var band = percent >= 75 ? "good" : percent > 50 ? "warn" : "bad";
    return '<td class="qd-cell qd-group-cell qd-' + band + draft + '" title="' + escapeHtml(student.name) + " · " + group.label + ": " + t.earned + " of " + full + '">' +
      t.earned + "/" + full + marks + "</td>";
  }

  function moreButton(s) {
    return '<button type="button" class="qd-more" data-more="' + escapeHtml(s.name) + '" aria-expanded="' + Boolean(state.more[s.name]) + '" title="' +
      (s.attempts.length + 1) + ' attempts">More</button>';
  }

  function averageCell(percent) {
    return '<td class="qd-avg-cell">' + (percent === null ? "–" : percent + "%") + "</td>";
  }


  function sortPair(by, label) {
    var active = state.questionOrder && state.questionOrder.by === by ? state.questionOrder.dir : "";
    return (
      '<span class="qd-sort" role="group" aria-label="' + escapeHtml(label) + '">' +
      '<button type="button" class="qd-sort__btn' + (active === "asc" ? " is-on" : "") + '" data-order-by="' + escapeHtml(by) + '" data-dir="asc" title="' + escapeHtml(label) + ', lowest first"><i class="fe fe-chevron-up"></i></button>' +
      '<button type="button" class="qd-sort__btn' + (active === "desc" ? " is-on" : "") + '" data-order-by="' + escapeHtml(by) + '" data-dir="desc" title="' + escapeHtml(label) + ', highest first"><i class="fe fe-chevron-down"></i></button>' +
      "</span>"
    );
  }

  function studentArrows(key, label) {
    var current = state.studentsByQuestion && String(state.studentsByQuestion.key) === String(key) ? state.studentsByQuestion.dir : "";
    return (
      '<span class="qd-arrows">' +
      '<button type="button" class="qd-sort__btn' + (current === "asc" ? " is-on" : "") + '" data-students-by="' + key + '" data-dir="asc" title="Sort students by ' + label + ', lowest first"><i class="fe fe-chevron-left"></i></button>' +
      '<button type="button" class="qd-sort__btn' + (current === "desc" ? " is-on" : "") + '" data-students-by="' + key + '" data-dir="desc" title="Sort students by ' + label + ', highest first"><i class="fe fe-chevron-right"></i></button>' +
      "</span>"
    );
  }

  function infoButton(item) {
    return '<button type="button" class="qd-info-btn" data-info="' + item.index + '" aria-label="Question summary for ' + item.label + '">' +
      '<img class="qd-info" src="https://elb-onlinequiz.heyhi.sg/images/svg/icon-information.svg" alt=""></button>';
  }

  function minMaxCells(list, items) {
    if (!state.minMax) return "";
    return '<td class="qd-mm">' + extreme(list, items, "min") + '</td><td class="qd-mm">' + extreme(list, items, "max") + "</td>";
  }

  function minMaxButton() {
    return '<button type="button" class="qd-link qd-mm-toggle" data-minmax aria-expanded="' + state.minMax + '">' + (state.minMax ? "Hide" : "Min / Max") + "</button>";
  }

  function questionRow(item, rowClass, pageList, averageList) {
    return (
      '<tr class="' + rowClass + '"><th class="qd-label" scope="row"><span class="qd-row-label">' +
      '<span class="qd-q__id" role="button" tabindex="0" data-info="' + item.index + '" title="Open GRAR page">' + item.label + "</span>" +
      '<span class="qd-q__marks">' + item.question.marks + (item.question.marks === 1 ? " Mark" : " Marks") + " · " + level(item.question) + "</span>" +
      handIcon(item.index) +
      studentArrows(item.index, item.label) +
      infoButton(item) + "</span></th>" +
      averageCell(percentOf(averageList, [item])) + minMaxCells(averageList, [item]) +
      pageList.map(function (s) { return answerCell(s, item); }).join("") + "</tr>"
    );
  }

  function sortedRows(pageList, averageList) {
    var order = state.questionOrder;
    var student = order.by === "average" ? null : data.students.filter(function (s) { return s.name === order.by; })[0];
    var value = function (item) {
      if (student) return ratio(student, [item]);
      var percent = percentOf(averageList, [item]);
      return percent === null ? null : percent / 100;
    };
    return allItems().slice().sort(byValue(value, order.dir)).map(function (item) {
      return questionRow(item, "qd-single", pageList, averageList);
    }).join("");
  }

  function renderSortNote() {
    var parts = [];
    if (state.studentsByQuestion) {
      var key = String(state.studentsByQuestion.key);
      var label = key === "marks" ? "Total" : key === "total" ? "Total %" : key === "time" ? "Spend time" : key.charAt(0) === "g" ? groups[Number(key.slice(1))].label : allItems()[Number(key)].label;
      parts.push("Students by " + label + (state.studentsByQuestion.dir === "desc" ? ", highest first" : ", lowest first"));
    }
    if (state.questionOrder) {
      var who = state.questionOrder.by === "average" ? "average score" : (state.hideNames ? "the student's" : state.questionOrder.by + "'s") + " score";
      parts.push("Questions by " + who + (state.questionOrder.dir === "desc" ? ", highest first" : ", lowest first"));
    }
    sortNote.hidden = parts.length === 0;
    sortNote.innerHTML = parts.length ? "Sorted: " + parts.map(escapeHtml).join(" · ") + ' <button type="button" class="qd-link" data-qd="reset-sort">Reset order</button>' : "";
  }


  function currentPage(list) {
    var pages = Math.max(1, Math.ceil(list.length / state.perPage));
    state.page = Math.max(1, Math.min(state.page, pages));
    var first = (state.page - 1) * state.perPage;
    var students = list.slice(first, first + state.perPage);
    rangeLabel.textContent = list.length ? "Students " + (first + 1) + "–" + (first + students.length) + " of " + list.length : "No students";
    prevButton.disabled = state.page <= 1;
    nextButton.disabled = state.page >= pages;
    return { first: first, students: students };
  }

  function renderQuestionRows(list) {
    table.style.removeProperty("--qd-label");
    var page = currentPage(list);
    var first = page.first;
    var pageList = page.students;
    var allItemsList = allItems();

    var columnWidth = MIN_COLUMN;
    table.style.setProperty("--qd-col", columnWidth + "px");
    table.style.width = "";
    var averageList = state.filter.averageScope === "all" ? list : pageList;

    var columnsList = data.withAttempts(pageList, state.more);

    var head =
      "<thead><tr class=\"qd-head\">" +
      '<th class="qd-label qd-corner" scope="col"><span class="qd-head-label">Question</span>' +
      '<span class="qd-corner__tools"><button type="button" class="btn btn-primary-nd qd-lower" id="lower-hands">Lower All Hands</button>' +
      '<label class="qd-switch"><span class="form-check form-switch"><input type="checkbox" class="form-check-input" id="hide-names"' + (state.hideNames ? " checked" : "") + "></span>Hide Names</label></span></th>" +
      '<th class="qd-avg" scope="col"><span class="qd-head-label">Average<br>score</span>' + sortPair("average", "Sort questions by average score") + minMaxButton() + "</th>" +
      (state.minMax ? '<th class="qd-mm" scope="col">Min</th><th class="qd-mm" scope="col">Max</th>' : "") +
      columnsList.map(function (s) {
        if (s.attemptNo) return '<th class="qd-student qd-attempt" scope="col"><span class="qd-attempt__label">Attempt ' + s.attemptNo + "</span></th>";
        var number = first + pageList.indexOf(s) + 1;
        var dot = s.status === "live" ? "live" : "";
        return (
          '<th class="qd-student" scope="col" title="' + escapeHtml(state.hideNames ? "Student " + number : s.name) + '">' +
          '<span class="qd-avatar ' + dot + '"><img src="' + AVATAR + '" alt=""></span>' +
          '<span class="qd-headwho">' + (statusText(s) || '<em class="qd-state">&nbsp;</em>') + fullName(state.hideNames ? "Student " + number : s.name, "qd-name") + "</span>" +
          sortPair(s.name, "Sort questions by " + (state.hideNames ? "this student" : s.name) + "'s score") + (s.attempts ? moreButton(s) : "") + "</th>"
        );
      }).join("") +
      "</tr>" +
      SUMMARY.map(function (row, i) {
        return '<tr class="qd-sum-row qd-sum-row--' + i + '"><th class="qd-label" scope="row"><span class="qd-row-label">' + row.label + studentArrows(row.key, row.label.toLowerCase()) + "</span></th>" +
          '<td class="qd-avg-cell">' + summaryAggregate(averageList, row, "average") + "</td>" +
          (state.minMax ? '<td class="qd-mm">' + summaryAggregate(averageList, row, "min") + '</td><td class="qd-mm">' + summaryAggregate(averageList, row, "max") + "</td>" : "") +
          columnsList.map(function (s) { return summaryCell(s, row); }).join("") + "</tr>";
      }).join("") +
      "</thead>";

    var body = "<tbody>" + (state.questionOrder ? sortedRows(columnsList, averageList) : groups.map(function (group, groupIndex) {
      var rows = "";
      var isGroup = group.items.length > 1;
      if (isGroup) {
        var marks = group.items.reduce(function (sum, item) { return sum + item.question.marks; }, 0);
        rows +=
          '<tr class="qd-group' + (group.open ? " is-open" : "") + '"><th class="qd-label" scope="rowgroup"><span class="qd-row-label">' +
          '<button type="button" class="qd-toggle" data-group="' + groupIndex + '" aria-expanded="' + group.open + '">' +
          '<span class="qd-caret" aria-hidden="true">▾</span>' + group.label + "<small>" + group.items.length + " subs · " + marks + " marks</small></button>" +
          studentArrows("g" + groupIndex, group.label) + "</span></th>" +
          averageCell(percentOf(averageList, group.items)) + minMaxCells(averageList, group.items) +
          columnsList.map(function (s) { return groupCell(s, group); }).join("") + "</tr>";
      }
      if (!isGroup || group.open) {
        rows += group.items.map(function (item) {
          return questionRow(item, isGroup ? "qd-part" : "qd-single", columnsList, averageList);
        }).join("");
      }
      return rows;
    }).join("")) + "</tbody>";

    table.innerHTML = list.length ? head + body : "";
  }


  function renderStudentRows(everyone) {
    var list = currentPage(everyone).students;
    var columns = [];
    groups.forEach(function (group, groupIndex) {
      var isGroup = group.items.length > 1;
      if (isGroup) columns.push({ key: "g" + groupIndex, label: group.label, items: group.items, group: group, groupIndex: groupIndex });
      if (!isGroup || group.open) {
        group.items.forEach(function (item) { columns.push({ key: String(item.index), label: item.label, items: [item], item: item }); });
      }
    });
    var averageList = everyone;
    if (state.questionOrder) {
      var who = state.questionOrder.by === "average" ? null : studentByName(state.questionOrder.by);
      columns = allItems().slice().sort(byValue(function (item) {
        if (who) return ratio(who, [item]);
        return percentOf(averageList, [item]);
      }, state.questionOrder.dir)).map(function (item) { return { key: String(item.index), label: item.label, items: [item], item: item }; });
    }

    var phone = window.innerWidth < 760;
    var labelW = phone ? 150 : 224;
    var more = !phone && list.some(function (s) { return s.attempts; });
    if (more) labelW += 40;
    if (more) table.style.setProperty("--qd-label", labelW + "px"); else table.style.removeProperty("--qd-label");
    var sumW = [52, 50, 56];
    var free = toolbar.clientWidth - labelW - sumW[0] - sumW[1] - sumW[2] - 3 - 18;
    var columnW = 56;
    var all = allItems();
    var widths = [labelW].concat(columns.map(function () { return columnW; }), sumW);
    table.style.width = widths.reduce(function (a, b) { return a + b + 1; }, 0) + "px";

    var cols = "<colgroup>" + widths.map(function (w) { return '<col style="width:' + (w + 1) + 'px">'; }).join("") + "</colgroup>";
    var head = '<thead><tr class="qd-head"><th class="qd-label qd-corner" scope="col"><span class="qd-head-label">Student</span>' +
      '<span class="qd-corner__tools"><button type="button" class="btn btn-primary-nd qd-lower" id="lower-hands">Lower All Hands</button>' +
      '<label class="qd-switch"><span class="form-check form-switch"><input type="checkbox" class="form-check-input" id="hide-names"' + (state.hideNames ? " checked" : "") + "></span>Hide Names</label></span></th>" +
      columns.map(function (c) {
        var title = c.group
          ? '<button type="button" class="qd-col-toggle' + (c.group.open ? " is-open" : "") + '" data-group="' + c.groupIndex + '" aria-expanded="' + c.group.open + '">' + c.label + '<span aria-hidden="true">' + (c.group.open ? "‹" : "›") + "</span></button>"
          : '<span class="qd-q__id" role="button" tabindex="0" data-info="' + c.item.index + '" title="Open GRAR page">' + c.label + "</span>";
        var meta = c.group ? "Total" : c.item.question.marks + "m";
        var sub = c.group ? "" : level(c.item.question);
        return '<th class="qd-qcol' + (c.group ? " qd-group-col" : "") + '" scope="col">' + (c.item ? handIcon(c.item.index) : "") + title + "<small>" + meta + "</small><small>" + (sub || "&nbsp;") + "</small>" +
          (c.group ? '<span class="qd-info-gap"></span>' : infoButton(c.item)) + studentSortPair(c.key, c.label) + "</th>";
      }).join("") +
      [["marks", "Total", "total marks"], ["total", "%", "total percent"], ["time", "Time", "spend time"]].map(function (col) {
        return '<th class="qd-sumcol" scope="col"><span class="qd-head-label">' + col[1] + "</span>" + studentSortPair(col[0], col[2]) + "</th>";
      }).join("") + "</tr>";

    var aggregate = [["average", "Average"]];
    if (state.minMax) aggregate.push(["min", "Min"], ["max", "Max"]);
    head += aggregate.map(function (row, i) {
      var which = row[0];
      var label = which === "average"
        ? '<span class="qd-row-label">' + row[1] + '<span class="qd-arrows">' + sortPair("average", "Sort questions by average score") + "</span>" + minMaxButton() + "</span>"
        : row[1];
      return '<tr class="qd-agg qd-agg--' + i + '"><th class="qd-label" scope="row">' + label + "</th>" +
        columns.map(function (c) { return "<td>" + (which === "average" ? dashPercent(percentOf(everyone, c.items)) : extreme(everyone, c.items, which)) + "</td>"; }).join("") +
        SUMMARY.map(function (r) { return "<td>" + summaryAggregate(everyone, r, which) + "</td>"; }).join("") + "</tr>";
    }).join("") + "</thead>";

    var retakes = list.some(function (s) { return s.attempts; });
    var body = "<tbody>" + data.withAttempts(list, state.more).map(function (s) {
      var dot = s.status === "live" ? "live" : "";
      var label = s.attemptNo
        ? '<th class="qd-label qd-attempt" scope="row"><span class="qd-attempt__label">Attempt ' + s.attemptNo + "</span></th>"
        : '<th class="qd-label" scope="row" title="' + escapeHtml(displayName(s)) + '"><span class="qd-row-label">' +
          '<span class="qd-avatar qd-avatar--small ' + dot + '"><img src="' + AVATAR + '" alt=""></span><span class="qd-who">' + fullName(displayName(s), "qd-rowname") + statusText(s) + "</span>" +
          '<span class="qd-arrows">' + rowSortPair(s) + "</span>" + (s.attempts ? moreButton(s) : retakes ? '<span class="qd-more-slot"></span>' : "") + "</span></th>";
      return "<tr>" + label +
        columns.map(function (c) { return c.group ? groupCell(s, c.group) : answerCell(s, c.item); }).join("") +
        SUMMARY.map(function (row) { return summaryCell(s, row); }).join("") + "</tr>";
    }).join("") + "</tbody>";

    table.innerHTML = list.length ? cols + head + body : "";
  }

  var SUMMARY = [
    { key: "marks", label: "Total", value: function (s) { return s.status === "notStarted" ? null : total(s, allItems()).earned; } },
    { key: "total", label: "Total %", value: function (s) { return s.status === "notStarted" ? null : Math.round((total(s, allItems()).earned / marksOf(allItems())) * 100); } },
    { key: "time", label: "Spend time", value: function (s) { return s.seconds; } }
  ];

  function known(list, row) { return list.map(row.value).filter(function (v) { return v !== null; }); }

  function summaryFormat(row, value) {
    if (row.key === "time") return clock(value);
    if (value === null) return "–";
    return row.key === "total" ? Math.round(value) + "%" : String(Math.round(value * 10) / 10);
  }

  function summaryAggregate(list, row, which) {
    var values = known(list, row);
    if (!values.length) return "–";
    if (which === "average") {
      return summaryFormat(row, values.reduce(function (a, b) { return a + b; }, 0) / values.length);
    }
    return summaryFormat(row, Math[which].apply(null, values));
  }

  function summaryCell(s, row) {
    var value = row.value(s);
    if (row.key === "marks" && value !== null) return '<td class="qd-score"><b>' + value + "</b><small> / " + marksOf(allItems()) + "</small></td>";
    return '<td class="' + (row.key === "time" ? "qd-time" : "qd-score") + '">' + (row.key === "total" && value !== null ? "<b>" + value + "%</b>" : summaryFormat(row, value)) + "</td>";
  }

  function dashPercent(value) { return value === null ? "–" : value + "%"; }

  function studentSortPair(key, label) {
    var current = state.studentsByQuestion && String(state.studentsByQuestion.key) === String(key) ? state.studentsByQuestion.dir : "";
    return '<span class="qd-sort">' + [["asc", "up", "lowest"], ["desc", "down", "highest"]].map(function (d) {
      return '<button type="button" class="qd-sort__btn' + (current === d[0] ? " is-on" : "") + '" data-students-by="' + key + '" data-dir="' + d[0] + '" title="Sort students by ' + label + ", " + d[2] + ' first"><i class="fe fe-chevron-' + d[1] + '"></i></button>';
    }).join("") + "</span>";
  }

  function rowSortPair(s) {
    var current = state.questionOrder && state.questionOrder.by === s.name ? state.questionOrder.dir : "";
    return [["asc", "left", "lowest"], ["desc", "right", "highest"]].map(function (d) {
      return '<button type="button" class="qd-sort__btn' + (current === d[0] ? " is-on" : "") + '" data-order-by="' + escapeHtml(s.name) + '" data-dir="' + d[0] + '" title="Sort questions by this score, ' + d[2] + ' first"><i class="fe fe-chevron-' + d[1] + '"></i></button>';
    }).join("");
  }

  function render() {
    var list = filteredStudents();
    var studentMode = state.rows === "student";
    table.dataset.rows = state.rows;
    pager.hidden = false;
    if (studentMode) renderStudentRows(list);
    else renderQuestionRows(list);

    renderSortNote();
    var empty = document.getElementById("ql-empty");
    empty.hidden = list.length > 0;
    empty.textContent = state.audience === "guests" ? "No guest attempts on this worksheet." : "No students match this status.";
    table.parentElement.hidden = !list.length;
    handCount.textContent = data.students.filter(function (s) { return s.handRaisedOn !== null; }).length;
    document.dispatchEvent(new CustomEvent("qd:render"));

    var lower = document.getElementById("lower-hands");
    if (lower) lower.addEventListener("click", lowerHands);
    var hide = document.getElementById("hide-names");
    if (hide) hide.addEventListener("change", function () { state.hideNames = hide.checked; render(); });
  }


  var dialog = document.getElementById("qd-summary");

  function openSummary(item) {
    window.QuestionListMark.summary(dialog, item.index, filteredStudents());
  }

  dialog.addEventListener("click", function (event) { if (event.target === dialog) dialog.close(); });

  function openAnswer(s, number) {
    var item = allItems()[number];
    var q = { id: item.label, marks: item.question.marks, text: item.question.text, level: level(item.question) };
    var a = s.answers[number];
    var status = s.status === "live" ? "Attempting" : s.status === "idle" ? "Quiz started & away" : s.status === "submitted" ? "Submitted" : "Not opened";
    var tone = "qd-none";
    var result = "Not answered yet";
    if (a.state === "pending") { tone = "qd-pm"; result = "Pending marking"; }
    else if (a.state === "skipped") { tone = "qd-bad"; result = "No answer"; }
    else if (a.state === "marked") {
      tone = a.earned === q.marks ? "qd-good" : a.earned === 0 ? "qd-bad" : "qd-warn";
      result = a.earned + " / " + q.marks + (q.marks === 1 ? " mark" : " marks");
    } else if (s.status === "notStarted") result = "No record";

    var answers = filteredStudents().map(function (x) { return x.answers[number]; });
    var count = function (test) { return answers.filter(test).length; };
    var spread = [
      ["qd-good", "Full marks", count(function (x) { return x.state === "marked" && x.earned === q.marks; }), true],
      ["qd-warn", "Part marks", count(function (x) { return x.state === "marked" && x.earned > 0 && x.earned < q.marks; }), q.marks > 1],
      ["qd-bad", "No marks", count(function (x) { return x.state === "skipped" || (x.state === "marked" && x.earned === 0); }), true],
      ["qd-pm", "Pending marking", count(function (x) { return x.state === "pending"; })],
      ["qd-none", "Not reached", count(function (x) { return x.state === "none"; })]
    ].filter(function (g) { return g[2] || g[3]; });

    window.QuestionListMark.prepare(dialog, number, a);
    var canMark = a.state === "marked" || a.state === "pending" || a.state === "skipped";
    dialog.innerHTML =
      '<header><h2 id="qd-summary-title">' + q.id + " <small>" + q.level + " · " + q.marks + (q.marks === 1 ? " Mark" : " Marks") + '</small></h2><form method="dialog"><button aria-label="Close">×</button></form></header>' +
      '<div class="qd-who-card">' + '<img src="' + AVATAR + '" alt="">' + "<span><b>" + escapeHtml(displayName(s)) + "</b><small>" + status + " · " + clock(s.seconds) + " on this worksheet</small></span></div>" +
      '<p class="qd-question-text">' + escapeHtml(q.text) + "</p>" +
      window.QuestionListMark.extra(number) +
      (a.reply ? '<div class="qm-reply--popup">' + window.QuestionListMark.reply(a) + "</div>" : "") +
      '<div class="qd-answer ' + tone + '"><span>Result</span><span>' + result + "</span></div>" +
      window.QuestionListMark.note(a, q.marks) +
      "<h3>Class on this question</h3>" + spread.map(function (g) {
        return '<div class="qd-spread"><i class="' + g[0] + '"></i><span>' + g[1] + "</span><b>" + g[2] + "</b></div>";
      }).join("") +
      '<div class="qd-actions">' +
      '<button type="button" data-answer-step="-1"' + (number === 0 ? " disabled" : "") + ">‹ Previous question</button>" +
      '<button type="button" data-answer-step="1"' + (number === data.questions.length - 1 ? " disabled" : "") + ">Next question ›</button>" +
      (canMark ? '<button type="button" class="qd-primary" data-answer-mark>' + (a.by === "ai" && !a.checked ? "Check AI mark" : a.state === "marked" ? "Edit mark" : "Mark answer") + "</button>" : "") + "</div>";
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
    var item = allItems()[number];
    var question = { id: item.label, marks: item.question.marks, text: item.question.text };
    window.QuestionListMark.open({
      dialog: dialog, number: number, student: student, question: question, list: filteredStudents(),
      name: displayName, avatar: AVATAR, toast: showToast,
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
  table.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && answerFrom(event)) event.preventDefault();
  });
  table.addEventListener("click", function (event) {
    if (!event.target.closest("button")) answerFrom(event);
  });


  function renderStatusMenu() {
    statusButton.textContent = statusById(state.status).label;
    statusMenu.innerHTML = STATUSES.map(function (status) {
      var count = data.students.filter(status.match).length;
      return (
        '<a href="javascript:;" class="dropdown-item ql-status__item' + (status.id === state.status ? " active" : "") + '" data-status="' + status.id + '">' +
        "<span>" + status.label + (status.hint ? "<small>" + status.hint + "</small>" : "") + "</span><b>" + count + "</b></a>"
      );
    }).join("");
  }

  function renderSearchList() {
    var query = searchInput.value.trim().toLowerCase();
    searchList.innerHTML = data.students
      .filter(function (s) { return !query || s.name.toLowerCase().indexOf(query) !== -1; })
      .map(function (s, index) {
        var id = "qd-student-" + index;
        var checked = state.selected.indexOf(s.name) !== -1 ? " checked" : "";
        return '<div><div class="custom-control custom-checkbox"><input type="checkbox" class="custom-control-input" value="' + escapeHtml(s.name) + '" id="' + id + '"' + checked + ">" +
          '<label class="custom-control-label" for="' + id + '">' + escapeHtml(s.name) + "</label></div></div>";
      }).join("");
    searchInfo.textContent = state.selected.length + " selected students";
  }

  function lowerHands() {
    data.students.forEach(function (s) { s.handRaisedOn = null; });
    render();
    showToast("All hands lowered.");
  }

  var toastTimer = null;
  function showToast(message) {
    var toast = document.querySelector(".ql-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "ql-toast";
      toast.setAttribute("role", "status");
      document.body.append(toast);
    }
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.hidden = true; }, 3000);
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


  prevButton.addEventListener("click", function () { if (state.page > 1) { state.page--; render(); } });
  nextButton.addEventListener("click", function () { state.page++; render(); });
  var showButton = document.querySelector('[data-ql="show"]');
  document.querySelector(".report-option--quantity-show .dropdown-menu").addEventListener("click", function (event) {
    var item = event.target.closest(".dropdown-item");
    if (!item) return;
    state.perPage = Number(item.textContent.replace(/\D/g, ""));
    state.page = 1;
    showButton.textContent = "Show: " + state.perPage;
    closeMenus(null);
    render();
  });

  table.addEventListener("keydown", function (event) {
    var link = event.target.closest(".qd-q__id[data-info]");
    if (link && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); link.click(); }
  });
  table.addEventListener("click", function (event) {
    var qid = event.target.closest(".qd-q__id[data-info]");
    if (qid) { showToast("Mockup: opens the GRAR page for " + allItems()[Number(qid.dataset.info)].label + "."); return; }
    var more = event.target.closest("[data-more]");
    if (more) { state.more[more.dataset.more] = !state.more[more.dataset.more]; render(); return; }
    var info = event.target.closest("[data-info]");
    if (info) { openSummary(allItems()[Number(info.dataset.info)]); return; }
    if (event.target.closest("[data-minmax]")) { state.minMax = !state.minMax; render(); return; }
    var orderButton = event.target.closest("[data-order-by]");
    if (orderButton) {
      var same = state.questionOrder && state.questionOrder.by === orderButton.dataset.orderBy && state.questionOrder.dir === orderButton.dataset.dir;
      state.questionOrder = same ? null : { by: orderButton.dataset.orderBy, dir: orderButton.dataset.dir };
      render();
      return;
    }
    var studentsButton = event.target.closest("[data-students-by]");
    if (studentsButton) {
      var key = studentsButton.dataset.studentsBy;
      var again = state.studentsByQuestion && String(state.studentsByQuestion.key) === key && state.studentsByQuestion.dir === studentsButton.dataset.dir;
      state.studentsByQuestion = again ? null : { key: key, dir: studentsButton.dataset.dir };
      state.page = 1;
      render();
      return;
    }
    var toggle = event.target.closest("[data-group]");
    if (toggle) {
      var group = groups[Number(toggle.dataset.group)];
      group.open = !group.open;
      render();
    }
  });

  document.querySelector('[data-ql="filter"]').addEventListener("click", function () {
    window.QuestionListFilter.open(state.filter, function (values) {
      state.filter = values;
      state.studentsByQuestion = null;
      state.page = 1;
      render();
    });
  });
  toolbar.addEventListener("click", function (event) {
    if (!event.target.closest('[data-qd="reset-sort"]')) return;
    state.studentsByQuestion = null;
    state.questionOrder = null;
    render();
  });
  document.querySelector(".report-option--filter-bar .bg-blue").addEventListener("click", function () {
    showToast("Mockup: the report downloads with the same student status filter.");
  });

  var resizeTimer = null;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(render, 120);
  });

  document.querySelectorAll("[data-rows], [data-audience]").forEach(function (button) {
    if (!button.matches("button")) return;
    button.addEventListener("click", function () {
      var kind = button.dataset.rows ? "rows" : "audience";
      state[kind] = button.dataset[kind];
      state.page = 1;
      document.querySelectorAll("button[data-" + kind + "]").forEach(function (b) { b.setAttribute("aria-pressed", b === button); });
      table.parentElement.scrollTo(0, 0);
      render();
    });
  });

  function pinHeader() {
    var box = table.parentElement;
    var area = document.querySelector(".qd-area");
    document.body.classList.add("qd-pinned");

    function update() {
      var stickAt = 0;
      document.querySelectorAll(".nav-bg, .performance-tabs").forEach(function (el) {
        if (getComputedStyle(el).position === "fixed" && el.offsetHeight) stickAt = Math.max(stickAt, el.getBoundingClientRect().bottom);
      });
      var pinBar = document.querySelector(".qd-pin.is-on");
      if (pinBar) stickAt = Math.max(stickAt, pinBar.offsetHeight);
      area.style.setProperty("--qd-stick", stickAt + "px");

      var compact = !window.matchMedia("(max-width: 760px)").matches && table.getBoundingClientRect().top < stickAt - 4;
      if (compact !== area.classList.contains("qd-compact")) {
        var tall = table.offsetHeight;
        area.classList.toggle("qd-compact", compact);
        box.style.marginBottom = "";
        if (compact) {
          var shrunk = tall - table.offsetHeight;
          var shrinkAt = window.scrollY + table.getBoundingClientRect().top - (stickAt - 4);
          var maxScroll = document.documentElement.scrollHeight - window.innerHeight;
          var keep = Math.max(0, Math.min(shrunk, shrinkAt + 8 - maxScroll));
          if (keep) box.style.marginBottom = keep + "px";
        }
      }
      var shift = 0;
      if (box.classList.contains("qd-wide") && table.tHead) {
        var room = table.offsetHeight - table.tHead.offsetHeight - 48;
        shift = Math.max(0, Math.min(room, stickAt - table.getBoundingClientRect().top));
      }
      table.style.setProperty("--qd-shift", shift + "px");
    }

    function fit() {
      box.classList.remove("qd-wide");
      area.classList.remove("qd-overflow");
      window.pinPageSideways(area, false);
      var styles = getComputedStyle(area);
      var room = area.clientWidth - parseFloat(styles.paddingLeft) - parseFloat(styles.paddingRight);
      var narrow = window.matchMedia("(max-width: 760px)").matches;
      box.classList.toggle("qd-wide", narrow && table.offsetWidth > room + 1);
      area.classList.toggle("qd-overflow", !narrow && table.offsetWidth > room + 1);
      window.pinPageSideways(area, area.classList.contains("qd-overflow"));
      update();
    }

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    document.addEventListener("qd:render", fit);
    fit();
  }

  renderStatusMenu();
  renderSearchList();
  render();
  pinHeader();
  requestAnimationFrame(render);
})();
