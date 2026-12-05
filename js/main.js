const { CONFIG, MEMORIES } = window;

const chapters = [
  { id: 1, title: "2023 · Cuando empezó todo", anchor: "chapter-1" },
  { id: 2, title: "2024 · Tu graduación", anchor: "chapter-2" },
  { id: 3, title: "2025 · Nuevas aficiones", anchor: "chapter-3" },
  { id: 4, title: "2026 · Más aventuras", anchor: "chapter-4" },
  { id: 5, title: "Nuestro pequeño universo", anchor: "chapter-5" },
  { id: 6, title: "Todo lo que nos queda por vivir", anchor: "chapter-6" }
];

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const dateFormatter = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let activeChapter = 0;
let collageRevealStarted = false;
let lightboxItems = [];
let lightboxIndex = 0;
let toastTimer;
let completedChests = 0;
let activeChest = null;
let selectedAnswer = null;
let chestFailures = 0;

const CHESTS = [
  { question: "¿Cuál fue nuestro primer viaje?", answers: ["Andorra.", "Valencia.", "Toledo."], correct: 2 },
  { question: "¿Dónde fuimos en nuestra primera cita?", answers: ["Al 100mon.", "Al Te Oriental.", "Al McDonald's."], correct: 0 },
  { question: "¿Cuántos meses llevamos juntos?", answers: ["55 meses.", "40 meses.", "46 meses."], correct: 2 },
  { question: "¿Cuándo empezamos a salir?", answers: ["03 de febrero de 2024.", "03 de febrero de 2022.", "03 de febrero de 2023."], correct: 2 }
];

