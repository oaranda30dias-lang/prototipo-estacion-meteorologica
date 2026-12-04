const SCENARIOS = {
  normal: {
    timestamp: "24/11/2026 10:43 (NTP)",
    temp: 11.9,
    humidity: 58.0,
    pressure: 643.8,
    rainMm: 0.0,
    windKmh: 11.5,
    gustKmh: 22.0,
    lightAdc: 1850
  },
  lluvia: {
    timestamp: "24/11/2026 15:10 (NTP)",
    temp: 9.4,
    humidity: 82.0,
    pressure: 632.5,
    rainMm: 4.5,
    windKmh: 18.0,
    gustKmh: 34.0,
    lightAdc: 1100
  },
  anomala: {
    timestamp: "24/11/2026 10:43 (NTP)",
    temp: 11.9,
    humidity: 35.0,
    pressure: NaN,
    rainMm: 15021.0,
    windKmh: 0.0,
    gustKmh: 198.5,
    lightAdc: 900
  }
};

function isValidNumber(val, min, max) {
  return typeof val === "number" && !Number.isNaN(val) && Number.isFinite(val) && val >= min && val <= max;
}

function buildValidatedReadings(raw) {
  return [
    {
      name: "Temperatura",
      unit: "°C",
      raw: raw.temp,
      valid: isValidNumber(raw.temp, -20, 50)
    },
    {
      name: "Humedad relativa",
      unit: "%",
      raw: raw.humidity,
      valid: isValidNumber(raw.humidity, 0, 100)
    },
    {
      name: "Presión atmosférica",
      unit: "hPa",
      raw: raw.pressure,
      valid: isValidNumber(raw.pressure, 500, 1100)
    },
    {
      name: "Precipitación acumulada",
      unit: "mm",
      raw: raw.rainMm,
      valid: isValidNumber(raw.rainMm, 0, 500)
    },
    {
      name: "Velocidad del viento",
      unit: "km/h",
      raw: raw.windKmh,
      valid: isValidNumber(raw.windKmh, 0, 150)
    },
    {
      name: "Racha máxima",
      unit: "km/h",
      raw: raw.gustKmh,
      valid: isValidNumber(raw.gustKmh, 0, 160)
    }
  ];
}

function evaluateCondition(items) {
  const byName = Object.fromEntries(items.map(i => [i.name, i]));
  const hasInvalid = items.some(i => !i.valid);

  if (hasInvalid) {
    return {
      level: "error",
      badge: "Lectura incompleta",
      title: "Dato anómalo o fuera de rango detectado",
      advice: "Se descartaron lecturas inválidas para evitar avisos engañosos. Verifique los sensores antes de difundir."
    };
  }

  if (byName["Presión atmosférica"].raw < 635) {
    return {
      level: "warn",
      badge: "Precaución",
      title: "Presión baja: posible inestabilidad o lluvia",
      advice: "Mantenga atención a cambios en el cielo, revise drenajes cercanos y lleve protección contra lluvia."
    };
  }

  return {
    level: "ok",
    badge: "Estable",
    title: "Condiciones estables",
    advice: "Jornada apta para actividades habituales. Considere abrigo ligero por la altitud en mañana y noche."
  };
}

function switchScreen(screenId) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  document.getElementById(screenId).classList.add("active");
  document.querySelector(`.tab-btn[data-screen="${screenId}"]`).classList.add("active");
}

function render() {
  const key = document.getElementById("scenarioSelect").value;
  const raw = SCENARIOS[key];
  const items = buildValidatedReadings(raw);
  const status = evaluateCondition(items);

  const banner = document.getElementById("statusBanner");
  banner.className = `card status-card ${status.level}`;
  document.getElementById("statusBadge").textContent = status.badge;
  document.getElementById("conditionTitle").textContent = status.title;
  document.getElementById("conditionAdvice").textContent = status.advice;
  document.getElementById("lastUpdate").textContent = `Última actualización: ${raw.timestamp}`;

  const cardsGrid = document.getElementById("cardsGrid");
  cardsGrid.innerHTML = items.map(item => {
    const displayVal = item.valid ? `${item.raw.toFixed(1)} ${item.unit}` : "No disponible";
    const tagClass = item.valid ? "tag-ok" : "tag-err";
    const tagText = item.valid ? "Válida" : "Fuera de rango / NaN";
    return `
      <div class="metric-box">
        <div class="metric-label">${item.name}</div>
        <div class="metric-value">${displayVal}</div>
        <span class="metric-tag ${tagClass}">${tagText}</span>
      </div>
    `;
  }).join("");

  const tbody = document.getElementById("detailTableBody");
  tbody.innerHTML = items.map(item => `
    <tr>
      <td>${item.name}</td>
      <td>${item.valid ? `${item.raw.toFixed(1)} ${item.unit}` : `${String(item.raw)} (descartado)`}</td>
      <td><span class="metric-tag ${item.valid ? "tag-ok" : "tag-err"}">${item.valid ? "Válido" : "Inválido"}</span></td>
    </tr>
  `).join("");
}

document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => switchScreen(btn.dataset.screen));
});

document.getElementById("goDetailBtn").addEventListener("click", () => switchScreen("screen-2"));
document.getElementById("scenarioSelect").addEventListener("change", render);

document.getElementById("copySummaryBtn").addEventListener("click", () => {
  const title = document.getElementById("conditionTitle").textContent;
  const advice = document.getElementById("conditionAdvice").textContent;
  const text = `Aviso comunitario (${title}): ${advice}`;
  navigator.clipboard?.writeText(text);
  document.getElementById("copyFeedback").textContent = "Resumen copiado.";
});

render();
