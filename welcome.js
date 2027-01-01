"use strict";

(() => {
  const home = document.getElementById("welcome");
  const lab = document.getElementById("simulator");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const elements = [...home.querySelectorAll(".homebar, #title, .story p, .story li, .launches")];
  const illustration = home.querySelector(".art");
  const hint = home.querySelector(".scroll-hint");
  const dust = document.getElementById("dust");

  function drawSky() {
    const width = home.clientWidth, height = home.clientHeight;
    let seed = 581, dots = "";
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i=0; i<width*height/3050; i++) {
      const x = random()*width, y = random()*height;
      const faint = x < width*.49 && y < height*.83;
      const alpha = (.2 + random()*.65) * (faint ? .48 : 1);
      dots += `<circle cx="${x}" cy="${y}" r="${.35+random()**3*1.4}" opacity="${alpha}" fill="#c6dcff"/>`;
    }
    dust.innerHTML = dots;
  }

  let pending = false;
  // Stagger the copy by its reading order. Reverse scrolling retraces the effect.
  function paint() {
    pending = false;
    const height = home.offsetHeight;
    const distance = Math.min(height,innerHeight);
    const travel = Math.max(0, Math.min(1, 1 - lab.getBoundingClientRect().top / distance));
    const p = motion.matches ? 0 : travel;
    const unit = value => Math.min(1, Math.max(0,value));
    const fixed = getComputedStyle(home).position === "sticky";
    elements.forEach((node,i) => {
      const step = unit((p-i*.045)/.45);
      node.style.opacity = 1-step;
      node.style.transform = "translateY("+(-step*(fixed ? distance*.28 : 38))+"px)";
      node.style.filter = step>0 && step<1 ? "blur("+(step*7)+"px)" : "none";
    });
    illustration.style.opacity = 1-unit((p-.1)/.68);
    illustration.style.transform = "translateY("+(-p*distance*.32)+"px) scale("+(1-p*.22)+")";
    hint.style.opacity = 1-unit(p*7);
    home.style.pointerEvents = travel>.72 ? "none" : "";
    home.style.visibility = travel>=.999 ? "hidden" : "";
  }
  function schedule() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(paint);
    }
  }
  document.getElementById("instructions").onclick = () => document.querySelector("dialog").showModal();
  document.getElementById("start").onclick = () => document.getElementById("explore").click();
  document.getElementById("play").onclick = () => document.getElementById("chase").click();
  window.addEventListener("scroll",schedule,{passive:true});
  motion.addEventListener("change",schedule);
  new ResizeObserver(() => { drawSky(); schedule(); }).observe(home);
  paint();
})();