function safeDate(date) {
  if (!date) return "";
  const parsed = new Date(`${date}T12:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? date : dateFormatter.format(parsed);
}

function getMemoryType(memory) {
  const extension = memory.src?.split(/[?#]/, 1)[0].split(".").pop()?.toLowerCase();
  const extensionTypes = {
    jpg: "image", jpeg: "image", png: "image", webp: "image", gif: "image", avif: "image",
    mp4: "video", mov: "video", webm: "video", m4v: "video",
  };
  return extensionTypes[extension] || memory.type || "";
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("toast--visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("toast--visible"), 3300);
}

function mediaPlaceholder(label = "Este recuerdo todavía no tiene un archivo") {
  return `<div class="media-placeholder"><span class="media-placeholder__mark" aria-hidden="true">✦</span><span>${escapeHTML(label)}</span></div>`;
}

function createMemoryCard(memory, index, chapter) {
  const card = document.createElement("article");
  const type = getMemoryType(memory);
  card.className = `memory-card memory-card--${type} memory-card--${index % 4}`;
  if (chapter === "year2023") card.classList.add("memory-card--polaroid");
  if (chapter === "collage") card.classList.add("memory-card--scattered");
  card.dataset.memoryId = String(MEMORIES.indexOf(memory));
  const details = `<div class="memory-card__caption"><h3>${escapeHTML(memory.title || "Un recuerdo")}</h3>${memory.date ? `<time datetime="${escapeHTML(memory.date)}">${escapeHTML(safeDate(memory.date))}</time>` : ""}${memory.description ? `<p>${escapeHTML(memory.description)}</p>` : ""}${memory.note ? `<p class="memory-card__note">${escapeHTML(memory.note)}</p>` : ""}</div>`;

  if (type === "video") {
    const video = document.createElement("video");
    video.className = "memory-card__video";
    video.src = memory.src;
    video.controls = true;
    video.preload = "none";
    video.playsInline = true;
    video.setAttribute("aria-label", memory.title || "Vídeo de un recuerdo");
    video.addEventListener("error", () => {
      video.replaceWith(createPlaceholderNode("Vídeo no disponible"));
    }, { once: true });
    card.append(video);
  } else if (type === "image") {
    const button = document.createElement("button");
    button.className = "memory-card__image-button";
    button.type = "button";
    button.setAttribute("aria-label", `Ampliar: ${memory.title || "recuerdo"}`);
    const image = document.createElement("img");
    image.src = memory.src;
    image.alt = memory.title || "Fotografía de un recuerdo";
    image.loading = "lazy";
    image.decoding = "async";
    image.addEventListener("error", () => {
      button.replaceWith(createPlaceholderNode("Fotografía no disponible"));
    }, { once: true });
    button.append(image);
    button.addEventListener("click", () => openLightbox(memory));
    card.append(button);
  } else {
    card.append(createPlaceholderNode("Formato de recuerdo no reconocido"));
  }

  if (type === "video") {
    const wrapper = document.createElement("div");
    wrapper.className = "memory-card__media-wrap";
    const media = card.firstElementChild;
    if (media) wrapper.append(media);
    card.prepend(wrapper);
  }
  if (chapter !== "collage") card.insertAdjacentHTML("beforeend", details);
  return card;
}

function createPlaceholderNode(label) {
  const container = document.createElement("div");
  container.className = "media-placeholder";
  container.innerHTML = `<span class="media-placeholder__mark" aria-hidden="true">✦</span><span>${escapeHTML(label)}</span>`;
  return container;
}

function renderMemories() {
  $$("[data-memory-chapter]").forEach((container) => {
    const chapter = container.dataset.memoryChapter;
    const items = MEMORIES.filter((memory) => memory.chapter === chapter);
    container.replaceChildren(...items.map((memory, index) => createMemoryCard(memory, index, chapter)));
    if (!items.length && chapter !== "finale") {
      container.innerHTML = mediaPlaceholder("Aquí puedes añadir otro recuerdo cuando quieras.");
    }
  });

  renderStars();
}

function renderStars() {
  const sky = $("#sky-stars");
  const memories = MEMORIES.filter((memory) => getMemoryType(memory) === "image" && memory.star);
  sky.replaceChildren(...memories.map((memory, index) => {
    const star = document.createElement("button");
    star.type = "button";
    star.className = "sky-star";
    star.style.left = `${memory.star.x}%`;
    star.style.top = `${memory.star.y}%`;
    star.style.setProperty("--star-delay", `${index * 110}ms`);
    star.setAttribute("aria-label", `${memory.title}${memory.date ? `, ${safeDate(memory.date)}` : ""}`);
    star.innerHTML = `<span aria-hidden="true">✦</span><span class="sky-star__label">${escapeHTML(memory.date ? safeDate(memory.date) : memory.title)}</span>`;
    star.addEventListener("click", () => {
      openLightbox(memory);
    });
    return star;
  }));
}

function renderDreams() {
  $("#dream-cards").replaceChildren(...CONFIG.texts.dreams.map((dream, index) => {
    const card = document.createElement("article");
    card.className = "dream-card reveal";
    card.style.setProperty("--card-delay", `${index * 110}ms`);
    if (index === 0) {
      card.classList.add("dream-card--flip");
      card.innerHTML = `<button class="dream-card__flipper" type="button" aria-expanded="false"><span class="dream-card__inner"><span class="dream-card__face dream-card__face--front"><span class="dream-card__number">${escapeHTML(dream.icon)}</span><strong>${escapeHTML(dream.title)}</strong><span>${escapeHTML(dream.note)}</span><span class="dream-card__hint">Toca para descubrir</span></span><span class="dream-card__face dream-card__face--back"><strong>La próxima aventura</strong><span>${(dream.places || []).map((place) => `<span class="dream-card__place">${escapeHTML(place)}</span>`).join("")}</span><span class="dream-card__hint">Toca para volver</span></span></span></button>`;
      $(".dream-card__flipper", card).addEventListener("click", (event) => {
        const flipped = card.classList.toggle("is-flipped");
        event.currentTarget.setAttribute("aria-expanded", String(flipped));
      });
    } else {
      card.innerHTML = `<span class="dream-card__number">${escapeHTML(dream.icon)}</span><h3>${escapeHTML(dream.title)}</h3><p>${escapeHTML(dream.note)}</p><span class="dream-card__spark" aria-hidden="true">✦</span>`;
    }
    return card;
  }));
}

function startExperience() {
  $("#welcome").classList.add("welcome--leaving");
  window.setTimeout(() => {
    $("#welcome").hidden = true;
    $("#topbar").hidden = false;
    $("#chapter-nav").hidden = false;
    $("#story").hidden = false;
    $("#chapter-controls").hidden = false;
    buildChapterNav();
    setupChapterObserver();
    document.body.classList.add("experience-started");
    goToChapter(0, false);
  }, reducedMotion.matches ? 0 : 800);
}

function buildChapterNav() {
  const links = $("#chapter-links");
  links.replaceChildren(...chapters.map((chapter, index) => {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = `#${chapter.anchor}`;
    link.dataset.index = String(index);
    link.setAttribute("aria-label", `Capítulo ${String(chapter.id).padStart(2, "0")}: ${chapter.title}`);
    link.title = chapter.title;
    link.innerHTML = `<span>${String(chapter.id).padStart(2, "0")}</span>`;
    link.addEventListener("click", (event) => {
      event.preventDefault();
      goToChapter(index);
    });
    item.append(link);
    return item;
  }));
  updateNavigation();
}

