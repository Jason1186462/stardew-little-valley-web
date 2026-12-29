let audioContext = null;
let ambientTimer = null;
let ambientMap = "house";
let ambientEnabled = false;

const AMBIENT_NOTES = {
  house: [261.63, 329.63, 392, 329.63, 293.66, 349.23, 440, 349.23],
  farm: [293.66, 369.99, 440, 587.33, 493.88, 440, 369.99, 329.63],
  forest: [220, 277.18, 329.63, 440, 329.63, 246.94, 277.18, 329.63],
  mine: [110, 164.81, 196, 146.83, 110, 130.81, 164.81, 123.47],
};

function getContext() {
  if (typeof window === "undefined") {
    return null;
  }
  const AudioContextClass =
    window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    return null;
  }
  if (!audioContext) {
    try {
      audioContext = new AudioContextClass();
    } catch {
      audioContext = null;
    }
  }
  return audioContext;
}

function tone(
  context,
  frequency,
  startOffset,
  duration,
  gainValue,
  wave = "sine",
  endFrequency = null,
) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const start = context.currentTime + startOffset;
  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (endFrequency) {
    oscillator.frequency.exponentialRampToValueAtTime(
      endFrequency,
      start + duration,
    );
  }
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.04);
}

function scheduleAmbientNote() {
  const context = getContext();
  if (!context || context.state !== "running" || !ambientEnabled) {
    return;
  }
  const notes = AMBIENT_NOTES[ambientMap] ?? AMBIENT_NOTES.house;
  const index = Math.floor(Math.random() * notes.length);
  const frequency = notes[index];
  const isMine = ambientMap === "mine";
  tone(
    context,
    frequency,
    0,
    isMine ? 1.8 : 1.15,
    isMine ? 0.016 : 0.022,
    ambientMap === "farm" ? "triangle" : "sine",
    isMine ? frequency * 0.985 : null,
  );
  if (index % 3 === 0) {
    tone(context, frequency * 1.5, 0.24, 1.25, 0.009, "sine");
  }
}

function startAmbientTimer() {
  if (ambientTimer) {
    return;
  }
  ambientTimer = window.setInterval(() => {
    scheduleAmbientNote();
  }, ambientMap === "mine" ? 1350 : 920);
  scheduleAmbientNote();
}

export function unlockAudio(enabled) {
  const context = getContext();
  if (!context) {
    return;
  }
  if (context.state === "suspended") {
    context.resume().catch(() => {});
  }
  if (enabled) {
    startAmbientTimer();
  }
}

export function setAmbient(enabled, mapId) {
  ambientEnabled = enabled;
  ambientMap = mapId;
  if (!enabled && ambientTimer) {
    window.clearInterval(ambientTimer);
    ambientTimer = null;
  } else if (enabled) {
    const context = getContext();
    if (context?.state === "running") {
      if (ambientTimer) {
        window.clearInterval(ambientTimer);
        ambientTimer = null;
      }
      startAmbientTimer();
    }
  }
}

export function playSfx(enabled, type) {
  if (!enabled) {
    return;
  }
  const context = getContext();
  if (!context) {
    return;
  }
  if (context.state === "suspended") {
    context.resume().catch(() => {});
  }

  const play = (...args) => tone(context, ...args);
  switch (type) {
    case "step":
      play(125, 0, 0.06, 0.018, "triangle", 95);
      break;
    case "select":
      play(520, 0, 0.08, 0.025, "sine", 620);
      break;
    case "open":
      play(392, 0, 0.11, 0.025, "sine");
      play(523.25, 0.07, 0.13, 0.022, "sine");
      break;
    case "close":
      play(392, 0, 0.1, 0.022, "sine", 293.66);
      break;
    case "error":
      play(190, 0, 0.13, 0.035, "triangle", 145);
      break;
    case "tool":
      play(145, 0, 0.13, 0.045, "triangle", 92);
      play(310, 0.025, 0.07, 0.018, "square", 180);
      break;
    case "plant":
      play(440, 0, 0.09, 0.022, "sine", 587.33);
      play(659.25, 0.08, 0.12, 0.018, "sine");
      break;
    case "collect":
      play(523.25, 0, 0.08, 0.025, "triangle");
      play(659.25, 0.07, 0.1, 0.024, "triangle");
      break;
    case "harvest":
      play(587.33, 0, 0.08, 0.028, "triangle");
      play(783.99, 0.06, 0.12, 0.024, "triangle");
      break;
    case "coin":
      play(783.99, 0, 0.09, 0.028, "square");
      play(1046.5, 0.06, 0.13, 0.022, "square");
      break;
    case "heal":
      play(440, 0, 0.14, 0.024, "sine");
      play(554.37, 0.08, 0.16, 0.024, "sine");
      play(659.25, 0.16, 0.2, 0.02, "sine");
      break;
    case "quest":
      [392, 493.88, 587.33, 783.99].forEach((frequency, index) => {
        play(frequency, index * 0.09, 0.2, 0.027, "triangle");
      });
      break;
    case "sleep":
      play(329.63, 0, 0.32, 0.022, "sine", 261.63);
      play(246.94, 0.22, 0.4, 0.022, "sine", 196);
      break;
    case "portal":
      play(220, 0, 0.25, 0.024, "sine", 660);
      play(659.25, 0.14, 0.22, 0.015, "sine", 880);
      break;
    case "battle":
      play(110, 0, 0.22, 0.04, "sawtooth", 82);
      play(196, 0.03, 0.18, 0.022, "square", 146.83);
      break;
    case "hit":
      play(230, 0, 0.07, 0.04, "square", 125);
      play(92, 0.015, 0.11, 0.04, "triangle", 70);
      break;
    case "defend":
      play(170, 0, 0.12, 0.034, "triangle", 130);
      break;
    case "win":
      [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
        play(frequency, index * 0.1, 0.24, 0.03, "triangle");
      });
      break;
    case "lose":
      [329.63, 277.18, 220, 164.81].forEach((frequency, index) => {
        play(frequency, index * 0.12, 0.25, 0.028, "sine");
      });
      break;
    default:
      break;
  }
}
