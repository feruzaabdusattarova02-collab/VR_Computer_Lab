
/* =========================================
   VR COMPUTER LAB — SIMULATION.JS
   Asosiy boshqaruv va trening tizimi
========================================= */

// ASOSIY O'ZGARUVCHILAR
let currentStep = 0;
let errors = 0;
let elapsed = 0;
let startedAt = null;
let timer = null;
let completed = false;
let voiceEnabled = true;
let mode = "training";

let medals = [];
let history = [];
let faultIndex = 0;
let initialized = false;

// =========================================
// 1. TRENING TOPSHIRIQLARI
// =========================================

const tasks = [
  {
    id: "safety-check",
    title: "1-qadam: Xavfsizlikni tekshiring",
    message: "Elektr simlari va kompyuter atrofidagi xavfsizlikni tekshiring."
  },
  {
    id: "power-button",
    title: "2-qadam: Tizim blokini yoqing",
    message: "Tizim blokidagi yashil tugmani bosing."
  },
  {
    id: "monitor",
    title: "3-qadam: Monitorni yoqing",
    message: "Monitor ekranini tanlang."
  },
  {
    id: "keyboard",
    title: "4-qadam: Klaviaturani tekshiring",
    message: "Klaviaturani tanlab, uning ishlashini tekshiring."
  },
  {
    id: "shutdown-button",
    title: "5-qadam: Kompyuterni o‘chiring",
    message: "Kompyuterni xavfsiz o‘chiring."
  }
];

// =========================================
// 2. O'RGANISH REJIMI MA'LUMOTLARI
// =========================================

const exploreInfo = {
  "system-case":
    "Tizim bloki kompyuterning asosiy qurilmalarini o‘z ichiga oladi. Unda protsessor, tezkor xotira, ona plata va quvvat bloki joylashadi.",

  "safety-check":
    "Xavfsizlik tekshiruvi: elektr simlari shikastlanmagan, rozetka quruq va ish joyi tartibli bo‘lishi kerak.",

  "power-button":
    "Power tugmasi tizim blokini ishga tushiradi.",

  "monitor":
    "Monitor axborotni ekranda ko‘rsatadi.",

  "keyboard":
    "Klaviatura matn va buyruqlarni kiritish uchun ishlatiladi.",

  "mouse-info":
    "Sichqoncha kursorni boshqarish va obyektlarni tanlash imkonini beradi.",

  "cable-fault":
    "Kabellar qurilmalarni elektr quvvati va ma'lumot bilan ta'minlaydi.",

  "fan-fault":
    "Ventilyator kompyuter ichidagi issiqlikni tashqariga chiqarib, qurilmalarni sovitadi.",

  "usb-fault":
    "USB port tashqi qurilmalarni kompyuterga ulash uchun ishlatiladi."
};

// =========================================
// 3. NOSOZLIKLAR
// =========================================

const faults = [
  {
    id: "cable-fault",
    title: "Elektr kabelini tekshirish",
    message: "Qizil rangdagi kabel bo‘sh ulangan. Uni tanlab, ulanishni tiklang."
  },
  {
    id: "fan-fault",
    title: "Sovutish ventilyatorini tekshirish",
    message: "Ventilyator ishlamayapti. Uni tanlab, sovutish tizimini ishga tushiring."
  },
  {
    id: "usb-fault",
    title: "USB ulanishini tekshirish",
    message: "USB portda ulanish muammosi bor. Uni tanlab, qayta ulang."
  }
];

// =========================================
// 4. YORDAMCHI FUNKSIYALAR
// =========================================

function getElement(id) {
  return document.getElementById(id);
}

function getScore() {
  return Math.max(0, 100 - errors * 10);
}

function formatTime(seconds) {
  seconds = Math.max(0, Number(seconds) || 0);

  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;

  return String(minutes).padStart(2, "0") +
    ":" +
    String(secs).padStart(2, "0");
}

// =========================================
// 5. OVOZLI YORDAMCHI
// =========================================

function speak(message) {
  if (!voiceEnabled) return;

  if (!("speechSynthesis" in window)) return;

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(message);

  utterance.lang = "uz-UZ";
  utterance.rate = 0.9;
  utterance.pitch = 1;

  window.speechSynthesis.speak(utterance);
}

