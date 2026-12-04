const page = document.getElementById("page");
const gate = document.getElementById("gate");
const player = document.getElementById("player");
const musicToggle = document.getElementById("music-toggle");
const musicLabel = document.getElementById("music-label");
const heroTitle = document.getElementById("hero-title");

page.inert = true;
document.getElementById("open-invite").focus();

const music = createMusic();
let opened = false;
let opening = false;

document.getElementById("open-invite").addEventListener("click", () => openInvite(true));
document.getElementById("open-silent").addEventListener("click", () => openInvite(false));

function openInvite(withMusic) {
  if (opening) return;
  opening = true;
  document.getElementById("open-invite").disabled = true;
  document.getElementById("open-silent").disabled = true;

  if (withMusic) {
    const started = music.start();
    setPlaying(started);
    if (!started) markMusicUnavailable();
  } else {
    setPlaying(false);
  }

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce) document.getElementById("envelope").classList.add("is-opening");
  window.setTimeout(revealPage, reduce ? 0 : 2100);
}

function revealPage() {
  const root = document.documentElement;
  root.classList.remove("is-gated");
  root.classList.add("is-open");
  page.inert = false;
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

function setPlaying(on) {
  musicToggle.setAttribute("aria-pressed", on ? "true" : "false");
  musicLabel.textContent = on ? "Pausar" : "Ouvir";
  player.classList.toggle("is-paused", !on);
}

function markMusicUnavailable() {
  musicLabel.textContent = "Sem áudio";
  musicToggle.disabled = true;
}

musicToggle.addEventListener("click", () => {
  if (musicToggle.disabled) return;
  if (music.isPlaying()) {
    music.pause();
    setPlaying(false);
    return;
  }
  const started = music.start();
  setPlaying(started);
  if (!started) markMusicUnavailable();
});

function createMusic() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  const tempo = 72;
  const beat = 60 / tempo;
  let ctx;
  let master;
  let timer = 0;
  let step = 0;
  let nextNoteTime = 0;
  let playing = false;

  const melody = [
    "D5", "F#5", "A5",
    "G5", "F#5", "D5",
    "F#5", "D5", "B4",
    "A4", "C#5", "E5",
    "F#5", "A5", "F#5",
    "G5", "D5", "B4",
    "E5", "B4", "G4",
    "A4", "C#5", "E5",
    "D5", "F#5", "A5",
    "G5", "F#5", "D5",
    "F#5", "E5", "D5",
    "C#5", "D5", "E5",
    "F#5", "D5", "A4",
    "B4", "D5", "B4",
    "G4", "B4", "E5",
    "C#5", "E5", "D5"
  ];

  const dMajor = { bass: "D2", notes: ["D3", "F#3", "A3"] };
  const gMajor = { bass: "G2", notes: ["G3", "B3", "D4"] };
  const bMinor = { bass: "B2", notes: ["D3", "F#3", "B3"] };
  const aMajor = { bass: "A2", notes: ["A3", "C#4", "E4"] };
  const eMinor = { bass: "E2", notes: ["E3", "G3", "B3"] };
  const chords = [
    dMajor, gMajor, bMinor, aMajor,
    dMajor, gMajor, eMinor, aMajor,
    dMajor, gMajor, bMinor, aMajor,
    dMajor, gMajor, eMinor, aMajor
  ];

  function setup() {
    if (!AudioContext) return false;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.0001;

    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = "lowpass";
    toneFilter.frequency.value = 2800;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 16;
    compressor.ratio.value = 2.4;
    compressor.attack.value = 0.008;
    compressor.release.value = 0.22;

    const dry = ctx.createGain();
    dry.gain.value = 0.82;
    const wet = ctx.createGain();
    wet.gain.value = 0.3;
    const convolver = ctx.createConvolver();
    convolver.normalize = false;
    convolver.buffer = makeImpulse(2.3, 3.4);

    master.connect(toneFilter);
    toneFilter.connect(compressor);
    compressor.connect(dry);
    compressor.connect(convolver);
    dry.connect(ctx.destination);
    convolver.connect(wet);
    wet.connect(ctx.destination);
    return true;
  }

  function makeImpulse(duration, decay) {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const buffer = ctx.createBuffer(2, length, rate);
    for (let channel = 0; channel < 2; channel += 1) {
      const data = buffer.getChannelData(channel);
      for (let index = 0; index < length; index += 1) {
        data[index] = (Math.random() * 2 - 1) * (1 - index / length) ** decay;
      }
    }
    return buffer;
  }

  function frequency(note) {
    const match = /^([A-G]#?)(\d)$/.exec(note);
    const semis = { C: 0, "C#": 1, D: 2, E: 4, F: 5, "F#": 6, G: 7, A: 9, B: 11 };
    const midi = (Number(match[2]) + 1) * 12 + semis[match[1]];
    return 440 * 2 ** ((midi - 69) / 12);
  }

  function tone(freq, time, duration, volume) {
    const partials = [1, 2, 3, 4];
    const amplitudes = [1, 0.34, 0.15, 0.06];
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 0.7;
    filter.frequency.setValueAtTime(2600, time);
    filter.frequency.exponentialRampToValueAtTime(640, time + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + 0.018);
    gain.gain.exponentialRampToValueAtTime(Math.max(volume * 0.38, 0.0001), time + 0.16);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    filter.connect(gain);
    gain.connect(master);

    partials.forEach((partial, index) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq * partial, time);
      const partialGain = ctx.createGain();
      partialGain.gain.value = amplitudes[index];
      osc.connect(partialGain);
      partialGain.connect(filter);
      osc.start(time);
      osc.stop(time + duration + 0.03);
    });
  }

  function schedule(index, time) {
    const when = Math.max(time + (Math.random() - 0.5) * 0.014, ctx.currentTime + 0.01);
    if (index % 3 === 0) {
      const chord = chords[Math.floor(index / 3)];
      chord.notes.forEach((note, noteIndex) => {
        tone(frequency(note), when + noteIndex * 0.032, beat * 2.75, 0.03);
      });
      tone(frequency(chord.bass), when, beat * 2.9, 0.042);
    }
    const note = melody[index];
    if (note) tone(frequency(note), when, beat * 1.7, 0.078);
  }

  function tick() {
    if (!playing) return;
    const now = ctx.currentTime;
    if (nextNoteTime < now - 0.05) nextNoteTime = now + 0.06;
    while (nextNoteTime < now + 0.16) {
      schedule(step, nextNoteTime);
      nextNoteTime += beat;
      step = (step + 1) % melody.length;
    }
    timer = window.setTimeout(tick, 40);
  }

  return {
    isPlaying() { return playing; },
    start() {
      try {
        if (!ctx && !setup()) return false;
        ctx.resume();
        if (playing) return true;
        playing = true;
        nextNoteTime = ctx.currentTime + 0.08;
        master.gain.cancelScheduledValues(ctx.currentTime);
        const current = Math.max(master.gain.value, 0.0001);
        master.gain.setValueAtTime(current, ctx.currentTime);
        master.gain.linearRampToValueAtTime(0.72, ctx.currentTime + 1.4);
        tick();
        return true;
      } catch (error) {
        playing = false;
        return false;
      }
    },
    pause() {
      playing = false;
      window.clearTimeout(timer);
      if (!ctx) return;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), ctx.currentTime);
      master.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
      window.setTimeout(() => { if (!playing) ctx.suspend(); }, 400);
    }
  };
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

