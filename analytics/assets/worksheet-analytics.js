(function () {
  "use strict";

  var data = window.WorksheetAnalyticsData;
  var AVATAR = "https://static-contents-smartjen.heyhi.sg/img/profile/user_placeholder.jpg";
  var QUESTION_LIST_URL = "/analytics/worksheet-4/";

  var state = {
    picked: { group: [], class: [], level: [] },
    worksheets: [],
    viewed: null,
    rows: "worksheet",                            // first column: "worksheet" or "student"
    page: 0,
    show: 10,
    searchIds: [],                                // "Search student": only these students when not empty
    hideNames: false,
    rowSort: "newest",                            // corner "Sort by"
    order: null,                                  // { kind: "col"|"row"|"average", id, dir } from the arrows
    filter: { sortStudents: "random", attemptMinutes: "0", averageScope: "page" }
  };

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  function plural(count, word) { return count + " " + word + (count === 1 ? "" : "s"); }
  function unique(list) { return list.filter(function (item, index) { return list.indexOf(item) === index; }); }
  function sameSet(a, b) { return a.length === b.length && a.every(function (x) { return b.indexOf(x) !== -1; }); }

  var ICON = {
    down: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    up: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M18 15l-6-6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    left: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M15 18l-6-6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    right: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M9 18l6-6-6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    search: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    info: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 11v5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="7.6" r="1.2" fill="currentColor"/></svg>',
    filter: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="6" r="2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="10" cy="12" r="2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="18" cy="18" r="2" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    download: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    book: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 6v13.5" stroke="currentColor" stroke-width="1.8"/></svg>'
  };

  var toastTimer = null;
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
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { box.hidden = true; }, 2600);
  }

  var SOURCES = { group: data.groups, class: data.classes, level: data.levels };
  function entity(kind, id) { return SOURCES[kind].filter(function (e) { return e.id === id; })[0]; }
  function pickedStudents(picked) {
    var all = [];
    Object.keys(picked).forEach(function (kind) {
      picked[kind].forEach(function (id) { all = all.concat(entity(kind, id).students); });
    });
    return unique(all);
  }
  function studentSummary(picked) {
    var parts = [];
    var count = pickedStudents(picked).length;
    var chosen = [];
    ["group", "class", "level"].forEach(function (kind) {
      picked[kind].forEach(function (id) { chosen.push(entity(kind, id).name); });
      if (picked[kind].length) parts.push(plural(picked[kind].length, kind === "class" ? "class" : kind).replace("classs", "classes"));
    });
    if (!chosen.length) return "";
    return (chosen.length === 1 ? chosen[0] : parts.join(", ")) + " · " + plural(count, "student");
  }
  function worksheetSummary(ids) {
    if (!ids.length) return "";
    if (ids.length === 1) return data.worksheet(ids[0]).title;
    var subjects = unique(ids.map(function (id) { return data.worksheet(id).subject; }));
    return plural(ids.length, "worksheet") + " · " + (subjects.length === 1 ? subjects[0] : plural(subjects.length, "subject"));
  }

  var pickBar = document.getElementById("wa-pick");
  var studentsButton = document.getElementById("wa-students-button");
  var worksheetsButton = document.getElementById("wa-worksheets-button");
  var viewButton = document.getElementById("wa-view");
  var startCard = document.getElementById("wa-start");
  var toolbar = document.getElementById("wa-toolbar");
  var area = document.getElementById("wa-area");
  var table = document.getElementById("qd-table");

  function updatePickBar() {
    var students = pickedStudents(state.picked);
    var studentText = studentSummary(state.picked);
    var sheetText = worksheetSummary(state.worksheets);
    studentsButton.textContent = studentText || "Choose students";
    studentsButton.classList.toggle("is-set", Boolean(studentText));
    studentsButton.title = studentText;
    worksheetsButton.textContent = sheetText || "Choose worksheets";
    worksheetsButton.classList.toggle("is-set", Boolean(sheetText));
    worksheetsButton.title = sheetText;
    var ready = students.length && state.worksheets.length;
    var changed = !state.viewed || !sameSet(state.viewed.students, students) || !sameSet(state.viewed.worksheets, state.worksheets);
    viewButton.disabled = !(ready && changed);
    viewButton.textContent = state.viewed && changed && ready ? "Update result" : "View result";
    startCard.querySelectorAll(".wa-steps li").forEach(function (item, index) {
      item.classList.toggle("is-done", index === 0 ? Boolean(students.length) : index === 1 ? Boolean(state.worksheets.length) : false);
    });
  }

  var studentPanel = document.createElement("div");
  studentPanel.className = "wa-panel";
  studentPanel.id = "wa-students-panel";
  studentPanel.setAttribute("role", "dialog");
  studentPanel.setAttribute("aria-label", "Choose students");
  studentPanel.hidden = true;
  studentsButton.parentElement.append(studentPanel);
  var studentDraft = null;
  var studentTab = "class";
  var studentQuery = "";
  var TABS = [["group", "By Group"], ["class", "By Class"], ["level", "By Level"]];

  function renderStudentPanel() {
    var list = SOURCES[studentTab].filter(function (e) { return e.name.toLowerCase().indexOf(studentQuery) !== -1; });
    var allOn = list.length && list.every(function (e) { return studentDraft[studentTab].indexOf(e.id) !== -1; });
    var count = pickedStudents(studentDraft).length;
    studentPanel.innerHTML =
      '<div class="wa-tabs" role="tablist">' + TABS.map(function (tab) {
        var n = studentDraft[tab[0]].length;
        return '<button type="button" role="tab" data-tab="' + tab[0] + '" aria-selected="' + (tab[0] === studentTab) + '">' + tab[1] + (n ? ' <span class="wa-count">' + n + "</span>" : "") + "</button>";
      }).join("") + "</div>" +
      '<div class="wa-panel__tools"><label class="wa-search">' + ICON.search + '<input type="search" placeholder="Search ' + studentTab + '" value="' + escapeHtml(studentQuery) + '" data-student-query></label>' +
      '<button type="button" class="wa-textbtn" data-student-all' + (list.length ? "" : " disabled") + ">" + (allOn ? "Clear all" : "Select all") + "</button></div>" +
      '<ul class="wa-options">' + (list.length ? list.map(function (e) {
        var on = studentDraft[studentTab].indexOf(e.id) !== -1;
        return '<li><label class="wa-option"><input type="checkbox" value="' + e.id + '"' + (on ? " checked" : "") + '><span class="wa-option__name">' + escapeHtml(e.name) + "</span>" +
          '<span class="wa-option__meta">' + plural(e.students.length, "student") + "</span></label></li>";
      }).join("") : '<li class="wa-none">No ' + studentTab + " matches.</li>") + "</ul>" +
      '<div class="wa-panel__foot"><span class="wa-foot-note">' + (count ? plural(count, "student") + " chosen" : "Nothing chosen yet") + "</span>" +
      '<button type="button" class="wa-btn wa-btn--ghost" data-student-clear' + (count ? "" : " disabled") + '>Clear</button><button type="button" class="wa-btn wa-btn--primary" data-student-apply>Apply</button></div>';
  }

  function openStudentPanel() {
    closeSearchPanel();
    studentDraft = JSON.parse(JSON.stringify(state.picked));
    studentQuery = "";
    renderStudentPanel();
    studentPanel.hidden = false;
    studentsButton.setAttribute("aria-expanded", "true");
    var input = studentPanel.querySelector("[data-student-query]");
    if (input) input.focus();
  }
  function closeStudentPanel() {
    if (studentPanel.hidden) return;
    studentPanel.hidden = true;
    studentsButton.setAttribute("aria-expanded", "false");
  }

  studentsButton.addEventListener("click", function () { if (studentPanel.hidden) openStudentPanel(); else closeStudentPanel(); });
  studentPanel.addEventListener("click", function (event) {
    var tab = event.target.closest("[data-tab]");
    if (tab) { studentTab = tab.getAttribute("data-tab"); studentQuery = ""; renderStudentPanel(); return; }
    if (event.target.closest("[data-student-all]")) {
      var list = SOURCES[studentTab].filter(function (e) { return e.name.toLowerCase().indexOf(studentQuery) !== -1; });
      var allOn = list.every(function (e) { return studentDraft[studentTab].indexOf(e.id) !== -1; });
      list.forEach(function (e) {
        var at = studentDraft[studentTab].indexOf(e.id);
        if (allOn && at !== -1) studentDraft[studentTab].splice(at, 1);
        if (!allOn && at === -1) studentDraft[studentTab].push(e.id);
      });
      renderStudentPanel();
      return;
    }
    if (event.target.closest("[data-student-clear]")) { studentDraft = { group: [], class: [], level: [] }; renderStudentPanel(); return; }
    if (event.target.closest("[data-student-apply]")) {
      state.picked = studentDraft;
      closeStudentPanel();
      updatePickBar();
      studentsButton.focus();
    }
  });
  studentPanel.addEventListener("change", function (event) {
    if (event.target.type !== "checkbox") return;
    var list = studentDraft[studentTab];
    var at = list.indexOf(event.target.value);
    if (event.target.checked && at === -1) list.push(event.target.value);
    if (!event.target.checked && at !== -1) list.splice(at, 1);
    renderStudentPanel();
    var again = studentPanel.querySelector('input[value="' + event.target.value + '"]');
    if (again) again.focus();
  });
  studentPanel.addEventListener("input", function (event) {
    if (!event.target.matches("[data-student-query]")) return;
    studentQuery = event.target.value.trim().toLowerCase();
    var caret = event.target.selectionStart;
    renderStudentPanel();
    var input = studentPanel.querySelector("[data-student-query]");
    input.focus();
    input.setSelectionRange(caret, caret);
  });

  var sheetDialog = document.createElement("dialog");
  sheetDialog.className = "wa-dialog wa-dialog--sheets";
  sheetDialog.setAttribute("aria-labelledby", "wa-sheets-title");
  document.body.append(sheetDialog);
  var sheetDraft = [];
  var sheetTab = "all";
  var sheetQuery = "";
  var open = {}; // subject id or "subject|level" -> expanded

  function sheetVisible(sheet) {
    if (sheetTab === "tutor" && sheet.source !== "Tutor") return false;
    if (sheetTab === "admin" && sheet.source !== "Admin") return false;
    return !sheetQuery || (sheet.title + " " + sheet.className).toLowerCase().indexOf(sheetQuery) !== -1;
  }
  function checkState(ids) {
    var on = ids.filter(function (id) { return sheetDraft.indexOf(id) !== -1; }).length;
    return on === 0 ? "none" : on === ids.length ? "all" : "some";
  }
  function checkbox(attrs, stateName, label) {
    return '<input type="checkbox" ' + attrs + (stateName === "all" ? " checked" : "") + (stateName === "some" ? ' data-mixed="true"' : "") + ' aria-label="' + escapeHtml(label) + '">';
  }
  function markedOf(sheet) {
    var marked = sheet.assigned.filter(function (id) { return data.result(sheet.id, id).state === "done"; }).length;
    return { marked: marked, assigned: sheet.assigned.length };
  }
  function shortDate(iso) {
    return new Date(iso + "T00:00:00").toLocaleDateString("en-SG", { day: "numeric", month: "short", year: "numeric" });
  }

  function renderSheetDialog() {
    var visibleAll = [];
    var body = data.subjects.map(function (subject) {
      var levelsHtml = "";
      var subjectIds = [];
      subject.levels.forEach(function (level) {
        var sheets = level.worksheets.map(data.worksheet).filter(sheetVisible);
        if (!sheets.length) return;
        var levelIds = sheets.map(function (s) { return s.id; });
        subjectIds = subjectIds.concat(levelIds);
        var key = subject.id + "|" + level.name;
        var isOpen = open[key] || Boolean(sheetQuery);
        var levelState = checkState(levelIds);
        levelsHtml +=
          '<div class="wa-level' + (isOpen ? " is-open" : "") + '">' +
          '<div class="wa-level__row">' + checkbox('data-ids="' + levelIds.join(",") + '"', levelState, level.name) +
          '<button type="button" class="wa-expand" data-expand="' + key + '" aria-expanded="' + isOpen + '"><span>' + escapeHtml(level.name) + '</span><span class="wa-muted">' + plural(levelIds.length, "worksheet") + "</span>" +
          (levelState !== "none" ? '<span class="wa-count">' + levelIds.filter(function (id) { return sheetDraft.indexOf(id) !== -1; }).length + "</span>" : "") +
          '<span class="wa-chev">' + ICON.down + "</span></button></div>" +
          (isOpen ? '<table class="wa-sheets"><thead><tr><th scope="col"><span class="wa-sr">Choose</span></th><th scope="col">Worksheet</th><th scope="col">Class</th><th scope="col">Created on</th><th scope="col">Assigned</th><th scope="col">Marked</th></tr></thead><tbody>' +
            sheets.map(function (sheet) {
              var m = markedOf(sheet);
              var share = m.assigned ? Math.round((m.marked / m.assigned) * 100) : 0;
              return '<tr><td>' + checkbox('data-ids="' + sheet.id + '"', checkState([sheet.id]), sheet.title) + "</td>" +
                '<td class="wa-sheets__title">' + escapeHtml(sheet.title) + ' <span class="wa-source">' + sheet.source + "</span></td>" +
                "<td>" + escapeHtml(sheet.className) + "</td><td>" + shortDate(sheet.createdOn) + "</td><td>" + plural(m.assigned, "student") + "</td>" +
                '<td><span class="wa-bar"><span style="width:' + share + '%"></span></span> ' + m.marked + "/" + m.assigned + "</td></tr>";
            }).join("") + "</tbody></table>" : "") +
          "</div>";
      });
      if (!subjectIds.length) return "";
      visibleAll = visibleAll.concat(subjectIds);
      var subjectState = checkState(subjectIds);
      var subjectOpen = open[subject.id] || Boolean(sheetQuery);
      var chosen = subjectIds.filter(function (id) { return sheetDraft.indexOf(id) !== -1; }).length;
      return '<section class="wa-subject' + (subjectOpen ? " is-open" : "") + '">' +
        '<div class="wa-subject__row">' + checkbox('data-ids="' + subjectIds.join(",") + '"', subjectState, subject.name) +
        '<button type="button" class="wa-expand" data-expand="' + subject.id + '" aria-expanded="' + subjectOpen + '">' +
        '<span class="wa-subject__icon" style="--tone:' + subject.tone + '">' + ICON.book + "</span><b>" + escapeHtml(subject.name) + "</b>" +
        '<span class="wa-muted">' + plural(subjectIds.length, "worksheet") + "</span>" +
        (chosen ? '<span class="wa-count">' + chosen + "</span>" : "") +
        '<span class="wa-chev">' + ICON.down + "</span></button></div>" +
        (subjectOpen ? '<div class="wa-subject__levels">' + levelsHtml + "</div>" : "") + "</section>";
    }).join("");

    var allOn = visibleAll.length && checkState(visibleAll) === "all";
    sheetDialog.innerHTML =
      '<div class="wa-dialog__head"><h2 id="wa-sheets-title">Choose worksheets</h2><button type="button" class="wa-icon-btn" data-sheet-cancel aria-label="Close">' + ICON.close + "</button></div>" +
      '<div class="wa-tabs" role="tablist">' + [["all", "All"], ["tutor", "Tutor Worksheet"], ["admin", "Admin Worksheet"]].map(function (tab) {
        return '<button type="button" role="tab" data-sheet-tab="' + tab[0] + '" aria-selected="' + (tab[0] === sheetTab) + '">' + tab[1] + "</button>";
      }).join("") + "</div>" +
      '<div class="wa-panel__tools"><label class="wa-search">' + ICON.search + '<input type="search" placeholder="Search worksheet or class" value="' + escapeHtml(sheetQuery) + '" data-sheet-query></label>' +
      '<button type="button" class="wa-textbtn" data-sheet-all' + (visibleAll.length ? "" : " disabled") + ">" + (allOn ? "Clear all" : "Select all") + "</button></div>" +
      (sheetDraft.length ? '<div class="wa-chips">' + sheetDraft.map(function (id) {
        return '<span class="wa-chip">' + escapeHtml(data.worksheet(id).title) + '<button type="button" data-unpick="' + id + '" aria-label="Remove ' + escapeHtml(data.worksheet(id).title) + '">' + ICON.close + "</button></span>";
      }).join("") + "</div>" : "") +
      '<div class="wa-dialog__body">' + (body || '<p class="wa-none">No worksheet matches.</p>') + "</div>" +
      '<div class="wa-panel__foot"><span class="wa-foot-note">' + (sheetDraft.length ? plural(sheetDraft.length, "worksheet") + " chosen" : "Nothing chosen yet") + "</span>" +
      '<button type="button" class="wa-btn wa-btn--ghost" data-sheet-clear' + (sheetDraft.length ? "" : " disabled") + '>Clear</button><button type="button" class="wa-btn wa-btn--primary" data-sheet-apply>Apply</button></div>';
    sheetDialog.querySelectorAll("[data-mixed]").forEach(function (input) { input.indeterminate = true; });
  }

  function openSheetDialog() {
    closeStudentPanel();
    closeSearchPanel();
    sheetDraft = state.worksheets.slice();
    sheetQuery = "";
    open = {};
    data.subjects.forEach(function (subject) {
      subject.levels.forEach(function (level) {
        if (level.worksheets.some(function (id) { return sheetDraft.indexOf(id) !== -1; })) { open[subject.id] = true; open[subject.id + "|" + level.name] = true; }
      });
    });
    if (!Object.keys(open).length) open[data.subjects[0].id] = true;
    renderSheetDialog();
    sheetDialog.showModal();
  }

  sheetDialog.addEventListener("click", function (event) {
    if (event.target === sheetDialog || event.target.closest("[data-sheet-cancel]")) { sheetDialog.close(); return; }
    var tab = event.target.closest("[data-sheet-tab]");
    if (tab) { sheetTab = tab.getAttribute("data-sheet-tab"); renderSheetDialog(); return; }
    var expand = event.target.closest("[data-expand]");
    if (expand) { var key = expand.getAttribute("data-expand"); open[key] = !open[key]; renderSheetDialog(); return; }
    var unpick = event.target.closest("[data-unpick]");
    if (unpick) { sheetDraft = sheetDraft.filter(function (id) { return id !== unpick.getAttribute("data-unpick"); }); renderSheetDialog(); return; }
    if (event.target.closest("[data-sheet-all]")) {
      var visible = data.worksheets.filter(sheetVisible).map(function (s) { return s.id; });
      var allOn = checkState(visible) === "all";
      sheetDraft = allOn ? sheetDraft.filter(function (id) { return visible.indexOf(id) === -1; }) : unique(sheetDraft.concat(visible));
      renderSheetDialog();
      return;
    }
    if (event.target.closest("[data-sheet-clear]")) { sheetDraft = []; renderSheetDialog(); return; }
    if (event.target.closest("[data-sheet-apply]")) {
      state.worksheets = data.worksheets.map(function (s) { return s.id; }).filter(function (id) { return sheetDraft.indexOf(id) !== -1; });
      sheetDialog.close();
      updatePickBar();
      worksheetsButton.focus();
    }
  });
  sheetDialog.addEventListener("change", function (event) {
    var ids = event.target.getAttribute("data-ids");
    if (!ids) return;
    ids = ids.split(",");
    var turnOn = event.target.checked || event.target.hasAttribute("data-mixed");
    sheetDraft = turnOn ? unique(sheetDraft.concat(ids)) : sheetDraft.filter(function (id) { return ids.indexOf(id) === -1; });
    var scroll = sheetDialog.querySelector(".wa-dialog__body").scrollTop;
    renderSheetDialog();
    sheetDialog.querySelector(".wa-dialog__body").scrollTop = scroll;
  });
  sheetDialog.addEventListener("input", function (event) {
    if (!event.target.matches("[data-sheet-query]")) return;
    sheetQuery = event.target.value.trim().toLowerCase();
    var caret = event.target.selectionStart;
    renderSheetDialog();
    var input = sheetDialog.querySelector("[data-sheet-query]");
    input.focus();
    input.setSelectionRange(caret, caret);
  });
  worksheetsButton.addEventListener("click", openSheetDialog);

  startCard.addEventListener("click", function (event) {
    var button = event.target.closest("[data-open]");
    if (!button) return;
    if (button.getAttribute("data-open") === "students") { studentsButton.scrollIntoView({ block: "nearest" }); openStudentPanel(); }
    else openSheetDialog();
  });

  viewButton.addEventListener("click", function () {
    state.viewed = { students: pickedStudents(state.picked), worksheets: state.worksheets.slice() };
    state.page = 0;
    state.searchIds = state.searchIds.filter(function (id) { return state.viewed.students.indexOf(id) !== -1; });
    state.order = null;
    startCard.hidden = true;
    toolbar.hidden = false;
    area.hidden = false;
    updatePickBar();
    render();
    toast("Showing " + plural(state.viewed.worksheets.length, "worksheet") + " for " + plural(state.viewed.students.length, "student") + ".");
  });

  function inTime(result) {
    var minutes = Number(state.filter.attemptMinutes);
    if (!minutes || !result.attemptAt) return true;
    return data.today - result.attemptAt.getTime() <= minutes * 60000;
  }
  function shown(worksheetId, studentId) {
    var result = data.result(worksheetId, studentId);
    if (result.state !== "notAssigned" && result.state !== "noRecord" && !inTime(result)) return { state: "outside" };
    return result;
  }
  function average(pairs) {
    var done = pairs.map(function (p) { return shown(p[0], p[1]); }).filter(function (r) { return r.state === "done"; });
    if (!done.length) return null;
    return Math.round(done.reduce(function (sum, r) { return sum + r.percent; }, 0) / done.length);
  }
  function studentAverage(studentId, sheets) { return average(sheets.map(function (w) { return [w, studentId]; })); }
  function sheetAverage(sheetId, studentIds) { return average(studentIds.map(function (s) { return [sheetId, s]; })); }
  function band(percent) { return percent >= 75 ? "good" : percent >= 50 ? "warn" : "bad"; }

  function studentList() {
    var list = state.viewed.students.slice();
    if (state.searchIds.length) list = list.filter(function (id) { return state.searchIds.indexOf(id) !== -1; });
    var sort = state.filter.sortStudents;
    var name = function (id) { return data.student(id).name; };
    if (sort === "nameAsc") list.sort(function (a, b) { return name(a).localeCompare(name(b)); });
    if (sort === "nameDesc") list.sort(function (a, b) { return name(b).localeCompare(name(a)); });
    if (sort === "scoreDesc" || sort === "scoreAsc") {
      var sign = sort === "scoreDesc" ? -1 : 1;
      list.sort(function (a, b) {
        var x = studentAverage(a, state.viewed.worksheets), y = studentAverage(b, state.viewed.worksheets);
        if (x === null) return 1; if (y === null) return -1;
        return sign * (x - y);
      });
    }
    if (state.order && state.order.kind === "byWorksheet") list = orderBy(list, function (id) { return shown(state.order.id, id); });
    return list;
  }
  function worksheetList(students) {
    var list = state.viewed.worksheets.slice();
    if (state.rowSort === "name") list.sort(function (a, b) { return data.worksheet(a).title.localeCompare(data.worksheet(b).title); });
    if (state.rowSort === "newest") list.sort(function (a, b) { return data.worksheet(b).createdOn.localeCompare(data.worksheet(a).createdOn); });
    if (state.order && state.order.kind === "byStudent") list = orderBy(list, function (id) { return shown(id, state.order.id); });
    if (state.order && state.order.kind === "byAverage") {
      var dir = state.order.dir === "asc" ? 1 : -1;
      list.sort(function (a, b) {
        var x = sheetAverage(a, students), y = sheetAverage(b, students);
        if (x === null) return 1; if (y === null) return -1;
        return dir * (x - y);
      });
    }
    return list;
  }
  function orderBy(list, resultOf) {
    var rank = { done: 0, pending: 1, noAnswer: 2, outside: 3, noRecord: 4, notAssigned: 5 };
    var dir = state.order.dir === "asc" ? 1 : -1;
    return list.slice().sort(function (a, b) {
      var x = resultOf(a), y = resultOf(b);
      if (x.state === "done" && y.state === "done") return dir * (x.percent - y.percent);
      return rank[x.state] - rank[y.state];
    });
  }

  function pageInfo() {
    var all = studentList();
    var pages = Math.max(1, Math.ceil(all.length / state.show));
    state.page = Math.min(state.page, pages - 1);
    var first = state.page * state.show;
    return { all: all, pages: pages, first: first, students: all.slice(first, first + state.show) };
  }

  function renderToolbar(info) {
    var total = info.all.length;
    var from = total ? info.first + 1 : 0;
    var to = Math.min(total, info.first + state.show);
    var searchLabel = state.searchIds.length ? plural(state.searchIds.length, "student") : "Search student";
    toolbar.innerHTML =
      '<div class="wa-seg" role="group" aria-label="Rows"><span>Rows</span><div>' +
      '<button type="button" data-rows="worksheet" aria-pressed="' + (state.rows === "worksheet") + '">Worksheets</button>' +
      '<button type="button" data-rows="student" aria-pressed="' + (state.rows === "student") + '">Students</button></div></div>' +
      '<div class="wa-dd"><button type="button" class="wa-select wa-select--sm' + (state.searchIds.length ? " is-set" : "") + '" data-search-open aria-haspopup="dialog" aria-expanded="false">' + searchLabel + "</button></div>" +
      '<div class="wa-pager" aria-label="Students pages"><button type="button" data-page="-1" aria-label="Previous students"' + (state.page ? "" : " disabled") + ">" + ICON.left + "</button>" +
      "<span>" + from + "–" + to + " of " + total + "</span>" +
      '<button type="button" data-page="1" aria-label="Next students"' + (state.page < info.pages - 1 ? "" : " disabled") + ">" + ICON.right + "</button></div>" +
      '<label class="wa-show"><span class="wa-sr">Students per page</span><select data-show>' + [10, 25, 50].map(function (n) {
        return '<option value="' + n + '"' + (n === state.show ? " selected" : "") + ">Show: " + n + "</option>";
      }).join("") + "</select></label>" +
      '<button type="button" class="wa-btn wa-btn--primary wa-btn--icon-text" data-filter>' + ICON.filter + "<span>Filter</span></button>" +
      '<button type="button" class="wa-btn wa-btn--primary wa-btn--square" data-export aria-label="Export" title="Export">' + ICON.download + "</button>";
  }

  var searchPanel = document.createElement("div");
  searchPanel.className = "wa-panel wa-panel--search";
  searchPanel.setAttribute("role", "dialog");
  searchPanel.setAttribute("aria-label", "Search student");
  searchPanel.hidden = true;
  document.body.append(searchPanel);
  var searchQuery = "";

  function renderSearchPanel() {
    var list = state.viewed.students.map(data.student).filter(function (s) { return s.name.toLowerCase().indexOf(searchQuery) !== -1; })
      .sort(function (a, b) { return a.name.localeCompare(b.name); });
    searchPanel.innerHTML =
      '<div class="wa-panel__tools"><label class="wa-search">' + ICON.search + '<input type="search" placeholder="Student name" value="' + escapeHtml(searchQuery) + '" data-search-query></label>' +
      '<button type="button" class="wa-textbtn" data-search-clear' + (state.searchIds.length ? "" : " disabled") + ">Show all</button></div>" +
      '<ul class="wa-options">' + (list.length ? list.map(function (s) {
        return '<li><label class="wa-option"><input type="checkbox" value="' + s.id + '"' + (state.searchIds.indexOf(s.id) !== -1 ? " checked" : "") + '><span class="wa-option__name">' + escapeHtml(s.name) + "</span></label></li>";
      }).join("") : '<li class="wa-none">No student matches.</li>') + "</ul>";
  }
  function placeSearchPanel() {
    var button = toolbar.querySelector("[data-search-open]");
    if (!button || searchPanel.hidden) return;
    var rect = button.getBoundingClientRect();
    searchPanel.style.top = rect.bottom + 6 + "px";
    searchPanel.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - searchPanel.offsetWidth - 8)) + "px";
  }
  function openSearchPanel() {
    closeStudentPanel();
    searchQuery = "";
    renderSearchPanel();
    searchPanel.hidden = false;
    toolbar.querySelector("[data-search-open]").setAttribute("aria-expanded", "true");
    placeSearchPanel();
    searchPanel.querySelector("[data-search-query]").focus();
  }
  function closeSearchPanel() {
    if (searchPanel.hidden) return;
    searchPanel.hidden = true;
    var button = toolbar.querySelector("[data-search-open]");
    if (button) button.setAttribute("aria-expanded", "false");
  }
  searchPanel.addEventListener("change", function (event) {
    var id = event.target.value;
    var at = state.searchIds.indexOf(id);
    if (event.target.checked && at === -1) state.searchIds.push(id);
    if (!event.target.checked && at !== -1) state.searchIds.splice(at, 1);
    state.page = 0;
    render();
    renderSearchPanel();
    toolbar.querySelector("[data-search-open]").setAttribute("aria-expanded", "true");
    placeSearchPanel();
  });
  searchPanel.addEventListener("input", function (event) {
    if (!event.target.matches("[data-search-query]")) return;
    searchQuery = event.target.value.trim().toLowerCase();
    var caret = event.target.selectionStart;
    renderSearchPanel();
    var input = searchPanel.querySelector("[data-search-query]");
    input.focus();
    input.setSelectionRange(caret, caret);
  });
  searchPanel.addEventListener("click", function (event) {
    if (!event.target.closest("[data-search-clear]")) return;
    state.searchIds = [];
    state.page = 0;
    render();
    renderSearchPanel();
  });

  toolbar.addEventListener("click", function (event) {
    var rows = event.target.closest("[data-rows]");
    if (rows) { state.rows = rows.getAttribute("data-rows"); state.order = null; render(); return; }
    var step = event.target.closest("[data-page]");
    if (step) { state.page += Number(step.getAttribute("data-page")); render(); return; }
    if (event.target.closest("[data-search-open]")) { if (searchPanel.hidden) openSearchPanel(); else closeSearchPanel(); return; }
    if (event.target.closest("[data-filter]")) {
      window.QuestionListFilter.open(state.filter, function (values) { state.filter = values; state.page = 0; render(); });
      return;
    }
    if (event.target.closest("[data-export]")) toast("Export downloads this table (not part of the mockup).");
  });
  toolbar.addEventListener("change", function (event) {
    if (!event.target.matches("[data-show]")) return;
    state.show = Number(event.target.value);
    state.page = 0;
    render();
  });

  document.addEventListener("click", function (event) {
    if (!studentPanel.hidden && !event.target.closest("#wa-students-panel, #wa-students-button, [data-open]")) closeStudentPanel();
    if (!searchPanel.hidden && !event.target.closest(".wa-panel--search, [data-search-open]")) closeSearchPanel();
  });
  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    if (!studentPanel.hidden) { closeStudentPanel(); studentsButton.focus(); }
    if (!searchPanel.hidden) closeSearchPanel();
  });
  window.addEventListener("scroll", placeSearchPanel, { passive: true });

  function sortPair(kind, id, label) {
    var on = state.order && state.order.kind === kind && state.order.id === id ? state.order.dir : "";
    return '<span class="wa-sort">' +
      '<button type="button" class="wa-sort__btn' + (on === "desc" ? " is-on" : "") + '" data-order="' + kind + '" data-id="' + id + '" data-dir="desc" title="' + escapeHtml(label) + ', highest first">' + ICON.down + "</button>" +
      '<button type="button" class="wa-sort__btn' + (on === "asc" ? " is-on" : "") + '" data-order="' + kind + '" data-id="' + id + '" data-dir="asc" title="' + escapeHtml(label) + ', lowest first">' + ICON.up + "</button></span>";
  }
  function name(studentId, index) { return state.hideNames ? "Student " + (index + 1) : data.student(studentId).name; }
  function fullName(text, css) {
    return '<span class="' + css + '" data-fullname="' + escapeHtml(text) + '" tabindex="0">' + escapeHtml(text) + "</span>";
  }
  function scoreCell(sheetId, studentId) {
    var r = shown(sheetId, studentId);
    var label = data.worksheet(sheetId).title + " · " + data.student(studentId).name + ": ";
    var attrs = ' data-w="' + sheetId + '" data-s="' + studentId + '" tabindex="0"';
    if (r.state === "done") return '<td class="wa-cell wa-' + band(r.percent) + '"' + attrs + ' title="' + escapeHtml(label + r.earned + " of " + r.total + " marks") + '">' + r.percent + "%</td>";
    if (r.state === "pending") return '<td class="wa-cell wa-pm"' + attrs + ' title="' + escapeHtml(label + "pending marking") + '">PM</td>';
    if (r.state === "noAnswer") return '<td class="wa-cell wa-na"' + attrs + ' title="' + escapeHtml(label + "opened, no answer") + '">NA</td>';
    if (r.state === "noRecord") return '<td class="wa-cell wa-nr"' + attrs + ' title="' + escapeHtml(label + "not opened yet") + '">NR</td>';
    if (r.state === "outside") return '<td class="wa-cell wa-out" title="' + escapeHtml(label + "attempt outside the chosen Attempt Time") + '">·</td>';
    return '<td class="wa-cell wa-none-cell" title="' + escapeHtml(label + "not given to this student") + '">–</td>';
  }
  function averageCell(value, tag) {
    return "<" + (tag || "td") + ' class="wa-avg-cell">' + (value === null ? "–" : value + "%") + "</" + (tag || "td") + ">";
  }
  function corner(label) {
    return '<th class="wa-corner" scope="col"><span class="wa-head-label">' + label + "</span>" +
      '<label class="wa-switch"><input type="checkbox" data-hide-names' + (state.hideNames ? " checked" : "") + "><span></span>Hide names</label>" +
      (state.rows === "worksheet"
        ? '<label class="wa-sortby">Sort by <select data-row-sort><option value="newest"' + (state.rowSort === "newest" ? " selected" : "") + '>Newest</option><option value="name"' + (state.rowSort === "name" ? " selected" : "") + ">Name A–Z</option></select></label>"
        : "") + "</th>";
  }
  function sheetLabel(sheet, compact) {
    return '<a class="wa-sheet-link" href="' + QUESTION_LIST_URL + '" title="Open the Question List of ' + escapeHtml(sheet.title) + '">' + escapeHtml(sheet.title) + "</a>" +
      '<span class="wa-sheet-meta">' + escapeHtml(sheet.className) + (compact ? "" : " · From " + sheet.source) + "</span>";
  }

  function render() {
    if (!state.viewed) return;
    var info = pageInfo();
    renderToolbar(info);
    var averageStudents = state.filter.averageScope === "all" ? info.all : info.students;
    var sheets = worksheetList(averageStudents);
    table.setAttribute("data-rows", state.rows);
    var html;

    if (state.rows === "worksheet") {
      html = "<thead><tr class=\"wa-head\">" + corner("Worksheet") +
        '<th class="wa-avg" scope="col"><span class="wa-head-label">Average<br>score</span>' + sortPair("byAverage", "all", "Sort worksheets by average score") + "</th>" +
        info.students.map(function (id, i) {
          var n = name(id, info.first + i);
          return '<th class="wa-col" scope="col"><img class="wa-avatar" src="' + AVATAR + '" alt="">' + fullName(n, "wa-name") +
            sortPair("byStudent", id, "Sort worksheets by " + (state.hideNames ? "this student" : n) + "'s score") + "</th>";
        }).join("") + "</tr>" +
        '<tr class="wa-sum"><th scope="row">Average</th>' + averageCell(average(sheets.reduce(function (pairs, w) { return pairs.concat(averageStudents.map(function (s) { return [w, s]; })); }, []))) +
        info.students.map(function (id) { return averageCell(studentAverage(id, sheets)); }).join("") + "</tr></thead><tbody>" +
        sheets.map(function (wid) {
          var sheet = data.worksheet(wid);
          return '<tr><th class="wa-rowhead" scope="row">' +
            '<a class="wa-sheet-link" href="' + QUESTION_LIST_URL + '" title="Open the Question List of ' + escapeHtml(sheet.title) + '">' + escapeHtml(sheet.title) + "</a>" +
            '<span class="wa-rowhead__line"><span class="wa-sheet-meta">' + escapeHtml(sheet.className) + " · From " + sheet.source + "</span>" +
            '<span class="wa-rowtools">' + sortPair("byWorksheet", wid, "Sort students by score on this worksheet") +
            '<button type="button" class="wa-icon-btn" data-info="' + wid + '" aria-label="About ' + escapeHtml(sheet.title) + '">' + ICON.info + "</button></span></span></th>" +
            averageCell(sheetAverage(wid, averageStudents)) +
            info.students.map(function (sid) { return scoreCell(wid, sid); }).join("") + "</tr>";
        }).join("") + "</tbody>";
    } else {
      html = "<thead><tr class=\"wa-head\">" + corner("Student") +
        '<th class="wa-avg" scope="col"><span class="wa-head-label">Average<br>score</span>' + sortPair("byAverage", "all", "Sort students by average score") + "</th>" +
        sheets.map(function (wid) {
          var sheet = data.worksheet(wid);
          return '<th class="wa-col wa-col--sheet" scope="col"><span class="wa-col__title">' + sheetLabel(sheet, true) + "</span>" +
            '<span class="wa-coltools">' + sortPair("byWorksheet", wid, "Sort students by score on " + sheet.title) +
            '<button type="button" class="wa-icon-btn" data-info="' + wid + '" aria-label="About ' + escapeHtml(sheet.title) + '">' + ICON.info + "</button></span></th>";
        }).join("") + "</tr>" +
        '<tr class="wa-sum"><th scope="row">Average</th>' + averageCell(average(sheets.reduce(function (pairs, w) { return pairs.concat(averageStudents.map(function (s) { return [w, s]; })); }, []))) +
        sheets.map(function (wid) { return averageCell(sheetAverage(wid, averageStudents)); }).join("") + "</tr></thead><tbody>";
      var students = info.students.slice();
      if (state.order && state.order.kind === "byAverage") {
        var dir = state.order.dir === "asc" ? 1 : -1;
        students.sort(function (a, b) {
          var x = studentAverage(a, sheets), y = studentAverage(b, sheets);
          if (x === null) return 1; if (y === null) return -1;
          return dir * (x - y);
        });
      }
      html += students.map(function (sid) {
        var n = name(sid, info.all.indexOf(sid));
        return '<tr><th class="wa-rowhead wa-rowhead--student" scope="row"><img class="wa-avatar wa-avatar--sm" src="' + AVATAR + '" alt="">' + fullName(n, "wa-rowname") +
          '<span class="wa-rowtools">' + sortPair("byStudent", sid, "Sort worksheets by " + (state.hideNames ? "this student" : n) + "'s score") + "</span></th>" +
          averageCell(studentAverage(sid, sheets)) +
          sheets.map(function (wid) { return scoreCell(wid, sid); }).join("") + "</tr>";
      }).join("") + "</tbody>";
    }
    table.innerHTML = html;
    fit();
  }

  table.addEventListener("click", function (event) {
    var order = event.target.closest("[data-order]");
    if (order) {
      var next = { kind: order.getAttribute("data-order"), id: order.getAttribute("data-id"), dir: order.getAttribute("data-dir") };
      var same = state.order && state.order.kind === next.kind && state.order.id === next.id && state.order.dir === next.dir;
      state.order = same ? null : next;
      render();
      return;
    }
    var info = event.target.closest("[data-info]");
    if (info) { openInfo(info.getAttribute("data-info")); return; }
    var link = event.target.closest(".wa-sheet-link");
    if (link) return;
    var cell = event.target.closest("td[data-w]");
    if (cell) openAttempt(cell.getAttribute("data-w"), cell.getAttribute("data-s"));
  });
  table.addEventListener("keydown", function (event) {
    if (event.key !== "Enter" && event.key !== " ") return;
    var cell = event.target.closest("td[data-w]");
    if (!cell) return;
    event.preventDefault();
    openAttempt(cell.getAttribute("data-w"), cell.getAttribute("data-s"));
  });
  table.addEventListener("change", function (event) {
    if (event.target.matches("[data-hide-names]")) { state.hideNames = event.target.checked; render(); }
    if (event.target.matches("[data-row-sort]")) { state.rowSort = event.target.value; state.order = null; render(); }
  });

  var infoDialog = document.createElement("dialog");
  infoDialog.className = "wa-dialog wa-dialog--small";
  document.body.append(infoDialog);
  infoDialog.addEventListener("click", function (event) {
    if (event.target === infoDialog || event.target.closest("[data-close]")) infoDialog.close();
  });

  function dialogHead(title, sub) {
    return '<div class="wa-dialog__head"><div><h2>' + escapeHtml(title) + "</h2>" + (sub ? '<p class="wa-dialog__sub">' + escapeHtml(sub) + "</p>" : "") + "</div>" +
      '<button type="button" class="wa-icon-btn" data-close aria-label="Close">' + ICON.close + "</button></div>";
  }
  function facts(rows) {
    return '<dl class="wa-facts">' + rows.map(function (row) { return "<dt>" + row[0] + "</dt><dd>" + row[1] + "</dd>"; }).join("") + "</dl>";
  }

  function openInfo(wid) {
    var sheet = data.worksheet(wid);
    var m = markedOf(sheet);
    infoDialog.innerHTML = dialogHead(sheet.title, sheet.subject + " · " + sheet.level) +
      facts([
        ["Class", escapeHtml(sheet.className)], ["Assigned by", escapeHtml(sheet.assignedBy)], ["Relation", escapeHtml(sheet.relation)],
        ["From", sheet.source === "Admin" ? "Admin worksheet" : "Tutor worksheet"], ["Created on", shortDate(sheet.createdOn)],
        ["Assigned", plural(m.assigned, "student")], ["Marked", m.marked + " of " + m.assigned], ["Total marks", String(sheet.marks)]
      ]) +
      '<div class="wa-dialog__foot"><a class="wa-btn wa-btn--primary" href="' + QUESTION_LIST_URL + '">Open Question List</a></div>';
    infoDialog.showModal();
  }

  var STATE_TEXT = { done: "Submitted and marked", pending: "Submitted, pending marking", noAnswer: "Opened, no answer", noRecord: "Not opened yet", notAssigned: "Not given to this student", outside: "Outside the chosen Attempt Time" };
  function openAttempt(wid, sid) {
    var sheet = data.worksheet(wid);
    var result = shown(wid, sid);
    var studentName = state.hideNames ? "Student" : data.student(sid).name;
    var rows = [["Status", STATE_TEXT[result.state]]];
    if (result.state === "done") rows.unshift(["Score", "<b>" + result.percent + "%</b> · " + result.earned + " of " + result.total + " marks"]);
    if (result.attemptAt) {
      rows.push(["Attempted", result.attemptAt.toLocaleString("en-SG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })]);
      rows.push(["Time spent", result.minutes + " min"]);
    }
    var classAvg = sheetAverage(wid, state.viewed.students);
    if (classAvg !== null) rows.push(["Average of the chosen students", classAvg + "%"]);
    infoDialog.innerHTML = dialogHead(studentName, sheet.title) + facts(rows) +
      '<div class="wa-dialog__foot"><a class="wa-btn wa-btn--primary" href="' + QUESTION_LIST_URL + '">Open Question List</a></div>';
    infoDialog.showModal();
  }

  function stickTop() {
    var top = 0;
    document.querySelectorAll(".nav-bg, .performance-tabs").forEach(function (el) {
      var position = getComputedStyle(el).position;
      if ((position === "fixed" || position === "sticky") && el.offsetHeight) top = Math.max(top, el.getBoundingClientRect().bottom);
    });
    return top;
  }
  function updateStick() {
    var top = stickTop();
    document.documentElement.style.setProperty("--wa-stick", top + "px");
    document.documentElement.style.setProperty("--wa-toolbar-h", (toolbar.hidden ? 0 : toolbar.offsetHeight) + "px");
    toolbar.classList.toggle("is-stuck", !toolbar.hidden && toolbar.getBoundingClientRect().top <= top + 1 && window.scrollY > 0);
  }
  function fit() {
    area.classList.remove("qd-overflow");
    window.pinPageSideways(area, false);
    var room = area.clientWidth;
    var wide = table.offsetWidth > room + 1 && !window.matchMedia("(max-width: 760px)").matches;
    area.classList.toggle("qd-overflow", wide);
    window.pinPageSideways(area, wide);
    updateStick();
    document.dispatchEvent(new CustomEvent("qd:render"));
  }
  window.addEventListener("scroll", updateStick, { passive: true });
  window.addEventListener("resize", function () { if (state.viewed) fit(); else updateStick(); });

  updatePickBar();
  updateStick();
})();
