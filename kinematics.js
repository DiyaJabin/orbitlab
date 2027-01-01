"use strict";

// All public angles are in degrees. A positive rotation is counterclockwise.
const ArmMath = (() => {
  const rad = Math.PI / 180;
  const wrap = a => a > 180 ? a - 360 : a < -180 ? a + 360 : a;
  const clamp = (x, min, max) => Math.max(min, Math.min(max, x));

  function forward({ a, b, l1, l2 }) {
    const jx = l1 * Math.cos(a * rad);
    const jy = l1 * Math.sin(a * rad);
    return {
      jx, jy,
      x: jx + l2 * Math.cos((a + b) * rad),
      y: jy + l2 * Math.sin((a + b) * rad)
    };
  }

  function reach({ l1, l2 }) {
    return { inner: Math.abs(l1 - l2), outer: l1 + l2 };
  }

  function inverse({ x, y }, pose, branch) {
    const { l1, l2 } = pose;
    const { inner, outer } = reach(pose);
    const r = Math.hypot(x, y);
    const d = clamp(r, inner, outer);
    const limit = r > outer + 1e-9 ? "outer" : r < inner - 1e-9 ? "inner" : null;
    // At the origin every shoulder direction is equally good. Keep the previous one.
    if (r < 1e-12) return { a: pose.a, b: branch * 180, limit };
    // Equivalent to the cosine law. The half-angle form retains precision when
    // equal links almost fold and cos(b) would round to exactly -1.
    const folded = Math.sqrt((outer - d) * (outer + d));
    const extended = Math.sqrt((d - inner) * (d + inner));
    const b = d <= inner + 1e-12 ? branch * Math.PI :
              d >= outer - 1e-12 ? 0 : branch * 2 * Math.atan2(folded, extended);
    const offset = l1 === l2 ? b / 2 :
      Math.atan2(l2 * Math.sin(b), l1 + l2 * Math.cos(b));
    const a = Math.atan2(y, x) - offset;
    return { a: wrap(a / rad), b: b / rad, limit };
  }

  return { forward, inverse, reach, clamp, rad };
})();

if (typeof module !== "undefined") module.exports = ArmMath;
