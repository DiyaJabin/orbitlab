"use strict";

(() => {
  const sound = document.querySelector(".sound");
  sound.onclick = async () => {
    try {
      sound.setAttribute("aria-pressed", await starSound.toggle());
    } catch {
      $("audioStatus").textContent = "Star sound unavailable in this browser.";
      sound.disabled = true;
    }
  };

  const manual = $("manual");
  const tabs = [...manual.querySelectorAll('[role="tab"]')];
  const scroller = manual.querySelector(".guide-scroll");
  let page = 0;

  function select(index) {
    page = index;
    tabs.forEach((tab, i) => {
      const current = page === i;
      tab.tabIndex = current ? 0 : -1;
      tab.setAttribute("aria-selected", current);
      $(tab.getAttribute("aria-controls")).hidden = !current;
    });
    $("previousGuide").hidden = page === 0;
    $("forwardGuide").textContent = tabs[page+1] ?
      "Next · " + tabs[page+1].textContent : "Try Paper Plane";
    scroller.scrollTop = 0;
  }

  tabs.forEach((tab, index) => {
    tab.onclick = () => select(index);
    tab.onkeydown = e => {
      const next = {ArrowLeft:(index+tabs.length-1)%tabs.length,
        ArrowRight:(index+1)%tabs.length, Home:0, End:tabs.length-1}[e.key];
      if (next === undefined) return;
      e.preventDefault();
      select(next);
      tabs[next].focus();
    };
  });

  function openGuide() {
    select(level === 1 ? 2 : level >= 0 ? 1 : 0);
    manual.showModal();
  }
  $("guide").onclick = $("instructions").onclick = openGuide;
  $("previousGuide").onclick = () => {
    select(page-1);
    if (page === 0) tabs[0].focus();
  };
  $("forwardGuide").onclick = () => {
    if (page < tabs.length-1) {
      select(page+1);
      tabs[page].focus();
      return;
    }
    manual.close();
    setMode(1);
    solve(Orbit.goal(1,0));
    update();
    $("simulator").focus({preventScroll:true});
    $("simulator").scrollIntoView({block:"start"});
  };
})();
