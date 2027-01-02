"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { makeSparkle, createStarSound } = require("../sound.js");

test("A tap is short, bounded and fades to silence at common sample rates", () => {
  for (const rate of [44100, 48000]) {
    const data = makeSparkle(rate);
    assert.ok(data.length / rate < 0.29);
    const peak = data.reduce((p,v) => Math.max(p, Math.abs(v)), 0);
    assert.ok(peak > 0.1 && peak < 0.2);
    assert.equal(data[0], 0);
    assert.equal(Math.abs(data.at(-1)), 0);
  }
});

test("The star cue is opt-in, reuses its buffer and starts one source per call", async () => {
  let contexts = 0, buffers = 0, starts = 0;
  class AudioStub {
    constructor() { contexts++; this.sampleRate = 48000; this.state = "suspended"; }
    async resume() { this.state = "running"; }
    createGain() { return {connect() {}, gain: {setTargetAtTime() {}}}; }
    createBuffer() { buffers++; return {copyToChannel() {}}; }
    createBufferSource() { return {connect() {}, start() { starts++; }}; }
  }
  const audio = createStarSound(AudioStub);
  audio.collect();
  assert.equal(contexts,0);
  assert.equal(await audio.toggle(),true);
  assert.equal(starts,0);
  for (let i = 1; i <= 25; i++) {
    audio.collect();
    assert.equal(starts,i);
  }
  assert.equal(await audio.toggle(),false);
  audio.collect();
  assert.equal(starts,25);
  await audio.toggle();
  audio.collect();
  assert.deepEqual([contexts,buffers,starts],[1,1,26]);
});