function goToChapter(index, smooth = true) {
  const maxIndex = chapters.length - 1;
  const targetIndex = Math.max(0, Math.min(index, maxIndex));
  const target = document.getElementById(chapters[targetIndex].anchor);
  if (!target) return;
  target.scrollIntoView({ behavior: smooth && !reducedMotion.matches ? "smooth" : "auto", block: "start" });
  setActiveChapter(targetIndex);
}

function setActiveChapter(index) {
  activeChapter = index;
  const chapter = chapters[index];
  if (!chapter) return;
  const chapterCount = String(chapters.length).padStart(2, "0");
  $("#current-chapter-label").textContent = `${String(chapter.id).padStart(2, "0")} / ${chapterCount}`;
  $("#progress-label").textContent = chapter.title;
  $("#chapter-controls-label").textContent = `${String(chapter.id).padStart(2, "0")} / ${chapterCount}`;
  const progress = (index / (chapters.length - 1)) * 100;
  $("#progress-fill").style.width = `${progress}%`;
  $(".progress-track").setAttribute("aria-valuenow", String(Math.round(progress)));
  updateNavigation();
  $("#previous-button").disabled = index === 0;
  $("#next-button").disabled = index >= chapters.length - 1;
}

function updateNavigation() {
  $$("#chapter-links a").forEach((link) => {
    const isCurrent = Number(link.dataset.index) === activeChapter;
    link.classList.toggle("is-active", isCurrent);
    if (isCurrent) link.setAttribute("aria-current", "step");
    else link.removeAttribute("aria-current");
  });
}

function setupChapterObserver() {
  const observer = new IntersectionObserver((entries) => {
    const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (visible) {
      const index = Number(visible.target.dataset.chapter) - 1;
      setActiveChapter(index);
    }
  }, { threshold: [0.25, 0.5, 0.75] });
  $$("#story .chapter[data-chapter]").forEach((chapter) => observer.observe(chapter));

  const revealObserver = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        currentObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  $$(".reveal").forEach((element) => revealObserver.observe(element));
  setupCollageReveal();
}

function setupCollageReveal() {
  if (collageRevealStarted) return;
  collageRevealStarted = true;
  const collage = $("#pre-chest-memories .editorial-collage");
  const cards = [...collage.children];
  let index = 0;

  const revealNext = () => {
    const card = cards[index];
    if (!card) return;
    const image = $("img", card);
    if (!image) {
      card.remove();
      index += 1;
      revealNext();
      return;
    }

    const revealLoadedImage = (loaded) => {
      if (loaded) card.classList.add("is-visible");
      else card.remove();
      index += 1;
      if (index < cards.length) window.setTimeout(revealNext, 2000);
    };

    if (image.complete) {
      revealLoadedImage(image.naturalWidth > 0);
      return;
    }

    image.addEventListener("load", () => revealLoadedImage(image.naturalWidth > 0), { once: true });
    image.addEventListener("error", () => revealLoadedImage(false), { once: true });
    image.loading = "eager";
  };

  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    revealNext();
  }, { threshold: 0.1 });
  observer.observe(collage);
}

function openLightbox(memory) {
  lightboxItems = MEMORIES.filter((item) => getMemoryType(item) === "image");
  lightboxIndex = lightboxItems.indexOf(memory);
  updateLightbox();
  const lightbox = $("#lightbox");
  lightbox.hidden = false;
  document.body.classList.add("lightbox-open");
  $("#lightbox-close").focus();
}

