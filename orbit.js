"use strict";

// Positions are in world metres. Stars stay fixed when the link lengths change.
const Orbit = (() => {
  const levels = [
    {
      name: "Little Dipper",
      points: [[-3.6,1.8],[-2,2.3],[-.5,2.1],[1,1.3],[3.3,1.7],[3,-.4],[1.2,-.6]],
      closeTo: 3
    },
    {
      name: "Paper plane",
      points: [[.5,0],[3.8,2.6],[-3.7,.3],[-1.6,-.8],[-1.1,-2.5],[.5,-1.6],[2,-2.3],[3.8,2.6]],
      closeTo: 0
    },
    {
      name: "Starlight",
      points: [[0,4],[1,1.4],[3.9,1.2],[1.65,-.6],[2.4,-3.3],[0,-1.8],[-2.4,-3.3],[-1.65,-.6],[-3.9,1.2],[-1,1.4]],
      closeTo: 0
    }
  ];

  function goal(level, index) {
    const point = levels[level].points[index];
    if (!point) return null;
    const [x,y] = point;
    const branch = level === 2 ? (index % 2 ? -1 : 1) : 0;
    return {x, y, branch};
  }

  function check(star, tip, branch, reach) {
    const radius = Math.hypot(star.x, star.y);
    if (radius < reach.inner - 1e-9) return "fold";
    if (radius > reach.outer + 1e-9) return "extend";
    if (star.branch && branch !== star.branch) return star.branch > 0 ? "down" : "up";
    return Math.hypot(tip.x-star.x,tip.y-star.y) <= .16 ? "hit" : "aim";
  }

  // Choose paths large enough to read without crossing the default 1 m inner hole.
  function sample(shape, fraction) {
    const t = fraction * Math.PI * 2;
    const c = Math.cos(t), s = Math.sin(t);
    switch (shape) {
      case "orbit": return {x: 3.8*c, y: 2.7*s};
      case "heart": return {x: 3.55*s**3,
        y: .217*(13*c-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))+.2};
      case "eight": return {x: 3.7*s, y: 1.45 + 1.55*Math.sin(2*t)};
      default: throw new RangeError("Unknown drawing path");
    }
  }

  return { levels, goal, check, sample };
})();
if (typeof module !== "undefined") module.exports = Orbit;
