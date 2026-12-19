
const $ = id => document.getElementById(id);

// =====================================
// CONFIGURACIÓN GENERAL
// =====================================

const params = new URLSearchParams(location.search);

const config = {
  minFrequency: window.MYSTERY_CONFIG?.minFrequency ?? 88.0,
  maxFrequency: window.MYSTERY_CONFIG?.maxFrequency ?? 108.0,
  startFrequency: window.MYSTERY_CONFIG?.startFrequency ?? 94.0,
  tolerance: 0.035,
  signalRange: 0.85
};

const transmissions =
  window.MYSTERY_CONFIG?.transmissions || [];

let frequency = config.startFrequency;
let powered = false;

let audioContext;
let noiseSource;
let noiseGain;
let filter;

let raf = null;

// =====================================
// CREAR EMISORAS
// =====================================

const stations = transmissions.map(item => ({
  ...item,
  frequency: Number(item.frequency),
  element: null,
  source: null,
  gain: null,
  playing: false
}));

document.title =
  window.MYSTERY_CONFIG?.title || "Mystery Radio Cache";

if (!stations.length) {
  console.error("No hay emisoras configuradas en transmissions.js");
}


// =====================================
// UTILIDADES
// =====================================

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function distanceTo(station) {
  return Math.abs(frequency - station.frequency);
}

function quality(station) {
  return Math.pow(
    Math.max(
      0,
      1 - distanceTo(station) / config.signalRange
    ),
    1.65
  );
}

// Devuelve la emisora con mejor recepción.

function getBestStation() {

  let best = null;
  let bestQuality = 0;

  stations.forEach(station => {

    const q = quality(station);

    if (q > bestQuality) {
      bestQuality = q;
      best = station;
    }
  });

  return best;
}


// =====================================
// FRECUENCIA Y DIAL
// =====================================

function setFrequency(value) {

  frequency = clamp(
    value,
    config.minFrequency,
    config.maxFrequency
  );

  const pct =
    (frequency - config.minFrequency) /
    (config.maxFrequency - config.minFrequency);

  $("needle").style.left = (pct * 100) + "%";

  $("frequencyReadout").innerHTML =
    frequency.toFixed(1) + " <small>MHz</small>";

  $("frequencyLabel").textContent =
    frequency.toFixed(1) + " MHz";

  $("knob").style.transform =
    `rotate(${pct * 270 - 135}deg)`;

  $("knob").setAttribute(
    "aria-valuenow",
    frequency.toFixed(1)
  );

  updateSoundAndUI();
}


// =====================================
// INICIALIZAR AUDIO
// =====================================

function initAudio() {

  if (audioContext) return;

  const AC =
    window.AudioContext ||
    window.webkitAudioContext;

  if (!AC) {
    $("feedback").textContent =
      "Este navegador no permite generar el audio de la radio.";
    return;
  }

  audioContext = new AC();

  // Ruido blanco

  const bufferSize = 2 * audioContext.sampleRate;

  const buffer = audioContext.createBuffer(
    1,
    bufferSize,
    audioContext.sampleRate
  );

  const data = buffer.getChannelData(0);

  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  noiseSource = audioContext.createBufferSource();
  noiseSource.buffer = buffer;
  noiseSource.loop = true;

  filter = audioContext.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 1100;
  filter.Q.value = 0.7;

  noiseGain = audioContext.createGain();
  noiseGain.gain.value = 0;

  noiseSource
    .connect(filter)
    .connect(noiseGain)
    .connect(audioContext.destination);

  noiseSource.start();

  // Un reproductor independiente para cada emisora

  stations.forEach(station => {

    const audio = new Audio();

    audio.src = station.audio;
    audio.loop = true;
    audio.preload = "auto";
    audio.playsInline = true;

    const source =
      audioContext.createMediaElementSource(audio);

    const gain = audioContext.createGain();
    gain.gain.value = 0;

    source
      .connect(gain)
      .connect(audioContext.destination);

    station.element = audio;
    station.source = source;
    station.gain = gain;
  });
}


// =====================================
// ENCENDER RADIO
// =====================================

async function powerOn() {

  initAudio();

  if (!audioContext) return;

  await audioContext.resume();

  powered = true;

  $("powerLed").parentElement.classList.add("on");
  $("powerLed").style.background = "#e24e40";

  $("statusText").textContent = "ON";
  $("powerButtonText").textContent = "APAGAR RADIO";

  noiseGain.gain.setTargetAtTime(
    0.16,
    audioContext.currentTime,
    0.08
  );

  updateSoundAndUI();

  startAnimation();
}


// =====================================
// APAGAR RADIO
// =====================================

function powerOff() {

  powered = false;

  if (audioContext) {

    const t = audioContext.currentTime;

    noiseGain.gain.setTargetAtTime(
      0,
      t,
      0.08
    );

    stations.forEach(station => {

      station.gain.gain.setTargetAtTime(
        0,
        t,
        0.08
      );

      station.element.pause();
      station.playing = false;
    });
  }

  $("powerLed").parentElement.classList.remove("on");
  $("powerLed").style.background = "#51595d";

  $("statusText").textContent = "OFF";
  $("powerButtonText").textContent = "ENCENDER RADIO";

  $("feedback").textContent = "Radio apagada.";
  $("transmission").hidden = true;

  $("signalCaption").textContent = "NO SIGNAL";
  $("meterFill").style.width = "0%";

  if ($("stereoLed")) {
    $("stereoLed").style.background = "#4c4a3d";
  }

  if (raf) {
    cancelAnimationFrame(raf);
    raf = null;
  }
}


// =====================================
// CONTROL DE REPRODUCCIÓN
// =====================================