function updateLightbox() {
  const memory = lightboxItems[lightboxIndex];
  if (!memory) return;
  const media = $("#lightbox-media");
  media.replaceChildren();
  const image = document.createElement("img");
  image.src = memory.src;
  image.alt = memory.title || "Fotografía de un recuerdo";
  image.addEventListener("error", () => {
    media.replaceChildren(createPlaceholderNode("Fotografía no disponible"));
  }, { once: true });
  media.append(image);
  $("#lightbox-caption").innerHTML = `<strong>${escapeHTML(memory.title || "Un recuerdo")}</strong>${memory.date ? `<span>${escapeHTML(safeDate(memory.date))}</span>` : ""}${memory.description ? `<p>${escapeHTML(memory.description)}</p>` : ""}`;
}

function closeLightbox() {
  $("#lightbox").hidden = true;
  $("#lightbox-media").replaceChildren();
  document.body.classList.remove("lightbox-open");
}

function moveLightbox(direction) {
  if (!lightboxItems.length) return;
  lightboxIndex = (lightboxIndex + direction + lightboxItems.length) % lightboxItems.length;
  updateLightbox();
}

function openChestModal(index) {
  if (index > completedChests) return;
  activeChest = index;
  selectedAnswer = null;
  chestFailures = 0;
  const chest = CHESTS[index];
  $("#chest-modal-kicker").textContent = `COFRE ${index + 1}`;
  $("#chest-question").textContent = chest.question;
  $("#answer-message").textContent = "";
  $("#check-answer").disabled = true;
  $("#answer-list").replaceChildren(...chest.answers.map((answer, answerIndex) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "answer-card";
    button.dataset.answer = String(answerIndex);
    button.innerHTML = `<span>${String.fromCharCode(65 + answerIndex)}</span><strong>${escapeHTML(answer)}</strong>`;
    button.addEventListener("click", () => {
      selectedAnswer = answerIndex;
      $$(".answer-card").forEach((card) => card.classList.remove("is-selected"));
      button.classList.add("is-selected");
      $("#check-answer").disabled = false;
    });
    return button;
  }));
  $("#chest-modal").hidden = false;
  document.body.classList.add("modal-open");
  $("#check-answer").focus();
}

function closeChestModal() {
  $("#chest-modal").hidden = true;
  document.body.classList.remove("modal-open");
  activeChest = null;
  selectedAnswer = null;
}

function checkChestAnswer() {
  if (activeChest === null || selectedAnswer === null) return;
  const chest = CHESTS[activeChest];
  if (selectedAnswer === chest.correct) {
    const completedIndex = activeChest;
    closeChestModal();
    if (completedIndex === 0) {
      $("#chest-success").textContent = "";
      $("#chest-success").hidden = true;
      const firstChest = $(".treasure-chest[data-chest='0']");
      firstChest.classList.remove("is-unlocked");
      firstChest.classList.add("is-open");
      firstChest.disabled = true;
      firstChest.setAttribute("aria-label", "Cofre 1 abierto");
      $("#chest-letter-body").textContent = CONFIG.texts.birthdayLetter;
      $("#chest-letter-reveal").hidden = false;
      $("#chest-letter-reveal").scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "nearest" });
      $("#letter-continue").focus({ preventScroll: true });
      return;
    }
    $("#chest-success").innerHTML = `<span>Abre la caja y...</span><strong>¡FELICIDADES, PUEDES ABRIR TU REGALO!</strong>`;
    $("#chest-success").hidden = false;
    completeChest(completedIndex);
    $("#chest-success").scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "nearest" });
  } else {
    chestFailures += 1;
    $("#answer-message").textContent = chestFailures === 1
      ? "Mmmm... Felipe, creo que tienes que repasar un poquito nuestra historia. 😂 ¡Prueba otra vez!"
      : "¡Venga, que tú puedes! No me digas que se te han olvidado nuestros mejores momentos.";
  }
}

