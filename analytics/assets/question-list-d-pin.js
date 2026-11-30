(function () {
  "use strict";

  var bar = document.querySelector(".report-option--filter-bar");
  var toolbar = document.querySelector(".qd-toolbar");
  var statusButton = document.getElementById("status-button");
  var statusMenu = document.getElementById("status-menu");
  var isV2 = !!document.body.dataset.qlV2;

  var audience = document.querySelector(".qd-audience");
  var guests = audience.querySelector('[data-audience="guests"]');

  function controls() {
    if (isV2) return Array.prototype.slice.call(bar.children);
    var download = bar.querySelector(".bg-blue").parentElement;
    return [
      document.querySelector(".qd-seg"),
      statusButton.closest(".report-option--status"),
      bar.querySelector(".report-option--search"),
      document.querySelector(".qd-pager"),
      bar.querySelector(".report-option--quantity-show"),
      bar.querySelector(".report-option--filter"),
      download
    ].filter(Boolean);
  }

  var pin = document.createElement("div");
  pin.className = "qd-pin report-option--filter-bar";
  document.body.append(pin);

  var moved = [];
  var pinned = false;

  function move(node, target, before) {
    var marker = document.createComment("pinned");
    node.before(marker);
    moved.push({ node: node, marker: marker });
    target.insertBefore(node, before || null);
  }

  function syncStatus() {
    if (!pinned) return;
    if (!isV2 && audience.parentElement !== statusMenu) statusMenu.prepend(audience);
    var active = statusMenu.querySelector(".dropdown-item.active b");
    var face = guests.getAttribute("aria-pressed") === "true" ? "Guests" : active ? active.textContent : "";
    if (statusButton.dataset.count !== face) statusButton.dataset.count = face;
  }
  new MutationObserver(syncStatus).observe(statusMenu, { childList: true });
  audience.addEventListener("click", function () { setTimeout(syncStatus); });

  function setPinned(on) {
    if (on === pinned) return;
    if (on) {
      bar.style.minHeight = bar.offsetHeight + "px";
      toolbar.style.minHeight = toolbar.offsetHeight + "px";
      var download = bar.querySelector(".bg-blue");
      if (download) {
        download.title = "Download Report";
        download.setAttribute("aria-label", "Download Report");
        download.parentElement.classList.add("qd-pin__download");
      }
      controls().forEach(function (node) { move(node, pin); });
      if (!isV2) move(audience, statusMenu, statusMenu.firstChild);
    } else {
      moved.reverse().forEach(function (item) { item.marker.replaceWith(item.node); });
      moved = [];
      bar.style.minHeight = "";
      toolbar.style.minHeight = "";
    }
    pinned = on;
    pin.classList.toggle("is-on", on);
    document.querySelectorAll(".dropdown-menu.show").forEach(function (menu) { menu.classList.remove("show"); });
    syncStatus();
    window.dispatchEvent(new Event("scroll"));
  }

  var busy = false;
  function update() {
    if (busy) return;
    busy = true;
    setPinned(window.innerWidth >= 1200 && toolbar.getBoundingClientRect().bottom < 0);
    busy = false;
  }

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
})();
