/* The website is the source: no build, remote runtime or analytics required. */
(() => {
  "use strict";
  const root = document.getElementById("impress");
  const slides = Array.from(root.querySelectorAll(".step"));
  const substeps = slides.map(slide => {
    const elements = Array.from(slide.querySelectorAll("[data-substep]"));
    // Elements with the same number reveal together.
    const count = new Set(elements.map(element => Number(element.dataset.substep))).size;
    const initialSubstep = slide.hasAttribute("data-initial-substep") ? Number(slide.dataset.initialSubstep) : null;
    return { elements, count, initialSubstep };
  });
  const portraitReader = window.matchMedia("(max-width: 600px) and (orientation: portrait)");
  const status = document.getElementById("slide-status");
  const viewport = document.querySelector('meta[name="viewport"]');
  const viewportContent = viewport.content;
  const notesDialog = document.getElementById("notes-dialog");
  const contentsDialog = document.getElementById("contents-dialog");
  const notesContent = document.getElementById("notes-content");
  const contentsList = document.getElementById("contents-list");
  let current = -1;
  let revealed = null;
  let firstReveal = 0;
  let api;

  function title(slide) {
    return (slide.querySelector("h1, h2")?.textContent || slide.id).replace(/\s+/g, " ").trim();
  }
  function linkedSlide() {
    const slide = document.getElementById(window.location.hash.replace(/^#\/?/, ""));
    return slides.includes(slide) ? slide : null;
  }
  function announceSlide() {
    const part = revealed === null ? "" : `, part ${revealed - firstReveal + 1} of ${substeps[current].count - firstReveal + 1}`;
    status.textContent = `Slide ${current + 1} of ${slides.length}: ${title(slides[current])}${part}`;
  }
  function setSubstepVisibility(index, count) {
    substeps[index].elements.forEach(element => {
      const pending = count !== null && Number(element.dataset.substep) > count;
      element.classList.toggle("substep-pending", pending);
      element.toggleAttribute("inert", pending);
    });
  }
  function resetSubsteps() {
    slides.forEach((_, index) => setSubstepVisibility(index, 0));
  }
  function setRevealCount(count) {
    revealed = count;
    slides[current].classList.toggle("substeps-playing", count !== null);
    setSubstepVisibility(current, count);
  }
  function reveal(count) {
    if (revealed === count) return;
    setRevealCount(count);
    announceSlide();
  }
  function sync(slide, count = null) {
    const index = slides.indexOf(slide);
    if (index < 0 || index === current) return;
    // Leave previously opened slides complete on the canvas until a restart.
    if (revealed !== null) setRevealCount(null);
    current = index;
    const { elements, initialSubstep } = substeps[index];
    const upcoming = elements[0]?.classList.contains("substep-pending");
    const start = count ?? (upcoming ? initialSubstep : null);
    firstReveal = start ?? 0;
    setRevealCount(start);
    root.style.setProperty("--slide-index", current);
    slide.scrollTop = 0;
    announceSlide();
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
  function go(index, startSubsteps = false) {
    const upcoming = substeps[index].elements[0]?.classList.contains("substep-pending");
    const count = startSubsteps && upcoming && !portraitReader.matches ? 0 : null;
    if (index === current) {
      reveal(count);
      return;
    }
    const slide = api.goto(slides[index]);
    if (!slide) return;
    sync(slide, count);
    // Record the destination before a gesture or link can interrupt the transition.
    const hash = `#/${slide.id}`;
    if (window.location.hash !== hash) window.history.pushState(null, "", hash);
  }
  function move(direction) {
    if (revealed !== null) {
      const next = revealed + direction;
      if (next >= firstReveal && next <= substeps[current].count) {
        reveal(next);
        return;
      }
    }
    const index = current + direction;
    if (slides[index]) go(index, direction > 0);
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
  document.getElementById("workshop-menu").addEventListener("click", () => toggle(contentsDialog));
  document.getElementById("menu-notes").addEventListener("click", () => {
    contentsDialog.close();
    notesDialog.showModal();
  });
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
    if (["arrowright", "arrowdown", "pagedown"].includes(key) || (key === " " && !event.shiftKey)) move(1);
    else if (["arrowleft", "arrowup", "pageup", " "].includes(key)) move(-1);
    else if (key === "home") {
      go(0);
      resetSubsteps();
    }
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
    if (event.touches.length !== 1 || window.visualViewport?.scale > 1 || event.target.closest("a,button,dialog") || notesDialog.open || contentsDialog.open) { touch = null; return; }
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
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
  }, { passive: true, capture: true });

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) root.dataset.transitionDuration = "0";
  root.addEventListener("impress:stepenter", event => {
    const linked = linkedSlide();
    if (slides[current] === event.target && linked && linked !== event.target) {
      // A pending hash change supersedes the destination that just finished entering.
      event.stopImmediatePropagation();
      return;
    }
    sync(event.target);
  }, true);
  api = impress();
  resetSubsteps();
  api.init();
  // Impress sets a maximum zoom of 1 on initialization.
  viewport.content = viewportContent;
  window.addEventListener("hashchange", () => {
    let active = root.querySelector(".step.active");
    const linked = linkedSlide();
    // Back can return to the last completed hash while a newer slide is entering.
    if (linked && linked !== active) active = api.goto(linked) || active;
    sync(active);
  });
  sync(root.querySelector(".step.active") || slides[0]);
  portraitReader.addEventListener("change", event => {
    if (event.matches && substeps[current]?.initialSubstep === null) reveal(null);
  });
})();