function ovozniAlmashtirish() {
  voiceEnabled = !voiceEnabled;

  const button = getElement("voiceButton");

  if (button) {
    button.textContent = voiceEnabled
      ? "🔊 Ovoz ON"
      : "🔇 Ovoz OFF";
  }

  if (voiceEnabled) {
    speak("Ovozli yordamchi yoqildi.");
  } else if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

// =========================================
// 6. XABARLAR
// =========================================

function showMessage(message, type = "info") {
  const el = getElement("message");

  if (!el) return;

  el.textContent = message;

  el.style.borderLeftColor =
    type === "success" ? "#42e69a" :
    type === "error" ? "#ff5555" :
    "#31aaff";
}

function toast(message) {
  const el = getElement("toast");

  if (!el) return;

  el.textContent = message;
  el.style.display = "block";

  clearTimeout(toast.timeout);

  toast.timeout = setTimeout(() => {
    el.style.display = "none";
  }, 2400);
}

// =========================================
// 7. MA'LUMOTLARNI SAQLASH
// =========================================

function saveState() {
  if (typeof VRProgress === "undefined") return;

  try {
    VRProgress.save({
      step: currentStep,
      errors: errors,
      elapsed: elapsed,
      startedAt: startedAt,
      completed: completed,
      medals: medals,
      history: history,
      mode: mode
    });
  } catch (error) {
    console.error("Progress saqlashda xatolik:", error);
  }
}

// =========================================
// 8. VAQT HISOBLAGICH
// =========================================

function startTimer() {
  if (timer !== null || completed) return;

  if (startedAt === null) {
    startedAt = Date.now() - elapsed * 1000;
  }

  timer = setInterval(() => {
    elapsed = Math.floor(
      (Date.now() - startedAt) / 1000
    );

    updateInterface();
    saveState();

  }, 1000);
}

function stopTimer() {
  if (timer !== null) {
    clearInterval(timer);
    timer = null;
  }
}

// =========================================
// 9. OBYEKTLARNI ANIMATSIYA QILISH
// =========================================

function animateObject(id, color = "#28e98c") {
  const el = getElement(id);

  if (!el) return;

  el.setAttribute("color", color);

  el.setAttribute(
    "animation__success",
    "property: scale; from: 1 1 1; to: 1.25 1.25 1.25; dur: 220; direction: alternate; loop: 2"
  );
}

// =========================================
// 10. KOMPYUTERNI YOQISH
// =========================================

function turnOnComputer() {
  const screen = getElement("screen");
  const text = getElement("screenText");

  if (screen) {
    screen.setAttribute("color", "#063a2b");
  }

  if (text) {
    text.setAttribute("value", "SYSTEM READY");
    text.setAttribute("color", "#54ff9d");
  }
}

// =========================================
// 11. KOMPYUTERNI O'CHIRISH
// =========================================

function turnOffComputer() {
  const screen = getElement("screen");
  const text = getElement("screenText");

  if (screen) {
    screen.setAttribute("color", "#071c32");
  }

  if (text) {
    text.setAttribute("value", "SYSTEM OFF");
    text.setAttribute("color", "#55baff");
  }
}

// =========================================
// 12. INTERFEYSNI YANGILASH
// =========================================

function updateInterface() {
  const progressText = getElement("progressText");
  const progressBar = getElement("progressBar");
  const score = getElement("score");
  const errorText = getElement("errors");
  const timerText = getElement("timer");
  const medalText = getElement("medals");

  if (progressText) {
    progressText.textContent =
      currentStep + "/" + tasks.length;
  }

  if (progressBar) {
    progressBar.style.width =
      (currentStep / tasks.length * 100) + "%";
  }

  if (score) {
    score.textContent = getScore();
  }

  if (errorText) {
    errorText.textContent = errors;
  }

  if (timerText) {
    timerText.textContent = formatTime(elapsed);
  }

  if (medalText) {
    medalText.textContent = medals.length + "/4";
  }

  document.querySelectorAll(".step").forEach((el, index) => {
    el.classList.remove("active", "done");

    if (index < currentStep) {
      el.classList.add("done");
    } else if (index === currentStep && !completed) {
      el.classList.add("active");
    }
  });

  const voiceButton = getElement("voiceButton");

  if (voiceButton) {
    voiceButton.textContent = voiceEnabled
      ? "🔊 Ovoz ON"
      : "🔇 Ovoz OFF";
  }
}

// =========================================
// 13. XATONI HISOBLASH
// =========================================

function registerError(message) {
  errors++;

  updateInterface();
  saveState();

  showMessage("Xato harakat! " + message, "error");

  speak("Xato. " + message);

  const panel = getElement("dashboard");

  if (panel && typeof panel.animate === "function") {
    panel.animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(-4px)" },
        { transform: "translateX(4px)" },
        { transform: "translateX(0)" }
      ],
      { duration: 230 }
    );
  }
}