const giftModal = document.getElementById("gift-modal");
const giftTitle = document.getElementById("gift-modal-title");
const giftText = document.getElementById("gift-modal-text");
let currentGiftId = "";

function loadGifts() {
  try { return JSON.parse(localStorage.getItem("hm-gifts") || "[]"); }
  catch (error) { return []; }
}

function saveGifts(ids) {
  try { localStorage.setItem("hm-gifts", JSON.stringify(ids)); }
  catch (error) { /* a amostra segue mesmo sem armazenamento */ }
}

function renderGifts() {
  const chosen = new Set(loadGifts());
  document.querySelectorAll("[data-gift]").forEach((button) => {
    const on = chosen.has(button.dataset.gift);
    button.textContent = on ? "Escolhido" : "Presentear";
    button.classList.toggle("is-chosen", on);
    button.setAttribute("aria-pressed", on ? "true" : "false");
    button.closest(".gift").classList.toggle("is-chosen", on);
  });
}

function openGiftModal(id, name, alreadyChosen) {
  currentGiftId = id;
  giftTitle.textContent = alreadyChosen ? "Este já era seu" : "Presente anotado";
  giftText.textContent = alreadyChosen
    ? `${name} continua reservado neste navegador.`
    : `Você escolheu ${name}.`;
  returnFocus = document.activeElement;
  giftModal.hidden = false;
  giftModal.classList.add("is-open");
  document.documentElement.classList.add("is-locked");
  page.inert = true;
  document.getElementById("gift-modal-close").focus();
}

function closeGiftModal() {
  giftModal.classList.remove("is-open");
  giftModal.hidden = true;
  document.documentElement.classList.remove("is-locked");
  page.inert = false;
  if (returnFocus instanceof HTMLElement) returnFocus.focus();
}

document.querySelectorAll("[data-gift]").forEach((button) => {
  button.addEventListener("click", () => {
    const id = button.dataset.gift;
    const chosen = loadGifts();
    const already = chosen.includes(id);
    if (!already) {
      chosen.push(id);
      saveGifts(chosen);
      renderGifts();
    }
    openGiftModal(id, button.dataset.name, already);
  });
});

