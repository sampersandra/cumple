const { CONFIG, MEMORIES } = window;

const chapters = [
  { id: 1, title: "Todo empezó aquí", anchor: "chapter-1" },
  { id: 2, title: "Nuestras aventuras", anchor: "chapter-2" },
  { id: 3, title: "Nuestros momentos más divertidos", anchor: "chapter-3" },
  { id: 4, title: "Momentos que no se olvidan", anchor: "chapter-4" },
  { id: 5, title: "Nuestro pequeño universo", anchor: "chapter-5" },
  { id: 6, title: "Todo lo que nos queda por vivir", anchor: "chapter-6" },
  { id: 7, title: "El regalo final", anchor: "chapter-7" }
];

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const dateFormatter = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let activeChapter = 0;
let finaleUnlocked = false;
let lightboxItems = [];
let lightboxIndex = 0;
let toastTimer;
let musicAudio = null;
let musicAvailable = false;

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
    mp3: "audio", m4a: "audio", wav: "audio", aac: "audio", ogg: "audio"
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
  if (chapter === "beginning") card.classList.add("memory-card--polaroid");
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
  } else if (type === "audio") {
    card.classList.add("memory-card--audio");
    card.append(createCustomAudio(memory));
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

  if (type === "video" || type === "audio") {
    const wrapper = document.createElement("div");
    wrapper.className = "memory-card__media-wrap";
    const media = card.firstElementChild;
    if (media) wrapper.append(media);
    card.prepend(wrapper);
  }
  card.insertAdjacentHTML("beforeend", details);
  return card;
}

function createPlaceholderNode(label) {
  const container = document.createElement("div");
  container.className = "media-placeholder";
  container.innerHTML = `<span class="media-placeholder__mark" aria-hidden="true">✦</span><span>${escapeHTML(label)}</span>`;
  return container;
}

function createCustomAudio(memory) {
  const player = document.createElement("div");
  player.className = "audio-player";
  player.innerHTML = `
    <audio preload="none"></audio>
    <button type="button" class="audio-player__toggle" aria-label="Reproducir audio">▶</button>
    <div class="audio-player__content"><strong>${escapeHTML(memory.title || "Mensaje de voz")}</strong><span class="audio-player__status">Mensaje de voz</span><input type="range" min="0" max="100" value="0" aria-label="Progreso del audio"></div>
    <span class="audio-player__duration">0:00</span>`;
  const audio = $("audio", player);
  const toggle = $(".audio-player__toggle", player);
  const range = $('input[type="range"]', player);
  const status = $(".audio-player__status", player);
  audio.src = memory.src;
  audio.addEventListener("loadedmetadata", () => {
    $(".audio-player__duration", player).textContent = formatTime(audio.duration);
  });
  audio.addEventListener("timeupdate", () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) range.value = String((audio.currentTime / audio.duration) * 100);
  });
  audio.addEventListener("ended", () => { toggle.textContent = "▶"; status.textContent = "Mensaje de voz"; });
  audio.addEventListener("error", () => {
    status.textContent = "Audio no disponible";
    toggle.disabled = true;
    range.disabled = true;
  }, { once: true });
  toggle.addEventListener("click", async () => {
    if (audio.paused) {
      try {
        await audio.play();
        toggle.textContent = "Ⅱ";
        status.textContent = "Reproduciendo";
      } catch {
        status.textContent = "No se pudo reproducir";
      }
    } else {
      audio.pause();
      toggle.textContent = "▶";
      status.textContent = "En pausa";
    }
  });
  range.addEventListener("input", () => {
    if (Number.isFinite(audio.duration)) audio.currentTime = (Number(range.value) / 100) * audio.duration;
  });
  return player;
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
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

  const voice = $("#voice-note");
  const voiceMemory = MEMORIES.find((memory) => getMemoryType(memory) === "audio" && memory.chapter === "heart");
  if (voiceMemory) {
    voice.replaceChildren(createCustomAudio(voiceMemory));
  } else {
    voice.innerHTML = `<span class="voice-note__icon" aria-hidden="true">♫</span><span><strong>Un mensaje solo para ti</strong><small>Cuando quieras, puedes añadir aquí mi voz.</small></span><span class="voice-note__arrow" aria-hidden="true">↗</span>`;
    voice.classList.add("voice-note--placeholder");
  }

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
    star.addEventListener("click", () => openLightbox(memory));
    return star;
  }));
}

