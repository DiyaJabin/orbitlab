"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {forward, inverse, reach} = require("../kinematics.js");
const {levels, goal, check, sample} = require("../orbit.js");
const start = {a: 60, b: -85, l1: 3, l2: 2};

for (const shape of ["orbit", "heart", "eight"]) {
  test(shape + " is closed and fully reachable with the default links", () => {
    const first = sample(shape, 0);
    const last = sample(shape, 1);
    assert.ok(Math.hypot(first.x-last.x, first.y-last.y) < 1e-10);
    for (let i = 0; i <= 240; i++) {
      const point = sample(shape, i/240);
      for (const side of [-1, 1]) {
        const solution = inverse(point, start, side);
        assert.equal(solution.limit, null);
        const tip = forward({...start, ...solution});
        assert.ok(Math.hypot(tip.x-point.x, tip.y-point.y) < 1e-8);
      }
    }
  });
}

test("Every constellation can be completed with allowed lengths and poses", () => {
  for (const [level, sky] of levels.entries()) {
    const pose = {...start, l2: level === 1 ? 3 : 2};
    const bounds = reach(pose);
    for (let i = 0; i < sky.points.length; i++) {
      const star = goal(level, i);
      const branch = star.branch || -1;
      const solution = inverse(star, pose, branch);
      assert.equal(solution.limit, null);
      const tip = forward({...pose, ...solution});
      assert.equal(check(star, tip, branch, bounds), "hit");
      if (star.branch) {
        assert.equal(check(star, tip, -branch, bounds), branch > 0 ? "down" : "up");
      }
    }
    assert.equal(goal(level, sky.points.length), null);
  }
});

test("An unreachable star cannot be collected by projecting to the boundary", () => {
  const bounds = reach(start);
  assert.equal(check({x: .95, y: 0}, {x: 1, y: 0}, -1, bounds), "fold");
  assert.equal(check({x: 5.05, y: 0}, {x: 5, y: 0}, 1, bounds), "extend");
  assert.equal(check(goal(1, 0), forward(start), -1, bounds), "fold");
});

test("Collection uses Euclidean distance in metres", () => {
  const star = {x: 3, y: 2};
  assert.equal(check(star, {x: 3.1, y: 2.1}, 1, reach(start)), "hit");
  assert.equal(check(star, {x: 3.12, y: 2.12}, 1, reach(start)), "aim");
});
