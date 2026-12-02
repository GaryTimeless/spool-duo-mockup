"use strict";

const tracks = [
  { title:"Nachtfahrt", artist:"Studio Nord", album:"Polarlichter", length:222,
    cover:"nachtfahrt", lyrics:["Die Straße zieht am Wasser lang", "Der Himmel hängt noch voller Licht", "Wir lassen eine Stadt zurück", "Und zählen ihre Lichter nicht"] },
  { title:"Blaue Stunde", artist:"Mira Feld", album:"Zwischen den Tagen", length:198,
    cover:"blaue-stunde", lyrics:["Das Blau liegt flach auf schwarzem Glas", "Der Wind hält einen Atem an", "Die Nacht kommt leise übers Land", "Bis man den Mond im Wasser sah"] },
  { title:"Fensterlicht", artist:"Linien", album:"Unter Strom", length:248,
    cover:"fensterlicht", lyrics:["Ein Fenster brennt am anderen Ufer", "Ein warmer Punkt im kalten Blau", "Wir warten bis der Morgen kommt", "Und hören nur dem Wasser zu"] }
];

const byId = id => document.getElementById(id);
const layout = document.querySelector(".layout");
const settings = document.querySelector(".settings");
const view = byId("view");
const cover = byId("cover");
const seek = byId("seek");
const queue = byId("track-list");
const lyrics = byId("lyrics");
const queueToggle = byId("show-queue");
const toggle = byId("toggle");
const favorite = byId("favorite");
const viewportsApart = matchMedia("(vertical-viewport-segments: 2)");
const folded = matchMedia("(device-posture: folded)");

let current = 0;
let position = 78;
let playing = false;
let tick;
const favorites = new Set();

function formatTime(seconds) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

function updateLayout() {
  const { innerWidth: width, innerHeight: height } = window;
  // Safari's outer landscape is 594 px wide. The inner single-window portrait
  // is 669 px wide. A narrow split-screen window also gets the compact layout.
  const wide = width >= 640 && height >= 455;
  const landscape = width > height;
  const laptopPose = (navigator.devicePosture?.type === "folded" || folded.matches) && viewportsApart.matches;
  const automatic = laptopPose
    ? "half-open"
    : (wide ? "open-" : "compact-") + (landscape ? "landscape" : "portrait");
  layout.dataset.layout = view.value === "auto" ? automatic : view.value;
  byId("viewport").value = width + " × " + height + " CSS-Pixel";
}

function renderPosition() {
  const track = tracks[current];
  seek.value = position;
  seek.setAttribute("aria-valuetext", formatTime(position) + " von " + formatTime(track.length));
  byId("elapsed").textContent = formatTime(position);
}

function renderToggle() {
  toggle.setAttribute("aria-label", playing ? "Pause" : "Abspielen");
  toggle.querySelector("use").setAttribute("href", playing ? "#pause" : "#play");
}

function selectTrack(index) {
  current = (index + tracks.length) % tracks.length;
  position = 0;
  renderTrack();
}

function renderQueue() {
  queue.replaceChildren();
  for (let offset = 1; offset < tracks.length; offset++) {
    const index = (current + offset) % tracks.length;
    const track = tracks[index];
    const item = document.createElement("li");
    const button = document.createElement("button");
    const thumbnail = document.createElement("img");
    const text = document.createElement("span");
    const title = document.createElement("strong");
    const artist = document.createElement("small");
    const time = document.createElement("time");
    button.type = "button";
    thumbnail.src = "assets/" + track.cover + ".jpg";
    thumbnail.alt = "";
    title.textContent = track.title;
    artist.textContent = track.artist;
    time.textContent = formatTime(track.length);
    time.dateTime = "PT" + track.length + "S";
    text.append(title, artist);
    button.append(thumbnail, text, time);
    button.addEventListener("click", () => {
      selectTrack(index);
      setPlaying(true);
      queue.querySelector("button")?.focus({ preventScroll:true });
    });
    item.append(button);
    queue.append(item);
  }
  byId("upcoming").textContent = tracks[(current + 1) % tracks.length].title;
}

function renderTrack() {
  const track = tracks[current];
  cover.src = "assets/" + track.cover + ".jpg";
  byId("album").textContent = track.album;
  byId("title").textContent = track.title;
  byId("artist").textContent = track.artist;
  byId("duration").textContent = formatTime(track.length);
  seek.max = track.length;
  favorite.setAttribute("aria-pressed", String(favorites.has(current)));
  lyrics.replaceChildren(...track.lyrics.map(line => {
    const paragraph = document.createElement("p");
    paragraph.textContent = line;
    return paragraph;
  }));
  renderPosition();
  renderQueue();
}

function setPlaying(value) {
  playing = value;
  clearInterval(tick);
  if (playing) {
    tick = setInterval(() => {
      position += 1;
      if (position >= tracks[current].length) {
        selectTrack(current + 1);
      } else {
        renderPosition();
      }
    }, 1000);
  }
  renderToggle();
}

view.addEventListener("change", () => {
  updateLayout();
  settings.open = false;
  settings.querySelector("summary").focus();
});
window.addEventListener("resize", updateLayout);
folded.addEventListener("change", updateLayout);
viewportsApart.addEventListener("change", updateLayout);
navigator.devicePosture?.addEventListener("change", updateLayout);

toggle.addEventListener("click", () => setPlaying(!playing));
byId("back").addEventListener("click", () => selectTrack(current - 1));
byId("next-track").addEventListener("click", () => selectTrack(current + 1));
seek.addEventListener("input", () => {
  position = Number(seek.value);
  renderPosition();
});
favorite.addEventListener("click", () => {
  if (favorites.has(current)) favorites.delete(current);
  else favorites.add(current);
  favorite.setAttribute("aria-pressed", String(favorites.has(current)));
});
queueToggle.addEventListener("click", () => {
  const expanded = byId("context").classList.toggle("is-expanded");
  queueToggle.setAttribute("aria-expanded", String(expanded));
});
const panels = document.querySelectorAll("[data-panel]");
for (const tab of panels) {
  tab.addEventListener("click", () => {
    const showLyrics = tab.dataset.panel === "lyrics";
    queue.hidden = showLyrics;
    lyrics.hidden = !showLyrics;
    for (const candidate of panels) candidate.setAttribute("aria-pressed", String(candidate === tab));
  });
}

updateLayout();
renderTrack();