// =========================================
// 14. MEDALLAR
// =========================================

function addMedal(id, title) {
  if (medals.includes(id)) return;

  medals.push(id);

  const box = getElement("achievementBox");
  const text = getElement("achievementText");

  if (box) {
    box.style.display = "block";
  }

  const names = {
    first: "🥉 Birinchi qadam",
    perfect: "🥇 Xatosiz bajarildi",
    explorer: "🔎 Tadqiqotchi",
    mechanic: "🛠 Usta"
  };

  if (text) {
    text.textContent = medals
      .map(medal => names[medal] || title)
      .join(" · ");
  }

  toast("Yangi yutuq: " + title);

  saveState();
}

// =========================================
// 15. TRENING TOPSHIRIG'INI TEKSHIRISH
// =========================================

function checkTask(id) {
  if (completed || mode !== "training") return;

  startTimer();

  const task = tasks[currentStep];

  if (!task) return;

  // Noto'g'ri obyekt tanlansa
  if (id !== task.id) {
    registerError(task.message);
    return;
  }

  // To'g'ri obyekt tanlandi
  animateObject(id);

  if (id === "power-button") {
    turnOnComputer();
  }

  if (id === "shutdown-button") {
    turnOffComputer();
  }

  currentStep++;

  // Birinchi medal
  if (currentStep === 1) {
    addMedal("first", "Birinchi qadam");
  }

  updateInterface();
  saveState();

  // Barcha topshiriqlar tugadi
  if (currentStep >= tasks.length) {
    finishTraining();
    return;
  }

  showMessage(
    "Ajoyib! " + tasks[currentStep].message,
    "success"
  );

  speak(
    "To‘g‘ri! " + tasks[currentStep].message
  );
}

// =========================================
// 16. TRENINGNI YAKUNLASH
// =========================================

function finishTraining() {
  if (completed) return;

  completed = true;

  stopTimer();

  elapsed = startedAt
    ? Math.floor((Date.now() - startedAt) / 1000)
    : elapsed;

  // Xatosiz bajarganlik medali
  if (errors === 0) {
    addMedal("perfect", "Xatosiz bajarildi");
  }

  // Natijalar tarixini saqlash
  history.unshift({
    date: new Date().toLocaleString("uz-UZ"),
    score: getScore(),
    errors: errors,
    time: formatTime(elapsed)
  });

  history = history.slice(0, 10);

  updateInterface();
  saveState();

  const result = getElement("result");
  const resultText = getElement("resultText");

  if (result) {
    result.style.display = "block";
  }

  if (resultText) {
    resultText.textContent =
      "Bajarilgan: 5/5 · Ball: " + getScore() +
      " · Xatolar: " + errors +
      " · Vaqt: " + formatTime(elapsed);
  }

  showMessage(
    "Tabriklaymiz! Barcha amaliy topshiriqlar bajarildi.",
    "success"
  );

  speak(
    "Tabriklaymiz! Siz barcha topshiriqlarni bajardingiz."
  );
}

// =========================================
// 17. REJIMNI ALMASHTIRISH
// =========================================

