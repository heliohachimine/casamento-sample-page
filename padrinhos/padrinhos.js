const page = document.getElementById("page");
const gate = document.getElementById("gate");
const padrinhoTitle = document.getElementById("padrinho-title");
const player = document.getElementById("player");
const musicToggle = document.getElementById("music-toggle");
const musicLabel = document.getElementById("music-label");
const TRACK_URI = "spotify:track:1DLKuppSYytOuxhtI6KBGu";
let inviteOpened = false;
let inviteOpening = false;
let spotify = null;
let playWhenReady = false;

page.inert = true;
document.getElementById("open-invite").focus();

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
  if (inviteOpening) return;
  inviteOpening = true;
  document.getElementById("open-invite").disabled = true;
  document.getElementById("open-silent").disabled = true;
  if (withMusic) startMusic();
  else setPlaying(false);

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce) document.getElementById("envelope").classList.add("is-opening");
  window.setTimeout(revealInvite, reduce ? 0 : 2100);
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

function revealInvite() {
  document.documentElement.classList.remove("is-gated");
  document.documentElement.classList.add("is-open");
  page.inert = false;
  player.inert = false;
  player.classList.add("is-on");
  gate.classList.add("is-revealing");
  const finish = () => {
    if (inviteOpened) return;
    inviteOpened = true;
    gate.remove();
    padrinhoTitle.focus({ preventScroll: true });
  };
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) finish();
  else window.setTimeout(finish, 780);
}

const pageId = document.body.dataset.casal;
const names = document.body.dataset.names || "vocês";
const storageKey = `hm-padrinho-${pageId}`;
const yes = document.getElementById("ask-yes");
const no = document.getElementById("ask-no");
const actions = document.getElementById("ask-actions");
const question = document.getElementById("ask-question");
const result = document.getElementById("ask-result");
const title = document.getElementById("ask-title");
const text = document.getElementById("ask-text");
const ask = document.getElementById("pedido");
const celebration = document.getElementById("celebration");
const reset = document.getElementById("ask-reset");

const replies = {
  sim: {
    title: "Sim.",
    text: `Que alegria, ${names}. Vocês são nossos padrinhos.`
  },
  nao: {
    title: "Tudo bem.",
    text: "Obrigado por dizer com cuidado. O lugar de vocês na nossa vida continua o mesmo."
  }
};

function readAnswer() {
  try { return localStorage.getItem(storageKey); }
  catch (error) { return null; }
}

function storeAnswer(answer) {
  try { localStorage.setItem(storageKey, answer); }
  catch (error) { /* a resposta ainda aparece nesta visita */ }
}

function clearAnswer() {
  try { localStorage.removeItem(storageKey); }
  catch (error) { /* segue só na tela */ }
}

function showAnswer(answer, animate) {
  const reply = replies[answer];
  if (!reply) return;
  title.textContent = reply.title;
  text.textContent = reply.text;
  question.hidden = true;
  actions.hidden = true;
  result.hidden = false;
  result.classList.toggle("is-yes", answer === "sim");
  result.classList.toggle("is-no", answer === "nao");
  if (answer === "sim" && animate) celebrate();
  if (animate) title.focus();
}

function celebrate() {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  ask.classList.add("is-celebrating");
  if (reduce) return;
  spawnPetals(0);
  window.setTimeout(() => spawnPetals(1), 700);
  window.setTimeout(() => {
    ask.classList.remove("is-celebrating");
    celebration.replaceChildren();
  }, 5600);
}

function spawnPetals(wave) {
  const colors = ["#c4a04a", "#8a6824", "#e6c35a", "#f3e4a8", "#b8923a", "#d4b56a"];
  const count = wave === 0 ? 64 : 36;
  for (let index = 0; index < count; index += 1) {
    const petal = document.createElement("span");
    const leaf = index % 3 !== 2;
    petal.className = "petal";
    petal.style.left = `${Math.random() * 100}%`;
    petal.style.background = colors[index % colors.length];
    petal.style.width = leaf ? "10px" : "7px";
    petal.style.height = leaf ? "16px" : "7px";
    petal.style.borderRadius = leaf ? "80% 0 80% 0" : "50%";
    petal.style.boxShadow = "0 1px 2px rgba(36, 31, 28, 0.18)";
    petal.style.animationDelay = `${Math.random() * 0.35}s`;
    petal.style.animationDuration = `${2.8 + Math.random() * 2.1}s`;
    petal.style.setProperty("--drift", `${(Math.random() - 0.5) * 220}px`);
    petal.style.setProperty("--spin", `${160 + Math.random() * 520}deg`);
    celebration.appendChild(petal);
  }
}

yes.addEventListener("click", () => {
  storeAnswer("sim");
  showAnswer("sim", true);
});

no.addEventListener("click", () => {
  storeAnswer("nao");
  showAnswer("nao", true);
});

reset.addEventListener("click", () => {
  clearAnswer();
  ask.classList.remove("is-celebrating");
  celebration.replaceChildren();
  result.hidden = true;
  result.classList.remove("is-yes", "is-no");
  question.hidden = false;
  actions.hidden = false;
  yes.focus();
});

const saved = readAnswer();
if (saved === "sim" || saved === "nao") showAnswer(saved, false);