document.getElementById("gift-modal-close").addEventListener("click", closeGiftModal);
document.getElementById("gift-modal-undo").addEventListener("click", () => {
  saveGifts(loadGifts().filter((id) => id !== currentGiftId));
  renderGifts();
  closeGiftModal();
});
giftModal.addEventListener("click", (event) => {
  if (event.target === giftModal) closeGiftModal();
});
renderGifts();

const form = document.getElementById("rsvp");
const success = document.getElementById("rsvp-success");
const guests = document.getElementById("rsvp-guests");

function loadRsvp() {
  try { return JSON.parse(localStorage.getItem("hm-rsvp") || "null"); }
  catch (error) { return null; }
}

function syncGuests() {
  const selected = form.querySelector('input[name="attendance"]:checked');
  guests.disabled = selected?.value === "nao";
}

form.querySelectorAll('input[name="attendance"]').forEach((input) => {
  input.addEventListener("change", syncGuests);
});

function clearErrors() {
  form.querySelectorAll(".error").forEach((error) => { error.textContent = ""; });
  form.querySelectorAll("[aria-invalid]").forEach((field) => field.removeAttribute("aria-invalid"));
}

function setError(id, message) {
  const error = document.getElementById(`err-${id}`);
  const field = id === "attendance"
    ? form.querySelector('input[name="attendance"]')
    : document.getElementById(`rsvp-${id}`);
  error.textContent = message;
  if (field) field.setAttribute("aria-invalid", "true");
}

const responses = {
  sim: { title: "Seu sim está guardado.", body: "A mesa vai ter um lugar com o seu nome." },
  nao: { title: "Obrigado por avisar.", body: "Vamos sentir a sua falta, e a cadeira fica livre para quem chegar de longe." },
  talvez: { title: "Sem pressa.", body: "Quando souber, a resposta pode mudar por aqui mesmo." }
};

function showSaved(entry) {
  const copy = responses[entry.attendance];
  const count = entry.attendance === "nao" ? "" : ` Anotamos ${entry.guests} ${entry.guests === "1" ? "pessoa" : "pessoas"}.`;
  document.getElementById("rsvp-success-title").textContent = copy.title;
  document.getElementById("rsvp-success-text").textContent = `${entry.name}. ${copy.body}${count} Isso fica só neste navegador.`;
  form.hidden = true;
  success.hidden = false;
  success.classList.add("is-on");
}

function showForm() {
  success.classList.remove("is-on");
  success.hidden = true;
  form.hidden = false;
}

const savedRsvp = loadRsvp();
if (savedRsvp) {
  document.getElementById("rsvp-name").value = savedRsvp.name;
  document.getElementById("rsvp-email").value = savedRsvp.email;
  document.getElementById("rsvp-message").value = savedRsvp.message || "";
  guests.value = savedRsvp.guests || "1";
  const radio = form.querySelector(`input[value="${savedRsvp.attendance}"]`);
  if (radio) radio.checked = true;
  syncGuests();
  showSaved(savedRsvp);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  clearErrors();
  const name = document.getElementById("rsvp-name").value.trim();
  const email = document.getElementById("rsvp-email").value.trim();
  const attendance = form.querySelector('input[name="attendance"]:checked')?.value || "";
  const message = document.getElementById("rsvp-message").value.trim();
  let valid = true;

  if (!name) { setError("name", "Como podemos te chamar?"); valid = false; }
  if (!email) { setError("email", "Escreva um e-mail para a gente responder."); valid = false; }
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setError("email", "Este e-mail parece incompleto.");
    valid = false;
  }
  if (!attendance) { setError("attendance", "Diga se você vem."); valid = false; }
  if (!valid) return;

  const entry = {
    name,
    email,
    attendance,
    guests: attendance === "nao" ? "0" : guests.value,
    message
  };
  try { localStorage.setItem("hm-rsvp", JSON.stringify(entry)); }
  catch (error) { /* segue a confirmação visual */ }
  showSaved(entry);
  document.getElementById("rsvp-success-title").focus();
});

document.getElementById("rsvp-edit").addEventListener("click", () => {
  showForm();
  document.getElementById("rsvp-name").focus();
});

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
    if (giftModal.classList.contains("is-open")) closeGiftModal();
    else if (lightbox.classList.contains("is-open")) closeLightbox();
    else if (nav.classList.contains("is-open")) navToggle.click();
  }
  if (!lightbox.classList.contains("is-open")) return;
  if (event.key === "ArrowRight") { event.preventDefault(); stepLightbox(1); }
  if (event.key === "ArrowLeft") { event.preventDefault(); stepLightbox(-1); }
});

lightbox.addEventListener("keydown", trapTab);
giftModal.addEventListener("keydown", trapTab);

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
