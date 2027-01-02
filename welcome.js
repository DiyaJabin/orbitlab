"use strict";

(() => {
  const home = document.getElementById("welcome");
  const lab = document.getElementById("simulator");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const stacked = matchMedia("(max-width:720px), (max-aspect-ratio:4/5)");
  const dust = document.getElementById("dust");
  const art = home.querySelector(".art");
  const upper = art.querySelector(".upper");
  const lower = art.querySelector(".lower");
  const rings = art.querySelector(".orbits");
  const copy = home.querySelectorAll(".homebar,.eyebrow,#title span,#title em,.story p,.launches");
  const footer = home.querySelectorAll(".scroll-hint,.topics");

  function sky() {
    const width = home.clientWidth, height = home.clientHeight;
    let seed = 581, dots = "";
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < width * height / 2900; i++) {
      const x = random() * width, y = random() * height;
      const alpha = (.1 + random() * .56) * (x < width * .5 ? .42 : 1);
      dots += `<circle cx="${x}" cy="${y}" r="${.3 + random() ** 4 * 1.2}" opacity="${alpha}" fill="#fee3ba"/>`;
    }
    dust.innerHTML = dots;
  }

  // One reversible timeline. Its bounds follow the actual lab anchor after resize.
  function phase(progress, start, end) {
    const t = Math.min(1, Math.max(0, (progress - start) / (end - start)));
    return t * t * (3 - 2 * t);
  }
  let pending = false;
  function paint() {
    pending = false;
    const height = Math.min(innerHeight, home.offsetHeight);
    const top = lab.getBoundingClientRect().top;
    const p = motion.matches ? 0 : Math.max(0, 1 - top / height);
    const lift = height * (stacked.matches ? .08 : .28);
    home.style.visibility = top <= .5 ? "hidden" : "";
    copy.forEach((el, index) => {
      const exit = phase(p, .03 * index, .33 + .04 * index);
      el.style.transform = `translateY(${-exit * lift}px)`;
      el.style.opacity = 1 - exit;
    });
    footer.forEach(el => el.style.opacity = 1 - phase(p, 0, .12));
    const bend = phase(p, 0, .62);
    upper.style.transform = `rotate(${-24 * bend}deg)`;
    lower.style.transform = `rotate(${49 * bend}deg)`;
    rings.style.transform = `rotate(${65 * bend}deg) scale(${1 + bend * .35})`;
    art.style.transform = `translate(calc(var(--travel) * ${phase(p, .22, .65)}), ${-height * .26 * bend}px) scale(${1 - .28 * bend})`;
    art.style.opacity = 1 - phase(p, .35, .78);
    lab.style.setProperty("--arrival", motion.matches ? 1 : phase(p, .03, .55));
    home.inert = p > .47 || top <= .5;
  }
  function schedule() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(paint);
    }
  }
  home.querySelectorAll("[data-mode]").forEach(link => {
    link.onclick = () => document.getElementById(link.dataset.mode).click();
  });
  window.addEventListener("scroll", schedule, {passive:true});
  window.addEventListener("resize", schedule);
  motion.addEventListener("change", schedule);
  new ResizeObserver(() => {
    home.style.position = home.offsetHeight > innerHeight + 1 ? "relative" : "";
    sky();
    schedule();
  }).observe(home);
  paint();
})();

(() => {
  const music = document.getElementById("music");
  const toggle = document.getElementById("musicSwitch");
  const volume = document.getElementById("volume");
  const mixer = document.getElementById("mixer");
  const status = document.getElementById("audioStatus");

  function setVolume() {
    music.volume = volume.valueAsNumber / 100;
    mixer.style.setProperty("--progress", volume.value + "%");
    document.getElementById("volumeText").value = volume.value + "%";
  }
  function reflect() {
    toggle.setAttribute("aria-pressed", !music.paused);
    const active = !music.paused || mixer.querySelector(".sound").getAttribute("aria-pressed") === "true";
    document.querySelectorAll(".mix").forEach(el => el.classList.toggle("active", active));
  }
  volume.oninput = setVolume;
  music.onplay = music.onpause = reflect;
  new MutationObserver(reflect).observe(mixer.querySelector(".sound"), {attributes:true, attributeFilter:["aria-pressed"]});
  toggle.onclick = async () => {
    status.textContent = "";
    if (!music.paused) return music.pause();
    try {
      await music.play();
    } catch (error) {
      if (error.name !== "AbortError") status.textContent = "Music unavailable. Check that still-orbit.wav is in the project folder.";
    }
  };
  setVolume();
})();
