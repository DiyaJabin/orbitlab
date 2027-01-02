"use strict";

// A single soft glassy tap. The bright partial decays first, leaving a short tail.
function makeSparkle(rate) {
  const samples = new Float32Array(Math.ceil(rate * 0.28));
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    const attack = 1 - Math.exp(-t * 800);
    const release = Math.min(1, (samples.length - 1 - i) / (0.018 * rate));
    const phase = Math.PI * 2 * (820*t - 2.6 * (1 - Math.exp(-90*t)));
    const body = Math.sin(phase) * Math.exp(-17*t);
    const glint = Math.sin(phase * 2.67) * Math.exp(-42*t);
    samples[i] = attack * release * (0.14 * body + 0.045 * glint);
  }
  return samples;
}

function createStarSound(AudioEngine) {
  let context, buffer, output;
  let enabled = false;

  async function toggle() {
    if (!context) {
      context = new AudioEngine();
      const data = makeSparkle(context.sampleRate);
      buffer = context.createBuffer(1, data.length, context.sampleRate);
      buffer.copyToChannel(data, 0);
      output = context.createGain();
      output.connect(context.destination);
    }
    enabled = !enabled;
    output.gain.setTargetAtTime(enabled ? 1 : 0, context.currentTime, 0.004);
    if (enabled && context.state !== "running") await context.resume();
    return enabled;
  }

  function collect() {
    if (!enabled || context.state !== "running") return;
    const sound = context.createBufferSource();
    sound.buffer = buffer;
    sound.connect(output);
    sound.start();
  }
  return { toggle, collect };
}

if (typeof module !== "undefined") module.exports = { makeSparkle, createStarSound };
