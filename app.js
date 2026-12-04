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
    try {
      ctx = new AudioContext({ latencyHint: "playback" });
    } catch (error) {
      ctx = new AudioContext();
    }
    master = ctx.createGain();
    master.gain.value = 0.0001;

    const body = ctx.createBiquadFilter();
    body.type = "highpass";
    body.frequency.value = 48;
    body.Q.value = 0.7;

    const warmth = ctx.createBiquadFilter();
    warmth.type = "lowpass";
    warmth.frequency.value = 4800;
    warmth.Q.value = 0.45;

    const dry = ctx.createGain();
    dry.gain.value = 0.88;

    master.connect(body);
    body.connect(warmth);
    warmth.connect(dry);
    dry.connect(ctx.destination);
    connectHall(warmth);
    return true;
  }

  function connectHall(source) {
    const send = ctx.createGain();
    send.gain.value = 0.7;
    const preFilter = ctx.createBiquadFilter();
    preFilter.type = "highpass";
    preFilter.frequency.value = 180;
    const predelay = ctx.createDelay(0.08);
    predelay.delayTime.value = 0.03;
    const wet = ctx.createGain();
    wet.gain.value = 0.2;
    const merger = ctx.createChannelMerger(2);

    source.connect(send);
    send.connect(preFilter);
    preFilter.connect(predelay);

    function combs(times, channel) {
      const bus = ctx.createGain();
      bus.gain.value = 0.4;
      times.forEach((seconds) => {
        const delay = ctx.createDelay(0.08);
        delay.delayTime.value = seconds;
        const damp = ctx.createBiquadFilter();
        damp.type = "lowpass";
        damp.frequency.value = 2200;
        damp.Q.value = 0.6;
        const feedback = ctx.createGain();
        feedback.gain.value = 0.7;
        predelay.connect(delay);
        delay.connect(damp);
        damp.connect(feedback);
        feedback.connect(delay);
        damp.connect(bus);
      });
      bus.connect(merger, 0, channel);
    }

    combs([0.0313, 0.0371, 0.0419, 0.0467], 0);
    combs([0.0337, 0.0397, 0.0443, 0.0491], 1);
    merger.connect(wet);
    wet.connect(ctx.destination);
  }

  function frequency(note) {
    const match = /^([A-G]#?)(\d)$/.exec(note);
    const semis = { C: 0, "C#": 1, D: 2, E: 4, F: 5, "F#": 6, G: 7, A: 9, B: 11 };
    const midi = (Number(match[2]) + 1) * 12 + semis[match[1]];
    return 440 * 2 ** ((midi - 69) / 12);
  }

  function voice(freq, time, duration, volume) {
    const length = Math.max(duration, 0.7);
    const touch = volume * (0.9 + Math.random() * 0.16);
    const partials = freq < 190
      ? [[1, 1, 1], [2, 0.26, 0.5], [3, 0.07, 0.28]]
      : [[1, 1, 1], [2, 0.36, 0.55], [3, 0.14, 0.32], [4, 0.05, 0.18], [5, 0.02, 0.11]];

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 0.4;
    const bloom = Math.min(4200, 1500 + freq * 1.6);
    const settle = Math.max(780, bloom * 0.38);
    filter.frequency.setValueAtTime(bloom, time);
    filter.frequency.exponentialRampToValueAtTime(settle, time + length * 0.75);

    if (typeof ctx.createStereoPanner === "function") {
      const panner = ctx.createStereoPanner();
      const place = Math.max(-0.2, Math.min(0.2, Math.log2(freq / 311) * 0.07));
      panner.pan.setValueAtTime(place, time);
      filter.connect(panner);
      panner.connect(master);
    } else {
      filter.connect(master);
    }

    partials.forEach(([harmonic, amount, life]) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      const stretch = 1 + 0.00016 * harmonic * harmonic;
      osc.frequency.setValueAtTime(freq * harmonic * stretch, time);
      const gain = ctx.createGain();
      const ring = Math.max(0.22, length * life);
      const level = touch * amount;
      const soften = Math.min(0.14, ring * 0.4);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(level, time + 0.024);
      gain.gain.exponentialRampToValueAtTime(Math.max(level * 0.42, 0.0001), time + 0.024 + soften);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + ring);
      osc.connect(gain);
      gain.connect(filter);
      osc.start(time);
      osc.stop(time + ring + 0.04);
    });
  }

  function schedule(index, time) {
    const when = Math.max(time + (Math.random() - 0.5) * 0.012, ctx.currentTime + 0.02);
    if (index % 3 === 0) {
      const chord = chords[Math.floor(index / 3)];
      chord.notes.forEach((note, noteIndex) => {
        voice(frequency(note), when + noteIndex * (0.03 + Math.random() * 0.015), beat * 3.7, 0.055);
      });
      voice(frequency(chord.bass), when, beat * 3.9, 0.085);
    }
    const note = melody[index];
    if (note) voice(frequency(note), when, beat * 2.9, 0.17);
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
        master.gain.linearRampToValueAtTime(0.82, ctx.currentTime + 1.6);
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
