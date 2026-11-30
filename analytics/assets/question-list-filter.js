(function () {
  "use strict";

  var SECTIONS = [
    {
      key: "sortStudents", label: "Sort Student List by",
      options: [
        ["random", "Random"], ["nameAsc", "Student Name: A - Z"], ["nameDesc", "Student Name: Z - A"],
        ["scoreDesc", "Highest to Lowest Score"], ["scoreAsc", "Lowest to Highest Score"]
      ]
    },
    {
      key: "attemptMinutes", label: "Attempt Time",
      options: [
        ["0", "All time"], ["43200", "Last 30 days"], ["10080", "Last 7 days"],
        ["1440", "Last 24 hours"], ["360", "Last 6 hours"], ["60", "Last 1 hour"]
      ]
    },
    {
      key: "averageScope", label: "Show Average Score by",
      options: [["page", "This Page"], ["all", "All Student"]]
    }
  ];

  var DEFAULTS = { sortStudents: "random", attemptMinutes: "0", averageScope: "page" };

  var dialog = null;
  var applyCallback = null;

  function build() {
    dialog = document.createElement("dialog");
    dialog.className = "qlf";
    dialog.setAttribute("aria-labelledby", "qlf-title");
    dialog.innerHTML =
      '<form method="dialog" class="qlf__form">' +
      '<header class="qlf__head"><h2 id="qlf-title">Filter</h2>' +
      '<button type="button" class="qlf__close" aria-label="Close" data-qlf="close">×</button></header>' +
      SECTIONS.map(function (section) {
        return (
          '<fieldset class="qlf__section"><legend>' + section.label + "</legend>" +
          section.options.map(function (option) {
            var id = "qlf-" + section.key + "-" + option[0];
            return '<label class="qlf__option" for="' + id + '"><input type="radio" name="' + section.key + '" value="' + option[0] + '" id="' + id + '">' + option[1] + "</label>";
          }).join("") +
          "</fieldset>"
        );
      }).join("") +
      '<footer class="qlf__foot"><button type="button" class="qlf__btn qlf__btn--outline" data-qlf="reset">Reset filter</button>' +
      '<button type="button" class="qlf__btn qlf__btn--primary" data-qlf="apply">Apply Filter</button></footer>' +
      "</form>";
    document.body.append(dialog);

    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) dialog.close();
      var action = event.target.closest("[data-qlf]");
      if (!action) return;
      if (action.dataset.qlf === "close") dialog.close();
      if (action.dataset.qlf === "reset") setValues(DEFAULTS);
      if (action.dataset.qlf === "apply") {
        var values = {};
        SECTIONS.forEach(function (section) {
          var checked = dialog.querySelector('input[name="' + section.key + '"]:checked');
          values[section.key] = checked ? checked.value : DEFAULTS[section.key];
        });
        dialog.close();
        if (applyCallback) applyCallback(values);
      }
    });
  }

  function setValues(values) {
    SECTIONS.forEach(function (section) {
      var input = dialog.querySelector('input[name="' + section.key + '"][value="' + String(values[section.key]) + '"]');
      if (input) input.checked = true;
    });
  }

  window.QuestionListFilter = {
    defaults: DEFAULTS,
    open: function (values, onApply) {
      if (!dialog) build();
      applyCallback = onApply;
      setValues(values);
      dialog.showModal();
    }
  };
})();

(function () {
  "use strict";
  function place() {
    var nav = document.querySelector(".nav-bg");
    var bar = document.querySelector(".ql-proto-bar");
    if (!nav || !bar) return;
    nav.style.removeProperty("top");
    if (getComputedStyle(nav).position !== "fixed") return;
    nav.style.setProperty("top", Math.max(0, bar.getBoundingClientRect().bottom) + "px", "important");
  }
  window.addEventListener("scroll", place, { passive: true });
  window.addEventListener("resize", place);
  place();
})();

(function () {
  "use strict";
  var bubble = null;

  function hide() {
    if (bubble) bubble.remove();
    bubble = null;
  }

  function show(target) {
    hide();
    bubble = document.createElement("div");
    bubble.className = "ql-name-bubble";
    bubble.setAttribute("role", "status");
    bubble.textContent = target.getAttribute("data-fullname");
    bubble.style.cssText = "position:fixed;z-index:2000;max-width:min(260px,calc(100vw - 16px));padding:8px 12px;border-radius:10px;" +
      "background:#302574;color:#fff;font:700 13px/18px Montserrat,sans-serif;box-shadow:0 6px 16px rgba(48,37,116,.3);";
    document.body.append(bubble);
    var r = target.getBoundingClientRect();
    var left = Math.max(8, Math.min(r.left + r.width / 2 - bubble.offsetWidth / 2, window.innerWidth - bubble.offsetWidth - 8));
    var top = r.bottom + 6;
    if (top + bubble.offsetHeight > window.innerHeight - 8) top = r.top - bubble.offsetHeight - 6;
    bubble.style.left = left + "px";
    bubble.style.top = Math.max(8, top) + "px";
  }

  document.addEventListener("click", function (event) {
    var target = event.target.closest && event.target.closest("[data-fullname]");
    if (!target) { hide(); return; }
    event.stopPropagation();
    event.preventDefault();
    show(target);
  }, true);
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") hide();
    if (event.key === "Enter" && event.target.matches && event.target.matches("[data-fullname]")) show(event.target);
  });
  window.addEventListener("scroll", hide, { passive: true, capture: true });
})();