function setMode(nextMode) {
  if (!["training", "explore", "fault"].includes(nextMode)) {
    return;
  }

  mode = nextMode;

  const trainingBtn = getElement("trainingModeBtn");
  const exploreBtn = getElement("exploreModeBtn");
  const faultBtn = getElement("faultModeBtn");

  if (trainingBtn) {
    trainingBtn.classList.toggle(
      "active",
      mode === "training"
    );
  }

  if (exploreBtn) {
    exploreBtn.classList.toggle(
      "active",
      mode === "explore"
    );
  }

  if (faultBtn) {
    faultBtn.classList.toggle(
      "active",
      mode === "fault"
    );
  }

  // Trening obyektlari
  document.querySelectorAll(".step-target").forEach(el => {
    el.setAttribute(
      "visible",
      mode === "training"
    );
  });

  // O'rganish obyektlari
  document.querySelectorAll(".info-target").forEach(el => {
    const trainingTarget =
      mode === "training" &&
      el.classList.contains("step-target");

    el.setAttribute(
      "visible",
      mode === "explore" || trainingTarget
    );
  });

  // Nosozlik obyektlari
  document.querySelectorAll(".fault-target").forEach(el => {
    el.setAttribute(
      "visible",
      mode === "fault"
    );
  });

  const note = getElement("modeNote");

  if (note) {
    note.textContent =
      mode === "training"
        ? "Ketma-ket 5 ta amaliy topshiriqni bajaring."
        : mode === "explore"
        ? "Virtual xonadagi qurilmalarni bosing va ular haqida ma'lumot oling."
        : "Qizil rangdagi 3 ta nosozlikni toping.";
  }

  if (mode === "training") {
    if (completed) {
      showMessage(
        "Trening yakunlangan. Qayta boshlash orqali yana urinib ko‘ring."
      );
    } else if (tasks[currentStep]) {
      showMessage(tasks[currentStep].message);
    }
  }

  if (mode === "explore") {
    addMedal("explorer", "Tadqiqotchi");

    showMessage(
      "Erkin o‘rganish rejimi: kompyuter qismlarini tanlang."
    );
  }

  if (mode === "fault") {
    faultIndex = 0;

    faults.forEach(fault => {
      const el = getElement(fault.id);

      if (el) {
        el.setAttribute("visible", true);
        el.setAttribute("color", "#ff4545");
        el.removeAttribute("animation__success");
      }
    });

    if (faults[0]) {
      showMessage(faults[0].message);
    }
  }

  saveState();
}

// =========================================
// 18. NOSOZLIKLARNI ANIQLASH
// =========================================

function handleFault(id) {
  if (mode !== "fault") return;

  const fault = faults[faultIndex];

  if (!fault) return;

  if (id !== fault.id) {
    registerError(
      "Avval navbatdagi ko‘rsatilgan nosozlikni toping. " +
      fault.message
    );

    return;
  }

  animateObject(id, "#28e98c");

  // Nosozlik bartaraf etildi
  faultIndex++;

  if (faultIndex >= faults.length) {
    addMedal("mechanic", "Usta");

    showMessage(
      "Ajoyib! Uchala nosozlik ham bartaraf etildi.",
      "success"
    );

    speak(
      "Uchala nosozlik ham bartaraf etildi. Barakalla!"
    );

  } else {
    showMessage(
      "To‘g‘ri topdingiz. " +
      faults[faultIndex].message,
      "success"
    );

    speak(faults[faultIndex].message);
  }
}

// =========================================
// 19. OBYEKTLARNI O'RGANISH
// =========================================

function exploreObject(id) {
  if (mode !== "explore") return;

  const info = exploreInfo[id] ||
    "Bu obyekt virtual laboratoriya qurilmasining bir qismi.";

  showMessage(info);
  speak(info);
}

// =========================================
// 20. NATIJALAR TARIXI
// =========================================

function showHistory() {
  const box = getElement("historyBox");
  const text = getElement("historyText");

  if (!box || !text) return;

  box.style.display =
    box.style.display === "block"
      ? "none"
      : "block";

  text.textContent = history.length
    ? history.map((record, index) =>
        (index + 1) + ". " + record.date +
        " — " + record.score + " ball, " +
        record.errors + " xato, " +
        record.time
      ).join("\n")
    : "Hozircha yakunlangan urinishlar mavjud emas.";
}

// =========================================
// 21. YORDAM TUGMASI
// =========================================

function yordam() {
  if (mode === "training") {
    const task = tasks[currentStep];

    if (task) {
      showMessage(task.message);
      speak(task.message);
    } else {
      showMessage("Trening yakunlangan.");
    }

  } else if (mode === "explore") {
    const message =
      "Yoritilgan qurilmalarni sichqoncha yoki VR kontrolleri bilan tanlang.";

    showMessage(message);
    speak(message);

  } else {
    const fault = faults[faultIndex];

    const message = fault
      ? fault.message
      : "Barcha nosozliklar bartaraf etildi.";

    showMessage(message);
    speak(message);
  }
}

