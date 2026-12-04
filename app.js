const page = document.getElementById("page");
const gate = document.getElementById("gate");
const player = document.getElementById("player");
const musicToggle = document.getElementById("music-toggle");
const musicLabel = document.getElementById("music-label");
const heroTitle = document.getElementById("hero-title");
const TRACK_URI = "spotify:track:1DLKuppSYytOuxhtI6KBGu";

page.inert = true;
document.getElementById("open-invite").focus();

let opened = false;
let opening = false;
let spotify = null;
let playWhenReady = false;

window.onSpotifyIframeApiReady = (IFrameAPI) => {
  IFrameAPI.createController(document.getElementById("spotify-player"), {
    uri: TRACK_URI,
    width: 300,
    height: 152
  }, (controller) => {
    spotify = controller;
    player.classList.add("is-ready");
    controller.addListener("playback_update", (event) => {
      setPlaying(Boolean(event.data && event.data.isPaused === false));
    });
    if (playWhenReady) {
      playWhenReady = false;
      controller.play();
    }
  });
};

window.setTimeout(() => {
  if (!spotify) player.classList.add("is-fallback");
}, 8000);

document.getElementById("open-invite").addEventListener("click", () => openInvite(true));
document.getElementById("open-silent").addEventListener("click", () => openInvite(false));

function openInvite(withMusic) {
  if (opening) return;
  opening = true;
  document.getElementById("open-invite").disabled = true;
  document.getElementById("open-silent").disabled = true;
  if (withMusic) startMusic();
  else setPlaying(false);

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce) document.getElementById("envelope").classList.add("is-opening");
  window.setTimeout(revealPage, reduce ? 0 : 2100);
}

function startMusic() {
  if (spotify) spotify.play();
  else playWhenReady = true;
  setPlaying(true);
}

function setPlaying(on) {
  musicToggle.setAttribute("aria-pressed", on ? "true" : "false");
  musicLabel.textContent = on ? "Pausar" : "Ouvir";
  player.classList.toggle("is-paused", !on);
}

musicToggle.addEventListener("click", () => {
  if (musicToggle.disabled) return;
  if (player.classList.contains("is-paused")) {
    startMusic();
    return;
  }
  if (spotify) spotify.pause();
  setPlaying(false);
});

function revealPage() {
  const root = document.documentElement;
  root.classList.remove("is-gated");
  root.classList.add("is-open");
  page.inert = false;
  player.inert = false;
  player.classList.add("is-on");
  gate.classList.add("is-revealing");

  const finish = () => {
    if (opened) return;
    opened = true;
    gate.remove();
    heroTitle.focus({ preventScroll: true });
  };

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) finish();
  else window.setTimeout(finish, 780);
}

const wedding = new Date("2027-09-18T16:00:00-03:00").getTime();
const countdownKicker = document.getElementById("countdown-kicker");
const units = {
  days: ["dia", "dias"],
  hours: ["hora", "horas"],
  minutes: ["minuto", "minutos"],
  seconds: ["segundo", "segundos"]
};

function renderCountdown() {
  const distance = wedding - Date.now();
  const remaining = Math.max(distance, 0);
  const values = {
    days: Math.floor(remaining / 86400000),
    hours: Math.floor(remaining / 3600000) % 24,
    minutes: Math.floor(remaining / 60000) % 60,
    seconds: Math.floor(remaining / 1000) % 60
  };

  Object.entries(values).forEach(([unit, value]) => {
    const number = document.querySelector(`[data-unit="${unit}"]`);
    const label = document.querySelector(`[data-label="${unit}"]`);
    number.textContent = unit === "days" ? String(value) : String(value).padStart(2, "0");
    label.textContent = value === 1 ? units[unit][0] : units[unit][1];
  });

  if (distance <= 0) countdownKicker.textContent = "É hoje";
}

renderCountdown();
window.setInterval(renderCountdown, 1000);

const shots = [...document.querySelectorAll(".shot")].map((button) => ({
  src: button.querySelector("img").getAttribute("src"),
  alt: button.querySelector("img").alt,
  caption: button.dataset.caption
}));

const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightbox-img");
const lightboxCaption = document.getElementById("lightbox-caption");
let lightboxIndex = 0;
let returnFocus = null;

function openLightbox(index) {
  lightboxIndex = index;
  showShot();
  returnFocus = document.activeElement;
  lightbox.hidden = false;
  lightbox.classList.add("is-open");
  document.documentElement.classList.add("is-locked");
  page.inert = true;
  player.inert = true;
  document.getElementById("lightbox-close").focus();
}

function showShot() {
  const shot = shots[lightboxIndex];
  lightboxImg.src = shot.src;
  lightboxImg.alt = shot.alt;
  lightboxCaption.textContent = shot.caption;
}

function closeLightbox() {
  lightbox.classList.remove("is-open");
  lightbox.hidden = true;
  lightboxImg.src = "";
  document.documentElement.classList.remove("is-locked");
  page.inert = false;
  player.inert = false;
  if (returnFocus instanceof HTMLElement) returnFocus.focus();
}

function stepLightbox(direction) {
  lightboxIndex = (lightboxIndex + direction + shots.length) % shots.length;
  showShot();
}

document.querySelectorAll(".js-zoom").forEach((button) => {
  button.addEventListener("click", () => {
    const src = button.querySelector("img").getAttribute("src");
    const index = shots.findIndex((shot) => shot.src === src);
    openLightbox(index < 0 ? 0 : index);
  });
});

document.getElementById("lightbox-close").addEventListener("click", closeLightbox);
document.getElementById("lightbox-prev").addEventListener("click", () => stepLightbox(-1));
document.getElementById("lightbox-next").addEventListener("click", () => stepLightbox(1));
lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) closeLightbox();
});

let touchStartX = 0;
lightbox.addEventListener("touchstart", (event) => {
  touchStartX = event.changedTouches[0].clientX;
}, { passive: true });
lightbox.addEventListener("touchend", (event) => {
  const delta = event.changedTouches[0].clientX - touchStartX;
  if (Math.abs(delta) < 48) return;
  stepLightbox(delta < 0 ? 1 : -1);
}, { passive: true });

const header = document.querySelector(".site-header");
const nav = document.getElementById("nav");
const navToggle = document.getElementById("nav-toggle");

navToggle.addEventListener("click", () => {
  const open = nav.classList.toggle("is-open");
  navToggle.setAttribute("aria-expanded", open ? "true" : "false");
  navToggle.textContent = open ? "Fechar" : "Menu";
});

nav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    nav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.textContent = "Menu";
  });
});

window.addEventListener("scroll", () => {
  header.classList.toggle("is-scrolled", window.scrollY > 8);
}, { passive: true });

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (lightbox.classList.contains("is-open")) closeLightbox();
    else if (nav.classList.contains("is-open")) navToggle.click();
  }
  if (!lightbox.classList.contains("is-open")) return;
  if (event.key === "ArrowRight") { event.preventDefault(); stepLightbox(1); }
  if (event.key === "ArrowLeft") { event.preventDefault(); stepLightbox(-1); }
});

lightbox.addEventListener("keydown", trapTab);

function trapTab(event) {
  if (event.key !== "Tab") return;
  const dialog = event.currentTarget;
  const items = [...dialog.querySelectorAll("button")].filter((item) => !item.disabled);
  const first = items[0];
  const last = items[items.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}
