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
