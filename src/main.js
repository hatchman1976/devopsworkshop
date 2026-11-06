/* The website is the source: no build, remote runtime or analytics required. */
(() => {
  "use strict";
  const root = document.getElementById("impress");
  const slides = Array.from(root.querySelectorAll(".step"));
  const previous = document.getElementById("previous");
  const next = document.getElementById("next");
  const status = document.getElementById("slide-status");
  const notesDialog = document.getElementById("notes-dialog");
  const contentsDialog = document.getElementById("contents-dialog");
  const notesContent = document.getElementById("notes-content");
  const contentsList = document.getElementById("contents-list");
  let current = 0;
  let api;

  function title(slide) {
    return (slide.querySelector("h1, h2")?.textContent || slide.id).replace(/\s+/g, " ").trim();
  }
  function sync(slide) {
    current = Math.max(0, slides.indexOf(slide));
    previous.disabled = current === 0;
    next.disabled = current === slides.length - 1;
    status.textContent = `${current + 1} / ${slides.length}`;
    status.setAttribute("aria-label", `Slide ${current + 1} of ${slides.length}: ${title(slide)}`);
    document.getElementById("notes-heading").textContent = `${current + 1}. ${title(slide)}`;
    notesContent.replaceChildren(...Array.from(slide.querySelector(".notes").childNodes, node => node.cloneNode(true)));
    for (const link of contentsList.querySelectorAll("a")) {
      if (link.hash === `#${slide.id}`) link.setAttribute("aria-current", "step");
      else link.removeAttribute("aria-current");
    }
    for (const step of slides) {
      if (step === slide) step.removeAttribute("inert");
      else step.setAttribute("inert", "");
    }
  }
  function go(index) {
    const bounded = Math.max(0, Math.min(slides.length - 1, index));
    if (bounded !== current) api.goto(slides[bounded]);
  }
  function toggle(dialog) {
    if (dialog.open) dialog.close();
    else dialog.showModal();
  }
  slides.forEach((slide, index) => {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = `#${slide.id}`;
    link.textContent = title(slide);
    link.addEventListener("click", event => {
      event.preventDefault();
      contentsDialog.close();
      go(index);
    });
    item.append(link);
    contentsList.append(item);
  });
  previous.addEventListener("click", () => go(current - 1));
  next.addEventListener("click", () => go(current + 1));
  document.getElementById("contents-button").addEventListener("click", () => toggle(contentsDialog));
  document.getElementById("notes-button").addEventListener("click", () => toggle(notesDialog));
  for (const button of document.querySelectorAll("[data-close]")) button.addEventListener("click", () => button.closest("dialog").close());

  // Capture navigation before Impress's wrapping keyboard plugin sees it.
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && (notesDialog.open || contentsDialog.open)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (notesDialog.open) notesDialog.close();
      if (contentsDialog.open) contentsDialog.close();
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key.toLowerCase();
    const keys = ["arrowright", "arrowleft", "arrowup", "arrowdown", "pagedown", "pageup", " ", "home", "end", "n", "g"];
    if (!keys.includes(key)) return;
    const dialogOpen = notesDialog.open || contentsDialog.open;
    if (/^(input|textarea|select)$/i.test(event.target.tagName) || event.target.isContentEditable) return;
    event.stopImmediatePropagation();
    if (dialogOpen) {
      if (key === "n" && notesDialog.open) { event.preventDefault(); notesDialog.close(); }
      if (key === "g" && contentsDialog.open) { event.preventDefault(); contentsDialog.close(); }
      return;
    }
    if (key === " " && event.target.closest("button,a")) return;
    event.preventDefault();
    if (["arrowright", "arrowdown", "pagedown"].includes(key) || (key === " " && !event.shiftKey)) go(current + 1);
    else if (["arrowleft", "arrowup", "pageup", " "].includes(key)) go(current - 1);
    else if (key === "home") go(0);
    else if (key === "end") go(slides.length - 1);
    else if (key === "n") toggle(notesDialog);
    else if (key === "g") toggle(contentsDialog);
  }, true);

  // Impress also navigates on keyup, including at the first and last slide.
  document.addEventListener("keyup", event => {
    if (["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "PageDown", "PageUp", " ", "Home", "End", "Escape"].includes(event.key)) {
      event.stopImmediatePropagation();
    }
  }, true);

  let touch;
  document.addEventListener("touchstart", event => {
    event.stopImmediatePropagation();
    if (event.touches.length !== 1 || event.target.closest("a,button,dialog") || notesDialog.open || contentsDialog.open) { touch = null; return; }
    const point = event.touches[0];
    touch = { x: point.clientX, y: point.clientY };
  }, { passive: true, capture: true });
  // Own the gesture so Impress's built-in swipe plugin cannot advance twice or wrap.
  for (const type of ["touchmove", "touchcancel"]) document.addEventListener(type, event => {
    event.stopImmediatePropagation();
    if (type === "touchcancel") touch = null;
  }, { passive: true, capture: true });
  document.addEventListener("touchend", event => {
    event.stopImmediatePropagation();
    if (!touch || !event.changedTouches.length) return;
    const point = event.changedTouches[0];
    const dx = point.clientX - touch.x;
    const dy = point.clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(current + (dx < 0 ? 1 : -1));
  }, { passive: true, capture: true });

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) root.dataset.transitionDuration = "0";
  root.addEventListener("impress:stepenter", event => sync(event.target));
  api = impress();
  api.init();
  sync(root.querySelector(".step.active") || slides[0]);
})();