function updateStationAudio() {

  if (!audioContext || !powered) return;

  const t = audioContext.currentTime;

  stations.forEach(station => {

    const q = quality(station);

    station.gain.gain.setTargetAtTime(
      q * 0.95,
      t,
      0.08
    );

    if (q > 0.02 && !station.playing) {

      station.playing = true;

      station.element.play().catch(error => {
        station.playing = false;
        console.warn(
          "Error reproduciendo:",
          station.audio,
          error
        );
      });

    } else if (q <= 0.02 && station.playing) {

      station.playing = false;
      station.element.pause();
    }
  });
}


// =====================================
// ACTUALIZAR SEÑAL Y AUDIO
// =====================================

function updateSoundAndUI() {

  const station = getBestStation();

  const q = station ? quality(station) : 0;

  const near = station
    ? distanceTo(station)
    : Infinity;

  const level = Math.round(q * 8);

  [...$("signalBars").children].forEach((bar, i) => {

    bar.style.background =
      i < level
        ? (q > 0.92 ? "#79c98b" : "#d9a34d")
        : "#46504f";

    bar.style.filter =
      i < level
        ? "drop-shadow(0 0 3px #d9a34d)"
        : "none";
  });

  $("meterFill").style.width = (q * 100) + "%";

  $("signalCaption").textContent =
    q > 0.92
      ? "LOCKED"
      : q > 0.15
        ? "WEAK SIGNAL"
        : "NO SIGNAL";

  if ($("stereoLed")) {
    $("stereoLed").style.background =
      q > 0.75 ? "#79c98b" : "#4c4a3d";
  }

  if (!powered) {
    $("feedback").textContent =
      "Enciende la radio para comenzar la búsqueda.";
    return;
  }

  if (near < config.tolerance) {

    $("feedback").textContent =
      "¡Frecuencia encontrada! Mantén la sintonización.";

    $("transmission").hidden = false;

  } else if (q > 0.6) {

    $("feedback").textContent =
      "Estás muy cerca… afina lentamente la sintonización.";

    $("transmission").hidden = true;

  } else if (q > 0.12) {

    $("feedback").textContent =
      "Señal débil. La voz aparece entre las interferencias.";

    $("transmission").hidden = true;

  } else {

    $("feedback").textContent =
      "Buscando emisora… gira lentamente el dial.";

    $("transmission").hidden = true;
  }

  if (audioContext) {

    const t = audioContext.currentTime;

    noiseGain.gain.setTargetAtTime(
      0.19 - q * 0.12,
      t,
      0.06
    );

    filter.frequency.setTargetAtTime(
      700 + q * 1700,
      t,
      0.08
    );

    filter.Q.setTargetAtTime(
      0.5 + q * 1.8,
      t,
      0.08
    );

    updateStationAudio();
  }
}


// =====================================
// ANIMACIÓN
// =====================================

function startAnimation() {

  const tick = () => {

    if (!powered) return;

    updateSoundAndUI();

    raf = requestAnimationFrame(tick);
  };

  if (raf) {
    cancelAnimationFrame(raf);
  }

  tick();
}


// =====================================
// RULETA DE SINTONIZACIÓN CIRCULAR
// =====================================

let dragging = false;
let lastAngle = 0;

const knob = $("knob");

function getPointerAngle(e) {

  const rect = knob.getBoundingClientRect();

  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;

  const dx = e.clientX - centerX;
  const dy = e.clientY - centerY;

  return Math.atan2(dy, dx) * 180 / Math.PI;
}

function normalizeAngle(angle) {

  while (angle > 180) angle -= 360;
  while (angle < -180) angle += 360;

  return angle;
}

knob.addEventListener("pointerdown", e => {

  e.preventDefault();

  dragging = true;
  lastAngle = getPointerAngle(e);

  knob.setPointerCapture(e.pointerId);
});

knob.addEventListener("pointermove", e => {

  if (!dragging) return;

  const currentAngle = getPointerAngle(e);

  const delta = normalizeAngle(
    currentAngle - lastAngle
  );

  lastAngle = currentAngle;

  const sensitivity =
    (config.maxFrequency - config.minFrequency) / 270;

  setFrequency(
    frequency + delta * sensitivity
  );
});

function stopDragging() {
  dragging = false;
}

knob.addEventListener("pointerup", stopDragging);
knob.addEventListener("pointercancel", stopDragging);
knob.addEventListener("lostpointercapture", stopDragging);


// =====================================
// AJUSTE FINO CON TECLADO
// =====================================

knob.addEventListener("keydown", e => {

  if (
    e.key === "ArrowRight" ||
    e.key === "ArrowUp"
  ) {
    e.preventDefault();
    setFrequency(frequency + 0.1);
  }

  if (
    e.key === "ArrowLeft" ||
    e.key === "ArrowDown"
  ) {
    e.preventDefault();
    setFrequency(frequency - 0.1);
  }

  if (e.key === "Home") {
    e.preventDefault();
    setFrequency(config.minFrequency);
  }

  if (e.key === "End") {
    e.preventDefault();
    setFrequency(config.maxFrequency);
  }
});


// =====================================
// SELECCIÓN DIRECTA SOBRE EL DIAL
// =====================================

$("scale").addEventListener("pointerdown", e => {

  const rect = $("scale").getBoundingClientRect();

  const pct = clamp(
    (e.clientX - rect.left) / rect.width,
    0,
    1
  );

  setFrequency(
    config.minFrequency +
    pct * (config.maxFrequency - config.minFrequency)
  );
});


// =====================================
// BOTONES
// =====================================

$("powerButton").addEventListener(
  "click",
  () => powered ? powerOff() : powerOn()
);

$("resetButton").addEventListener(
  "click",
  () => setFrequency(config.startFrequency)
);


// =====================================
// INICIALIZACIÓN
// =====================================

setFrequency(frequency);