(function () {
  "use strict";
  var table = document.querySelector(".qe-table, .qd-table");
  if (!table) return;
  var box = table.parentElement;
  var strip = document.createElement("div");
  strip.className = "ql-strip";
  strip.setAttribute("aria-hidden", "true");
  strip.style.cssText = "position:fixed;z-index:4;height:36px;overflow:hidden;background:#fff;border-bottom:2px solid #302574;" +
    "box-shadow:0 6px 10px -8px rgba(48,37,116,.4);font:700 11px/36px Montserrat,sans-serif;color:#302574;display:none;";
  document.body.append(strip);

  function headerBottom() {
    var bottom = 0;
    document.querySelectorAll(".nav-bg, .performance-tabs").forEach(function (el) {
      var position = getComputedStyle(el).position;
      if ((position === "fixed" || position === "sticky") && el.offsetHeight) bottom = Math.max(bottom, el.getBoundingClientRect().bottom);
    });
    return bottom;
  }

  function label(cell) {
    var named = cell.querySelector("[data-fullname]");
    if (named) return named.getAttribute("data-fullname").split(" ")[0];
    var id = cell.querySelector(".qe-avg-title") || cell.classList.contains("qd-avg") ? "Average" : cell.querySelector("b, .qd-q__id, .qd-head-label");
    return typeof id === "string" ? id : (id || cell).textContent.trim().slice(0, 8);
  }

  function piece(text, left, width, extra) {
    var el = document.createElement("span");
    el.textContent = text;
    el.style.cssText = "position:absolute;top:0;height:36px;box-sizing:border-box;padding:0 3px;overflow:hidden;white-space:nowrap;" +
      "text-overflow:ellipsis;text-align:center;left:" + left + "px;width:" + width + "px;" + (extra || "");
    strip.append(el);
  }

  function update() {
    var head = table.tHead;
    var top = headerBottom();
    var show = window.innerWidth <= 760 && head && !box.hidden &&
      head.getBoundingClientRect().bottom < top + 36 && table.getBoundingClientRect().bottom > top + 90;
    strip.style.display = show ? "block" : "none";
    if (!show) return;
    var area = box.getBoundingClientRect();
    strip.style.top = top + "px";
    strip.style.left = area.left + "px";
    strip.style.width = area.width + "px";
    strip.textContent = "";
    var cells = Array.prototype.slice.call(head.rows[0].cells);
    var pinned = cells.slice(1).filter(function (cell) {
      var style = getComputedStyle(cell);
      return style.position === "sticky" && style.left !== "auto";
    });
    var covered = pinned.reduce(function (edge, cell) { return Math.max(edge, cell.getBoundingClientRect().right); },
      cells[0].getBoundingClientRect().right);
    cells.slice(1).forEach(function (cell) {
      if (pinned.indexOf(cell) !== -1) return;
      var r = cell.getBoundingClientRect();
      var from = Math.max(r.left, covered);
      var width = Math.min(r.right, area.right) - from;
      if (width >= 36) piece(label(cell), from - area.left, width);
    });
    pinned.forEach(function (cell) {
      var r = cell.getBoundingClientRect();
      piece(label(cell), r.left - area.left, r.width, "background:#fff;");
    });
    var first = cells[0].getBoundingClientRect();
    var title = cells[0].querySelector("b, .qd-head-label");
    piece(title ? title.textContent : "", first.left - area.left, first.width, "background:#302574;color:#fff;");
  }

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  box.addEventListener("scroll", update, { passive: true });
  document.addEventListener("qe:render", update);
  document.addEventListener("qd:render", update);
})();

(function () {
  "use strict";
  var touched = [];

  window.pinPageSideways = function (area, on) {
    touched.forEach(function (entry) { entry[0].setAttribute("style", entry[1]); });
    touched = [];
    if (!on) return;
    var width = document.documentElement.clientWidth + "px";
    function set(el, styles) {
      touched.push([el, el.getAttribute("style") || ""]);
      Object.keys(styles).forEach(function (name) { el.style.setProperty(name, styles[name]); });
    }
    var blocks = [];
    for (var node = area; node && node !== document.body; node = node.parentElement) {
      Array.prototype.forEach.call(node.parentElement.children, function (sibling) {
        if (sibling === node || !sibling.offsetHeight || sibling.tagName === "DIALOG") return;
        var position = getComputedStyle(sibling).position;
        if (position === "fixed" || position === "absolute") return;
        var styles = { left: "0px", width: width, "max-width": width };
        if (position !== "sticky") styles.position = "sticky";
        set(sibling, styles);
        blocks.push(sibling);
      });
      if (node !== area && node.parentElement) set(node, { width: "max-content", "min-width": "100%", "max-width": "none" });
    }
    blocks.sort(function (a, b) { return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1; })
      .forEach(function (block, i) {
        if (getComputedStyle(block).zIndex === "auto") block.style.setProperty("z-index", String(20 - i));
      });
  };
})();
