(function () {
  var area = document.querySelector(".qd-area");
  var table = document.getElementById("qd-table");
  if (!area || !table) return;

  var root = document.documentElement;
  var finePointer = window.matchMedia("(pointer: fine) and (min-width: 761px)");
  var STEP = 240;
  var CHEVRON = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M15 18l-6-6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  var bar = document.createElement("div");
  bar.className = "ql-hbar";
  bar.hidden = true;
  bar.innerHTML =
    '<button type="button" class="ql-hbar__btn" data-step="-1" aria-label="Scroll table left">' + CHEVRON + "</button>" +
    '<div class="ql-hbar__track"><div class="ql-hbar__thumb" role="scrollbar" aria-orientation="horizontal" aria-label="Scroll table sideways" tabindex="0"></div></div>' +
    '<button type="button" class="ql-hbar__btn ql-hbar__btn--next" data-step="1" aria-label="Scroll table right">' + CHEVRON + "</button>";
  document.body.appendChild(bar);
  var track = bar.querySelector(".ql-hbar__track");
  var thumb = bar.querySelector(".ql-hbar__thumb");

  var active = false; // bar shown and the browser's own sideways bar hidden

  function maxScroll() { return Math.max(0, root.scrollWidth - root.clientWidth); }

  function update() {
    var rect = table.getBoundingClientRect();
    var wide = area.classList.contains("qd-overflow");
    var inView = rect.top < window.innerHeight - 60 && rect.bottom > 120;
    var on = finePointer.matches && wide && inView;
    root.classList.toggle("ql-hbar-page", finePointer.matches && wide);
    if (on !== active) { active = on; bar.hidden = !on; }
    if (!on) return;

    var max = maxScroll();
    var trackWidth = track.clientWidth;
    var thumbWidth = Math.max(48, Math.round(trackWidth * root.clientWidth / root.scrollWidth));
    var left = max ? Math.round((trackWidth - thumbWidth) * window.scrollX / max) : 0;
    thumb.style.width = thumbWidth + "px";
    thumb.style.transform = "translateX(" + left + "px)";
    thumb.setAttribute("aria-valuenow", String(Math.round(max ? (window.scrollX / max) * 100 : 0)));
    bar.querySelector('[data-step="-1"]').disabled = window.scrollX <= 0;
    bar.querySelector('[data-step="1"]').disabled = window.scrollX >= max - 1;
  }

  function scrollToX(x) { window.scrollTo(x, window.scrollY); update(); }
  function scrollByX(dx) { scrollToX(window.scrollX + dx); }

  thumb.addEventListener("pointerdown", function (event) {
    event.preventDefault();
    thumb.setPointerCapture(event.pointerId);
    thumb.classList.add("is-dragging");
    var startX = event.clientX;
    var startScroll = window.scrollX;
    var ratio = maxScroll() / Math.max(1, track.clientWidth - thumb.offsetWidth);
    function move(e) { scrollToX(startScroll + (e.clientX - startX) * ratio); }
    function end() {
      thumb.classList.remove("is-dragging");
      thumb.removeEventListener("pointermove", move);
      thumb.removeEventListener("pointerup", end);
      thumb.removeEventListener("pointercancel", end);
    }
    thumb.addEventListener("pointermove", move);
    thumb.addEventListener("pointerup", end);
    thumb.addEventListener("pointercancel", end);
  });

  track.addEventListener("pointerdown", function (event) {
    if (event.target !== track) return;
    var thumbRect = thumb.getBoundingClientRect();
    scrollByX((event.clientX < thumbRect.left ? -1 : 1) * root.clientWidth * 0.8);
  });

  bar.addEventListener("click", function (event) {
    var button = event.target.closest("[data-step]");
    if (button) scrollByX(Number(button.getAttribute("data-step")) * STEP);
  });

  thumb.addEventListener("keydown", function (event) {
    if (event.key === "ArrowLeft") { scrollByX(-STEP / 3); event.preventDefault(); }
    if (event.key === "ArrowRight") { scrollByX(STEP / 3); event.preventDefault(); }
  });

  window.addEventListener("wheel", function (event) {
    if (!root.classList.contains("ql-hbar-page") || event.ctrlKey) return;
    var dx = event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX;
    if (!dx || (!event.shiftKey && Math.abs(event.deltaX) <= Math.abs(event.deltaY))) return;
    if (event.target.closest && event.target.closest("dialog")) return;
    event.preventDefault();
    scrollByX(event.deltaMode === 1 ? dx * 16 : dx);
  }, { passive: false });

  document.addEventListener("keydown", function (event) {
    if (!root.classList.contains("ql-hbar-page") || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    var target = event.target;
    if (target !== document.body && target !== root && !(target.closest && target.closest(".qd-table"))) return;
    if (target.matches && target.matches("input, select, textarea, [contenteditable]")) return;
    scrollByX(event.key === "ArrowLeft" ? -40 : 40);
    event.preventDefault();
  });

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  document.addEventListener("qd:render", function () { requestAnimationFrame(update); });
  if (finePointer.addEventListener) finePointer.addEventListener("change", update);
  if (window.ResizeObserver) new ResizeObserver(update).observe(table);
  update();
})();