function completeChest(index) {
  if (index !== completedChests) return;
  completedChests += 1;
  const chestButtons = $$(".treasure-chest");
  chestButtons[index].classList.remove("is-unlocked");
  chestButtons[index].classList.add("is-open");
  chestButtons[index].disabled = true;
  chestButtons[index].setAttribute("aria-label", `Cofre ${index + 1} abierto`);
  if (completedChests < CHESTS.length) {
    chestButtons[completedChests].disabled = false;
    chestButtons[completedChests].classList.add("is-unlocked");
    chestButtons[completedChests].setAttribute("aria-label", `Cofre ${completedChests + 1} cerrado`);
  }
  $("#chests-progress-label").textContent = `${completedChests}/${CHESTS.length} REGALOS DESBLOQUEADOS`;
  $("#chests-progress-fill").style.width = `${(completedChests / CHESTS.length) * 100}%`;
  if (completedChests === CHESTS.length) showFinalChestMessage();
  else $("#chests").scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
}

function showFinalChestMessage() {
  $$(".treasure-chest").forEach((chest) => chest.classList.add("is-open"));
  $("#chests-progress-label").textContent = `${CHESTS.length}/${CHESTS.length} REGALOS DESBLOQUEADOS`;
  $("#chests-progress-fill").style.width = "100%";
  const panel = document.createElement("div");
  panel.className = "chests-final";
  panel.innerHTML = `<h2>¡HAS CONSEGUIDO LOS CUATRO COFRES!</h2><p>Pero el mejor de todos es que todavía nos quedan muchísimas cosas por vivir juntos.</p><strong>Feliz cumpleaños, Felipe.</strong><p>Con todo mi amor, Sandra. ❤️</p><button class="button button--outline" id="return-to-memories" type="button"><span>Volver a los recuerdos</span><span aria-hidden="true">↑</span></button>`;
  $("#chests").append(panel);
}

function showPreChestMemories() {
  $("#pre-chest-memories").scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
  $("#pre-chest-memories-title").focus({ preventScroll: true });
}

function showChests() {
  $("#chapter-controls").hidden = true;
  $("#topbar").hidden = true;
  $("#chapter-nav").hidden = true;
  $("#story").hidden = true;
  $("#chests").hidden = false;
  $("#chests").scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
}

function restoreStory() {
  $("#chests").hidden = true;
  $("#story").hidden = false;
  $("#topbar").hidden = false;
  $("#chapter-nav").hidden = false;
  $("#chapter-controls").hidden = false;
}

function returnToStory() {
  restoreStory();
  goToChapter(chapters.length - 1, false);
}

function returnToMemories() {
  restoreStory();
  showPreChestMemories();
}

function setupChests() {
  $$(".treasure-chest").forEach((button) => button.addEventListener("click", () => {
    const index = Number(button.dataset.chest);
    openChestModal(index);
  }));
  $("#check-answer").addEventListener("click", checkChestAnswer);
  $("#chest-modal-close").addEventListener("click", closeChestModal);
  $("#chests-back-button").addEventListener("click", returnToStory);
  $("#letter-continue").addEventListener("click", () => {
    $("#chest-letter-reveal").hidden = true;
    completeChest(0);
  });
  $("#chests").addEventListener("click", (event) => {
    if (event.target.closest("#return-to-memories")) returnToMemories();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (!$("#chest-modal").hidden) closeChestModal();
    }
  });
}

function setupControls() {
  $("#begin-button").addEventListener("click", startExperience);
  $("#previous-button").addEventListener("click", () => goToChapter(activeChapter - 1));
  $("#next-button").addEventListener("click", () => goToChapter(activeChapter + 1));
  $("#go-to-chests-button").addEventListener("click", showChests);
  $("#fullscreen-button").addEventListener("click", async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      showToast("La pantalla completa no está disponible en este navegador.");
    }
  });
  $("#lightbox-close").addEventListener("click", closeLightbox);
  $("#lightbox-prev").addEventListener("click", () => moveLightbox(-1));
  $("#lightbox-next").addEventListener("click", () => moveLightbox(1));
  $("#lightbox").addEventListener("click", (event) => {
    if (event.target === $("#lightbox")) closeLightbox();
  });
  document.addEventListener("keydown", (event) => {
    if ($("#lightbox").hidden) return;
    if (event.key === "Escape") closeLightbox();
    if (event.key === "ArrowLeft") moveLightbox(-1);
    if (event.key === "ArrowRight") moveLightbox(1);
  });
}

function init() {
  renderMemories();
  renderDreams();
  setupControls();
  setupChests();
}

init();
