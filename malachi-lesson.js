"use strict";

const printButton = document.getElementById("print");
printButton.hidden = false;
printButton.addEventListener("click", () => window.print());

let openBeforePrint = [];
window.addEventListener("beforeprint", () => {
  const panels = [...document.querySelectorAll("details")];
  openBeforePrint = panels.filter(panel => panel.open);
  for (const panel of panels) panel.open = true;
});
window.addEventListener("afterprint", () => {
  for (const panel of document.querySelectorAll("details")) {
    panel.open = openBeforePrint.includes(panel);
  }
});

const links = [...document.querySelectorAll(".path a")];
const sections = links.map(link => document.querySelector(link.hash));
function markSection() {
  let current = 0;
  sections.forEach((section, index) => {
    if (section.getBoundingClientRect().top <= 100) current = index;
  });
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
    current = links.length - 1;
  }
  links.forEach((link, index) => {
    link.classList.toggle("active", index === current);
    if (index === current) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}
window.addEventListener("scroll", markSection, { passive: true });
window.addEventListener("resize", markSection);
markSection();

const amounts = [...document.querySelectorAll("[data-amount]")];
const dollars = document.getElementById("dollars");
const total = document.getElementById("total");
const result = document.getElementById("result");
let earnings = 10;
let selected = 0;

function updateTotal() {
  total.textContent = "$" + selected + " set aside · $" + (earnings - selected) + " left";
  result.textContent = "";
}

function newRound(amount) {
  earnings = amount;
  selected = 0;
  document.getElementById("amount-title").textContent = "You earned $" + amount + ".";
  for (const button of amounts) {
    button.setAttribute("aria-pressed", String(Number(button.dataset.amount) === amount));
  }
  dollars.replaceChildren();
  for (let i = 0; i < amount; i++) {
    const coin = document.createElement("button");
    coin.type = "button";
    coin.textContent = "$1";
    coin.setAttribute("aria-label", "Dollar " + (i + 1) + " of " + amount);
    coin.setAttribute("aria-pressed", "false");
    coin.addEventListener("click", () => {
      const add = coin.getAttribute("aria-pressed") === "false";
      coin.setAttribute("aria-pressed", String(add));
      selected += add ? 1 : -1;
      updateTotal();
    });
    dollars.append(coin);
  }
  updateTotal();
}

for (const button of amounts) {
  button.addEventListener("click", () => newRound(Number(button.dataset.amount)));
}
document.getElementById("reset").addEventListener("click", () => newRound(earnings));
document.getElementById("check").addEventListener("click", () => {
  const tenth = earnings / 10;
  if (selected === tenth) {
    result.textContent = "You got it! $" + selected + " is one tenth of $" + earnings + ". How did you figure it out?";
  } else if (selected < tenth) {
    result.textContent = "Count the groups of ten. Set aside one dollar for each group.";
  } else {
    result.textContent = "You’ve set aside more than a tenth. Tap a selected dollar to put it back.";
  }
});
newRound(10);
document.getElementById("count").hidden = false;

const notes = document.getElementById("notes");
function openNotes() {
  if (location.hash === "#notes") notes.open = true;
}
window.addEventListener("hashchange", openNotes);
document.querySelector('a[href="#notes"]').addEventListener("click", () => { notes.open = true; });
openNotes();

const videos = [...document.querySelectorAll("video")];
for (const video of videos) {
  const panel = video.closest("details");
  panel?.addEventListener("toggle", () => {
    if (!panel.open && !video.paused) video.pause();
  });
  video.addEventListener("play", () => {
    for (const other of videos) if (other !== video) other.pause();
  });
}