// =========================================
// 22. TRENINGNI QAYTA BOSHLASH
// =========================================

function qaytaBoshlash() {
  if (!confirm(
    "Asosiy trening progressini boshidan boshlaysizmi?"
  )) {
    return;
  }

  stopTimer();

  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }

  currentStep = 0;
  errors = 0;
  elapsed = 0;
  startedAt = null;
  completed = false;

  medals = [];
  history = [];
  faultIndex = 0;

  if (typeof VRProgress !== "undefined") {
    VRProgress.clear();
  }

  // Trening obyektlarini boshlang'ich holatga qaytarish
  document.querySelectorAll(".step-target").forEach(el => {
    el.setAttribute("scale", "1 1 1");
    el.removeAttribute("animation__success");
  });

  const colors = {
    "safety-check": "#ffb52e",
    "power-button": "#00ff66",
    "monitor": "#111820",
    "keyboard": "#182b40",
    "shutdown-button": "#ff4545"
  };

  Object.entries(colors).forEach(([id, color]) => {
    const el = getElement(id);

    if (el) {
      el.setAttribute("color", color);
    }
  });

  // Nosozlik obyektlarini tiklash
  faults.forEach(fault => {
    const el = getElement(fault.id);

    if (el) {
      el.setAttribute("color", "#ff4545");
      el.removeAttribute("animation__success");
    }
  });

  turnOffComputer();

  const result = getElement("result");

  if (result) {
    result.style.display = "none";
  }

  const achievement = getElement("achievementBox");

  if (achievement) {
    achievement.style.display = "none";
  }

  updateInterface();

  setMode("training");

  showMessage(
    "Yangi trening boshlandi. " + tasks[0].message
  );

  saveState();
}

// =========================================
// 23. SERTIFIKAT YARATISH
// =========================================

window.sertifikat = function () {
  if (!completed) {
    showMessage(
      "Sertifikat olish uchun 5 ta asosiy topshiriqni bajaring.",
      "error"
    );

    speak(
      "Sertifikat olish uchun barcha topshiriqlarni bajaring."
    );

    return;
  }

  const name = prompt(
    "Sertifikat uchun ism va familiyangizni kiriting:"
  );

  if (name === null || name.trim() === "") {
    showMessage("Ism va familiya kiritilmadi.", "error");
    return;
  }

  const safeName = name.trim().replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));

  const win = window.open("", "_blank");

  if (!win) {
    showMessage(
      "Sertifikat oynasi ochilmadi. Brauzerda pop-up oynalarga ruxsat bering.",
      "error"
    );

    return;
  }

  const certificateHTML = `
    <!DOCTYPE html>
    <html lang="uz">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">

      <title>VR Computer Lab sertifikati</title>

      <style>
        * {
          box-sizing: border-box;
        }

        body {
          font-family: Georgia, serif;
          background: #edf4fa;
          padding: 30px;
          text-align: center;
        }

        .certificate {
          max-width: 950px;
          min-height: 550px;
          margin: 20px auto;
          padding: 55px 30px;
          background: white;
          border: 12px double #1769aa;
          outline: 3px solid #d6a83c;
          outline-offset: -23px;
        }

        h1 {
          color: #174a75;
          font-size: 42px;
          letter-spacing: 5px;
        }

        h2 {
          color: #b68a22;
        }

        .name {
          display: inline-block;
          padding: 12px 35px;
          margin: 15px;
          border-bottom: 2px solid #1769aa;
          color: #174a75;
          font-size: 30px;
          font-weight: bold;
        }

        .details {
          line-height: 2;
          font-size: 18px;
        }

        button {
          padding: 13px 25px;
          background: #1769aa;
          color: white;
          border: none;
          border-radius: 8px;
          cursor: pointer;
        }

        @media print {
          body {
            background: white;
            padding: 0;
          }

          button {
            display: none;
          }
        }
      </style>
    </head>

    <body>
      <div class="certificate">
        <h1>🏆 SERTIFIKAT</h1>

        <h2>MUVAFFAQIYATLI YAKUNLADI</h2>

        <p>Ushbu sertifikat quyidagi ishtirokchiga beriladi:</p>

        <div class="name">${safeName}</div>

        <div class="details">
          <b>VR Computer Lab Professional Training Simulator</b><br>
          5 ta amaliy topshiriq bajarildi<br>
          Natija: ${getScore()} ball<br>
          Xatolar: ${errors}<br>
          Sarflangan vaqt: ${formatTime(elapsed)}
        </div>

        <p>Sana: ${new Date().toLocaleDateString("uz-UZ")}</p>

        <p>VR/AR texnologiyalari bo‘yicha amaliy mashg‘ulot</p>
      </div>

      <button onclick="window.print()">
        🖨 Chop etish / PDF saqlash
      </button>
    </body>
    </html>
  `;

  win.document.open();
  win.document.write(certificateHTML);
  win.document.close();

  showMessage(
    "Sertifikat muvaffaqiyatli tayyorlandi!",
    "success"
  );
};

