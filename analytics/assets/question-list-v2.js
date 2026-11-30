(function () {
  "use strict";

  var variant = document.body.dataset.qlV2;
  var bar = document.querySelector(".report-option--filter-bar");
  var statusButton = document.getElementById("status-button");
  var statusMenu = document.getElementById("status-menu");
  var audience = bar.querySelector(".qe-audience, .qd-audience");
  var download = bar.querySelector(".bg-blue");

  if (download) {
    download.title = "Download Report";
    download.setAttribute("aria-label", "Download Report");
    download.parentElement.classList.add("v2-download");
  }

  var statusWrap = statusButton.closest(".report-option--status");
  var guests = audience.querySelector('[data-audience="guests"]');

  function syncStatus() {
    if (audience.parentElement !== statusMenu) statusMenu.prepend(audience);
    var active = statusMenu.querySelector(".dropdown-item.active b");
    var face = guests.getAttribute("aria-pressed") === "true" ? "Guests" : active ? active.textContent : "";
    if (statusButton.dataset.count !== face) statusButton.dataset.count = face;
  }
  new MutationObserver(syncStatus).observe(statusMenu, { childList: true });
  audience.addEventListener("click", function () { setTimeout(syncStatus); });
  syncStatus();

  function range(first, last, total) {
    return total ? first + "–" + last + " of " + total : "0 of 0";
  }

  if (variant === "e") {
    var api = window.QuestionListE;
    var toolbar = document.querySelector(".qe-toolbar");
    var rows = toolbar.querySelector(".qe-seg");
    var paginator = bar.querySelector(".report-option--paginator");
    var input = paginator.querySelector('[data-ql="page"]');

    bar.insertBefore(rows, bar.firstChild);
    rows.addEventListener("click", function () {
      setTimeout(function () {
        rows.querySelectorAll("[data-rows]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.rows === api.state.rows); });
      });
    });

    var label = document.createElement("button");
    label.type = "button";
    label.className = "v2-range";
    label.title = "Go to page";
    paginator.querySelector(".wq-paginator").insertBefore(label, input);
    var editing = function (on) { paginator.classList.toggle("is-editing", on); if (on) { input.focus(); input.select(); } };
    label.addEventListener("click", function (event) { event.stopPropagation(); editing(true); });
    input.addEventListener("blur", function () { editing(false); });
    input.addEventListener("keydown", function (event) { if (event.key === "Enter") input.blur(); });

    var update = function () {
      var total = api.list().length;
      var first = (api.state.page - 1) * api.state.pageSize + 1;
      label.textContent = range(first, Math.min(total, first + api.state.pageSize - 1), total);
      syncStatus();
    };
    document.addEventListener("qe:render", update);
    update();
  }

  if (variant === "d") {
    var seg = document.querySelector(".qd-seg");
    var pager = document.querySelector(".qd-pager");
    var filter = bar.querySelector(".report-option--filter");

    bar.insertBefore(seg, bar.firstChild);
    bar.insertBefore(pager, filter);
    bar.insertBefore(bar.querySelector(".report-option--quantity-show"), filter);

    var rangeLabel = pager.querySelector('[data-qd="range"]');
    var shorten = function () {
      var text = rangeLabel.textContent.replace(/^Students /, "");
      if (rangeLabel.textContent !== text) rangeLabel.textContent = text;
    };
    new MutationObserver(shorten).observe(rangeLabel, { childList: true });
    shorten();
    document.addEventListener("qd:render", syncStatus);
  }
})();
