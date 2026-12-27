"use strict";

const printButton = document.getElementById("print");
if (printButton) {
  printButton.hidden = false;
  printButton.addEventListener("click", () => window.print());
}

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
    if (section && section.getBoundingClientRect().top <= 100) current = index;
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

// Symbols of Christ interactive game
const symbolClues = [
  {
    answer: "star",
    clue: "Your friends start teasing someone at recess, and you’re not sure which way to turn. You want something steady to point you toward the right choice.",
    reply: "A Star (Numbers 24:17; Matthew 2:2). Just as the star guided the Wise Men to Bethlehem, Jesus points us in the right direction when choices feel confusing."
  },
  {
    answer: "shepherd",
    clue: "You walk into a brand-new classroom where you don’t know everyone yet, and you wonder if anyone really notices you.",
    reply: "A Shepherd (Psalm 23:1; John 10:11). A good shepherd knows every sheep by name and looks out for the one who feels alone. Jesus knows you by name."
  },
  {
    answer: "light",
    clue: "It’s bedtime and you’re lying awake feeling nervous about something hard coming up tomorrow.",
    reply: "Light (Psalm 27:1; John 8:12). David sang, “The Lord is my light… whom shall I fear?” When we pray to Jesus, His peace pushes back the dark."
  },
  {
    answer: "rock",
    clue: "People around you are arguing and losing their tempers, and it feels tempting to yell right back.",
    reply: "A Rock (2 Samuel 22:2–3). A rock doesn’t get swept away in a storm. Jesus helps us stay calm, steady, and kind when things around us get loud."
  },
  {
    answer: "water",
    clue: "You made a mistake that hurt someone’s feelings, and your heart feels heavy and dry.",
    reply: "Living Water (Ezekiel 47:9; John 4:14). Ezekiel saw a river from the temple that healed everything it touched. Because of Jesus, we can repent and start fresh."
  },
  {
    answer: "lamb",
    clue: "Someone asks you why Christmas is really the greatest gift Heavenly Father ever gave us.",
    reply: "The Lamb of God (Exodus 12:5; 1 Peter 1:19). The Passover lamb pointed to Jesus, who gave His life so we can be forgiven and live with our families forever."
  }
];

const symbolGame = document.getElementById("symbol-game");
if (symbolGame) {
  const roundEl = document.getElementById("sym-round");
  const clueEl = document.getElementById("sym-clue");
  const feedbackEl = document.getElementById("sym-feedback");
  const nextBtn = document.getElementById("sym-next");
  const buttons = [...symbolGame.querySelectorAll(".symbol-btn")];
  let idx = 0;
  let solved = false;

  function renderClue() {
    solved = false;
    const item = symbolClues[idx];
    roundEl.textContent = "Clue " + (idx + 1) + " of " + symbolClues.length;
    clueEl.textContent = item.clue;
    feedbackEl.textContent = "";
    nextBtn.hidden = true;
    nextBtn.textContent = idx === symbolClues.length - 1 ? "Play again" : "Next clue";
    for (const btn of buttons) {
      btn.classList.remove("correct", "miss");
      btn.disabled = false;
    }
  }

  for (const btn of buttons) {
    btn.addEventListener("click", () => {
      if (solved) return;
      const item = symbolClues[idx];
      if (btn.dataset.symbol === item.answer) {
        solved = true;
        btn.classList.add("correct");
        for (const other of buttons) {
          if (other !== btn) other.disabled = true;
        }
        feedbackEl.textContent = item.reply;
        nextBtn.hidden = false;
      } else {
        btn.classList.add("miss");
        feedbackEl.textContent = "Good thought—that one could help too! Try another symbol that matches the clue even closer.";
      }
    });
  }

  nextBtn.addEventListener("click", () => {
    idx = (idx + 1) % symbolClues.length;
    renderClue();
  });

  renderClue();
  symbolGame.hidden = false;
}

// Year-in-review memory cards
for (const card of document.querySelectorAll(".memory-card")) {
  const body = card.querySelector(".mem-body");
  if (!body) continue;
  body.hidden = true;
  card.setAttribute("aria-expanded", "false");
  card.addEventListener("click", () => {
    const open = card.getAttribute("aria-expanded") === "true";
    card.setAttribute("aria-expanded", String(!open));
    body.hidden = open;
  });
}

// Name of Jesus 2027 picker
const jesusNames = {
  counsellor: {
    title: "Wonderful Counsellor",
    ref: "Isaiah 9:6",
    meaning: "A counsellor gives wise, steady advice when you don’t know what to do. Jesus listens to your prayers and helps you make good choices.",
    prompt: "When you’re facing a tricky decision in 2027, how can you ask Him for counsel?"
  },
  peace: {
    title: "Prince of Peace",
    ref: "Isaiah 9:6",
    meaning: "Jesus brings calm to worried hearts and helps us be peacemakers with our brothers, sisters, and friends.",
    prompt: "Where could you bring a little more of Jesus’s peace next week?"
  },
  shepherd: {
    title: "Good Shepherd",
    ref: "Psalm 23:1 · John 10:11",
    meaning: "He knows every single sheep by name, stays close when the path is steep, and never gives up looking for anyone who feels lost.",
    prompt: "How could you act like a shepherd to someone new in Primary next year?"
  },
  light: {
    title: "My Light",
    ref: "Psalm 27:1 · John 8:12",
    meaning: "Even a tiny light breaks up the darkest room. Following Jesus helps you see clearly and shine kindly for others.",
    prompt: "What is one small way you can share His light at school in January?"
  },
  rock: {
    title: "My Rock",
    ref: "2 Samuel 22:2–3",
    meaning: "A rock is solid and dependable. When life changes—like moving up to a new class—Jesus stays the same steady friend.",
    prompt: "What helps you feel close to Jesus when things feel new or different?"
  },
  redeemer: {
    title: "My Redeemer",
    ref: "Isaiah 44:24 · Isaiah 25:9",
    meaning: "A redeemer rescues us and brings us back home. Because of Jesus, mistakes are never the end of our story.",
    prompt: "Why does knowing Jesus is your Redeemer make you feel glad?"
  }
};

const namePicker = document.getElementById("choose-name");
if (namePicker) {
  const pills = [...namePicker.querySelectorAll(".name-pills button")];
  const titleEl = document.getElementById("nc-title");
  const refEl = document.getElementById("nc-ref");
  const meaningEl = document.getElementById("nc-meaning");
  const promptEl = document.getElementById("nc-prompt");

  function selectName(key) {
    const data = jesusNames[key];
    if (!data) return;
    for (const pill of pills) {
      pill.setAttribute("aria-pressed", String(pill.dataset.name === key));
    }
    titleEl.textContent = data.title;
    refEl.textContent = data.ref;
    meaningEl.textContent = data.meaning;
    promptEl.textContent = data.prompt;
  }

  for (const pill of pills) {
    pill.addEventListener("click", () => selectName(pill.dataset.name));
  }
  selectName("shepherd");
  namePicker.hidden = false;
}

// Teacher notes hash opening
const notes = document.getElementById("notes");
function openNotes() {
  if (location.hash === "#notes" && notes) notes.open = true;
}
window.addEventListener("hashchange", openNotes);
const notesLink = document.querySelector('a[href="#notes"]');
if (notesLink && notes) {
  notesLink.addEventListener("click", () => { notes.open = true; });
}
openNotes();

// Pause video if collapsed or another video plays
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
