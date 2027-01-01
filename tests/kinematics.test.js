"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {forward, inverse, reach} = require("../kinematics.js");

function close(value, expected) {
  assert.ok(Math.abs(value - expected) < 1e-8, value + " differs from " + expected);
}

test("Known poses use a relative second angle", () => {
  for (const [a,b,x,y] of [[0,0,5,0],[0,90,3,2],[90,-90,2,3],[90,90,-2,3],[0,180,1,0]]) {
    const p = forward({a,b,l1:3,l2:2});
    close(p.x,x);
    close(p.y,y);
  }
});

test("Both inverse branches recover the target throughout the annulus", () => {
  for (const [l1,l2] of [[3,2],[1,4],[2,2],[0.5,5],[4.2,3.1]]) {
    const pose = {a:22,b:30,l1,l2};
    const {inner,outer} = reach(pose);
    for (let step=0;step<=20;step++) {
      const r = inner+(outer-inner)*step/20;
      for (let i=0;i<36;i++) {
        const point = {x:r*Math.cos(i*Math.PI/18), y:r*Math.sin(i*Math.PI/18)};
        for (const branch of [-1,1]) {
          const solution = inverse(point,pose,branch);
          assert.equal(solution.limit,null);
          assert.ok(solution.b*branch>=0 && Math.abs(solution.a)<=180.000001);
          const p = forward({...pose,...solution});
          close(p.x,point.x);
          close(p.y,point.y);
        }
      }
    }
  }
});

test("Unreachable targets project onto the nearest boundary", () => {
  for (const [l1,l2] of [[3,2],[2,3]]) {
    const pose = {a:60,b:-80,l1,l2};
    for (const [x,y,limit,r] of [[6,-8,"outer",5],[-.3,.4,"inner",1],[0,0,"inner",1]]) {
      const solution = inverse({x,y},pose,-1);
      assert.equal(solution.limit,limit);
      const p = forward({...pose,...solution});
      close(Math.hypot(p.x,p.y),r);
      if (x || y) {
        close(p.x,x*r/Math.hypot(x,y));
        close(p.y,y*r/Math.hypot(x,y));
      }
    }
  }
});

test("Equal links can fold to the origin without losing shoulder direction", () => {
  const solution = inverse({x:0,y:0},{a:-42,b:0,l1:4,l2:4},1);
  assert.deepEqual(solution,{a:-42,b:180,limit:null});
});

const reference = {a: 0, b: 90, l1: 3, l2: 2};

test("The worked example has two distinct elbows at (3, 2)", () => {
  const target = {x: 3, y: 2};
  const up = inverse(target, reference, -1);
  const down = inverse(target, reference, 1);
  close(up.a, 67.38013505195957);
  close(up.b, -90);
  close(down.a, 0);
  close(down.b, 90);
  const elbow = forward({...reference, ...up});
  close(elbow.jx, 15 / 13);
  close(elbow.jy, 36 / 13);
});

test("Swapping lengths preserves the workspace, and equal links fill a disk", () => {
  assert.deepEqual(reach(reference), {inner: 1, outer: 5});
  assert.deepEqual(reach({l1: 2, l2: 3}), {inner: 1, outer: 5});
  assert.deepEqual(reach({l1: 5, l2: 5}), {inner: 0, outer: 10});
});

test("Reach status changes on both sides of the two boundaries", () => {
  for (const [x, expected] of [
    [0.999999, "inner"], [1, null], [1.000001, null],
    [4.999999, null], [5, null], [5.000001, "outer"]
  ]) {
    for (const branch of [-1, 1]) {
      const solution = inverse({x, y: 0}, reference, branch);
      assert.equal(solution.limit, expected);
      const p = forward({...reference, ...solution});
      close(p.x, Math.min(5, Math.max(1, x)));
      close(p.y, 0);
    }
  }
});

test("Near the folded origin, equal links retain small nonzero targets", () => {
  const pose = {...reference, l1: 5, l2: 5};
  for (const branch of [-1, 1]) {
    const target = {x: -4e-8, y: 3e-8};
    const solution = inverse(target, pose, branch);
    const p = forward({...pose, ...solution});
    close(p.x, target.x);
    close(p.y, target.y);
  }
});

test("Rotating the shoulder by 90 degrees rotates the entire chain", () => {
  const pose = {a: -47, b: 121, l1: 1.7, l2: 4.8};
  const p = forward(pose);
  const q = forward({...pose, a: pose.a + 90});
  close(q.x, -p.y);
  close(q.y, p.x);
  close(q.jx, -p.jy);
  close(q.jy, p.jx);
});

test("Projection with the longer second link preserves target direction", () => {
  const pose = {a: 12, b: 89, l1: 0.5, l2: 5};
  for (const branch of [-1, 1]) {
    const solution = inverse({x: -1, y: 0}, pose, branch);
    assert.equal(solution.limit, "inner");
    const p = forward({...pose, ...solution});
    close(p.x, -4.5);
    close(p.y, 0);
  }
});
