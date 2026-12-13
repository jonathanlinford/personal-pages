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

// The printable questions are also the game's source of truth.
const list = document.getElementById("clue-list");
const clues = [...list.querySelectorAll("li")].map(item => ({
  answer: item.dataset.answer,
  question: item.querySelector("b").textContent,
  explanation: item.querySelector("b").nextSibling.textContent.trim()
}));
const hints = {
  temple: "Think about the work Haggai asked the people to finish.",
  robe: "Which picture shows how Jesus can help us become clean again?",
  king: "Think about the people waiting by the road in Jerusalem."
};
const buttons = [...document.querySelectorAll("[data-scene]")];
const next = document.getElementById("next");
const feedback = document.getElementById("feedback");
let round = 0;
function showClue() {
  document.getElementById("round").textContent = "Clue " + (round + 1) + " of " + clues.length;
  document.getElementById("clue").textContent = clues[round].question;
  for (const button of buttons) {
    button.classList.remove("correct", "miss");
    button.disabled = false;
  }
  feedback.textContent = "";
  next.hidden = true;
}

for (const button of buttons) {
  button.addEventListener("click", () => {
    const clue = clues[round];
    if (button.dataset.scene !== clue.answer) {
      button.classList.add("miss");
      button.disabled = true;
      feedback.textContent = hints[clue.answer];
      buttons.find(other => !other.disabled).focus({preventScroll: true});
      return;
    }
    button.classList.add("correct");
    for (const other of buttons) other.disabled = true;
    feedback.textContent = clue.explanation;
    next.textContent = round === clues.length - 1 ? "Play again" : "Next clue";
    next.hidden = false;
    next.focus({preventScroll: true});
  });
}
next.addEventListener("click", () => {
  round = (round + 1) % clues.length;
  showClue();
  buttons[0].focus({preventScroll: true});
});
showClue();
document.getElementById("quiz").hidden = false;
list.querySelector("summary").textContent = "Teacher’s answer key";