function renderDreams() {
  $("#dream-cards").replaceChildren(...CONFIG.texts.dreams.map((dream, index) => {
    const card = document.createElement("article");
    card.className = "dream-card reveal";
    card.style.setProperty("--card-delay", `${index * 110}ms`);
    card.innerHTML = `<span class="dream-card__number">${escapeHTML(dream.icon)}</span><h3>${escapeHTML(dream.title)}</h3><p>${escapeHTML(dream.note)}</p><span class="dream-card__spark" aria-hidden="true">✦</span>`;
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
  const visibleChapters = finaleUnlocked ? chapters : chapters.slice(0, 6);
  links.replaceChildren(...visibleChapters.map((chapter, index) => {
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
  const maxIndex = finaleUnlocked ? 6 : 5;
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
  $("#current-chapter-label").textContent = `${String(chapter.id).padStart(2, "0")} / 07`;
  $("#progress-label").textContent = chapter.title;
  $("#chapter-controls-label").textContent = `${String(chapter.id).padStart(2, "0")} / 07`;
  const progress = finaleUnlocked ? (index / 6) * 100 : (index / 5) * 100;
  $("#progress-fill").style.width = `${progress}%`;
  $(".progress-track").setAttribute("aria-valuenow", String(Math.round(progress)));
  updateNavigation();
  $("#previous-button").disabled = index === 0;
  $("#next-button").disabled = index >= (finaleUnlocked ? 6 : 5);
  if (index === 6) $("#progress-fill").style.width = "100%";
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
  $$(".chapter").forEach((chapter) => observer.observe(chapter));

  const revealObserver = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        currentObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  $$(".reveal").forEach((element) => revealObserver.observe(element));
}

function unlockFinale() {
  finaleUnlocked = true;
  $("#chapter-7").hidden = false;
  buildChapterNav();
  goToChapter(6);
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

function setupMusic() {
  const button = $("#music-button");
  const volume = $("#music-volume");
  if (CONFIG.music.src.trim()) {
    musicAudio = new Audio(CONFIG.music.src);
    musicAudio.loop = true;
    musicAudio.volume = Number(volume.value);
    musicAudio.preload = "none";
    musicAudio.addEventListener("canplay", () => { musicAvailable = true; });
    musicAudio.addEventListener("error", () => {
      musicAvailable = false;
      button.classList.remove("is-playing");
      $("#music-icon").textContent = "♫";
      showToast("No se encontró la pista. Revisa la ruta en js/memories.js.");
    });
    button.addEventListener("click", async () => {
      if (!musicAudio) return;
      if (musicAudio.paused) {
        try {
          await musicAudio.play();
          button.classList.add("is-playing");
          button.setAttribute("aria-label", "Pausar música");
          button.title = `Pausar ${CONFIG.music.label}`;
          $("#music-icon").textContent = "Ⅱ";
        } catch {
          showToast("No se pudo reproducir la música. Comprueba el formato del archivo.");
        }
      } else {
        musicAudio.pause();
        button.classList.remove("is-playing");
        button.setAttribute("aria-label", "Reproducir música");
        button.title = `Reproducir ${CONFIG.music.label}`;
        $("#music-icon").textContent = "♫";
      }
    });
  } else {
    button.addEventListener("click", () => showToast("Añade una pista en CONFIG.music.src, dentro de js/memories.js."));
    button.title = "Añade tu música en js/memories.js";
  }
  volume.addEventListener("input", () => {
    if (musicAudio) musicAudio.volume = Number(volume.value);
  });
}

function setupControls() {
  $("#begin-button").addEventListener("click", startExperience);
  $("#previous-button").addEventListener("click", () => goToChapter(activeChapter - 1));
  $("#next-button").addEventListener("click", () => goToChapter(activeChapter + 1));
  $("#finale-button").addEventListener("click", unlockFinale);
  $("#gift-button").addEventListener("click", () => {
    $("#finale-intro").classList.add("finale__intro--opened");
    $("#finale-reveal").hidden = false;
    $("#birthday-letter").textContent = CONFIG.texts.birthdayLetter;
    $("#birthday-headline").textContent = CONFIG.texts.birthdayHeadline;
    $("#birthday-closing").textContent = CONFIG.texts.birthdayClosing;
    $("#gift-button").disabled = true;
    $("#finale-reveal").scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
  });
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
  setupMusic();
  setupControls();
  $("#chapter-7").hidden = true;
}

init();