// =========================================
// 24. OLDINGI PROGRESSNI TIKLASH
// =========================================

function restoreState() {
  if (typeof VRProgress === "undefined") return;

  let data = null;

  try {
    data = VRProgress.load();
  } catch (error) {
    console.error("Progressni yuklashda xatolik:", error);
    return;
  }

  if (!data) return;

  currentStep = Math.max(
    0,
    Math.min(tasks.length, Number(data.step) || 0)
  );

  errors = Math.max(0, Number(data.errors) || 0);
  elapsed = Math.max(0, Number(data.elapsed) || 0);

  startedAt = data.startedAt || null;
  completed = Boolean(data.completed);

  medals = Array.isArray(data.medals)
    ? data.medals
    : [];

  history = Array.isArray(data.history)
    ? data.history
    : [];

  mode = ["training", "explore", "fault"].includes(data.mode)
    ? data.mode
    : "training";

  // Bajarilgan obyektlarni belgilash
  for (let i = 0; i < currentStep; i++) {
    if (tasks[i]) {
      animateObject(tasks[i].id);
    }
  }

  if (currentStep >= 2 && !completed) {
    turnOnComputer();
  }

  if (completed) {
    turnOffComputer();

    const result = getElement("result");
    const resultText = getElement("resultText");

    if (result) {
      result.style.display = "block";
    }

    if (resultText) {
      resultText.textContent =
        "Bajarilgan: 5/5 · Ball: " + getScore() +
        " · Xatolar: " + errors +
        " · Vaqt: " + formatTime(elapsed);
    }
  }

  updateInterface();

  if (!completed && startedAt !== null) {
    startTimer();
  }
}

// =========================================
// 25. TIZIMNI ISHGA TUSHIRISH
// =========================================

function initializeTraining() {
  if (initialized) return;

  initialized = true;

  // Asosiy topshiriqlar uchun hodisalar
  tasks.forEach(task => {
    const el = getElement(task.id);

    if (el) {
      el.addEventListener("click", () => {
        checkTask(task.id);
      });
    } else {
      console.warn(
        "HTML sahifada obyekt topilmadi: " + task.id
      );
    }
  });

  // Nosozliklar uchun hodisalar
  faults.forEach(fault => {
    const el = getElement(fault.id);

    if (el) {
      el.addEventListener("click", () => {
        handleFault(fault.id);
      });
    }
  });

  // O'rganish rejimi
  document.querySelectorAll(".info-target").forEach(el => {
    el.addEventListener("click", () => {
      exploreObject(el.id);
    });
  });

  // Progressni tiklash
  restoreState();

  updateInterface();

  setMode(mode);

  console.log("VR Computer Lab tizimi muvaffaqiyatli ishga tushdi.");
}

// =========================================
// 26. A-FRAME SAHNASINI TEKSHIRISH
// =========================================

const scene = document.querySelector("a-scene");

if (scene) {
  if (scene.hasLoaded) {
    initializeTraining();
  } else {
    scene.addEventListener(
      "loaded",
      initializeTraining,
      { once: true }
    );
  }
} else {
  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      initializeTraining,
      { once: true }
    );
  } else {
    initializeTraining();
  }
}

// =========================================
// 27. SAHIFADAN CHIQISHDA SAQLASH
// =========================================

window.addEventListener("beforeunload", saveState);