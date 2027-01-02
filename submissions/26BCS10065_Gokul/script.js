"use strict";

// Type Master - Monkeytype-inspired typing test

const WORD_BANK = [
  "practice",
  "bright",
  "keyboard",
  "little",
  "journey",
  "future",
  "create",
  "focus",
  "design",
  "simple",
  "curious",
  "ideas",
  "learn",
  "build",
  "steady",
  "progress",
  "window",
  "planet",
  "music",
  "orange",
  "coffee",
  "forest",
  "silver",
  "quiet",
  "energy",
  "people",
  "moment",
  "wonder",
  "pencil",
  "garden",
  "travel",
  "system",
  "memory",
  "signal",
  "summer",
  "cloud",
  "river",
  "camera",
  "change",
  "kindness",
  "useful",
  "result",
  "honest",
  "strong",
  "smooth",
  "rhythm",
  "method",
  "reason",
  "answer",
  "screen",
  "button",
  "random",
  "logic",
  "pattern",
  "object",
  "normal",
  "detail",
  "thread",
  "folder",
  "lesson",
  "speed",
  "effort",
  "story",
  "choice",
  "number",
  "letter",
  "space",
  "sample",
  "freedom",
  "balance",
  "curiosity",
  "improve",
  "challenge",
  "careful",
  "quality",
];

const PUNCTUATION = [",", ".", ";", "?", "!"];
const NUMBER_VALUES = [
  "12",
  "24",
  "36",
  "48",
  "72",
  "99",
  "2027",
  "18",
  "64",
  "100",
];

// Get HTML elements
const elements = {
  prompt: document.getElementById("typing-prompt"),
  input: document.getElementById("input-field"),
  area: document.getElementById("typing-area"),
  overlay: document.getElementById("typing-overlay"),
  wpm: document.getElementById("wpm-stat"),
  accuracy: document.getElementById("accuracy-stat"),
  time: document.getElementById("time-stat"),
  timeLabel: document.getElementById("time-stat-label"),
  best: document.getElementById("best-stat"),
  status: document.getElementById("status-label"),
  timeOptions: document.getElementById("time-options"),
  wordsOptions: document.getElementById("words-options"),
  punctuation: document.getElementById("punctuation-toggle"),
  numbers: document.getElementById("numbers-toggle"),
  theme: document.getElementById("theme-select"),
  modal: document.getElementById("result-modal"),
  toast: document.getElementById("toast"),
};

// Game variables
let allLetters = [];
let targetText = "";

let mode = "time";
let selectedDuration = 30;
let selectedWordCount = 25;

let remainingSeconds = selectedDuration;
let elapsedSeconds = 0;

let timerId = null;
let isRunning = false;
let hasFinished = false;

let startedAt = null;
let lastTypedValue = "";

let correctCharacters = 0;
let incorrectCharacters = 0;
let extraCharacters = 0;

let wpmSamples = [];
let toastTimeout = null;

let tabWasPressed = false;
let currentBestKey = "";

// Get random item from array
function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

// Generate random words
function createWords(count) {
  const words = [];

  for (let index = 0; index < count; index++) {
    let word = randomItem(WORD_BANK);

    // Add numbers if enabled
    if (elements.numbers.checked && Math.random() < 0.13) {
      word = randomItem(NUMBER_VALUES);
    }

    // Add punctuation if enabled
    if (elements.punctuation.checked && index > 0 && Math.random() < 0.18) {
      word += randomItem(PUNCTUATION);
    }

    words.push(word);
  }

  // Sometimes capitalize the first word
  if (words.length > 0 && Math.random() < 0.5) {
    words[0] = words[0][0].toUpperCase() + words[0].slice(1);
  }

  return words.join(" ");
}

// Decide how many words to generate
function getWordsToGenerate() {
  return mode === "time" ? 220 : selectedWordCount;
}

// Create individual letter spans dynamically
function appendPrompt(text) {
  const fragment = document.createDocumentFragment();

  for (const character of text) {
    const letter = document.createElement("span");

    letter.className = "letter";

    letter.textContent = character === " " ? "\u00a0" : character;

    fragment.appendChild(letter);
  }

  elements.prompt.appendChild(fragment);

  // Re-select all letters after rendering
  allLetters = Array.from(elements.prompt.querySelectorAll(".letter"));
}

// Render typing text
function renderPrompt() {
  targetText = createWords(getWordsToGenerate());

  elements.prompt.replaceChildren();

  appendPrompt(targetText);

  updateLetterDetails("");
}

// Add more text in time mode
function appendMoreTimeModeText() {
  if (mode !== "time" || hasFinished) return;

  const extraText = ` ${createWords(60)}`;

  targetText += extraText;

  appendPrompt(extraText);

  updateLetterDetails(elements.input.value);
}

// Update correct and incorrect letters
function updateLetterDetails(inputValue) {
  // Clear previous classes
  allLetters.forEach((letter) => {
    letter.classList.remove("correct", "incorrect", "current");
  });

  const typedCharacters = Array.from(inputValue);

  correctCharacters = 0;
  incorrectCharacters = 0;

  extraCharacters = Math.max(0, typedCharacters.length - allLetters.length);

  // Check every typed character
  typedCharacters.forEach((character, index) => {
    // Prevent out-of-bounds errors
    if (index >= allLetters.length) return;

    const targetCharacter = targetText[index];

    if (character === targetCharacter) {
      allLetters[index].classList.add("correct");
      correctCharacters++;
    } else {
      allLetters[index].classList.add("incorrect");
      incorrectCharacters++;
    }
  });

  // Highlight current character
  if (typedCharacters.length < allLetters.length) {
    allLetters[typedCharacters.length].classList.add("current");
  }

  // Calculate accuracy
  const totalTyped = typedCharacters.length;

  const accuracy =
    totalTyped === 0 ? 100 : Math.round((correctCharacters / totalTyped) * 100);

  elements.accuracy.innerHTML = `${accuracy}<span class="stat-suffix">%</span>`;

  elements.area.classList.toggle("has-started", totalTyped > 0);

  // Extend text in time mode
  if (mode === "time" && allLetters.length - totalTyped < 350) {
    appendMoreTimeModeText();
  }
}

// Calculate elapsed time
function getElapsedTime() {
  if (!startedAt) return 0;

  return Math.max(0, (Date.now() - startedAt) / 1000);
}

// Calculate typing statistics
function calculateStats() {
  const elapsedMinutes = Math.max(getElapsedTime() / 60, 1 / 60);

  const typedLength = Array.from(elements.input.value).length;

  const correct = correctCharacters;

  // Raw WPM
  const rawWpm = Math.round(typedLength / 5 / elapsedMinutes);

  // Net WPM
  const netWpm = Math.round(correct / 5 / elapsedMinutes);

  // Accuracy
  const accuracy =
    typedLength === 0 ? 100 : Math.round((correct / typedLength) * 100);

  return {
    rawWpm,
    netWpm,
    accuracy,
    typedLength,
  };
}

// Update live statistics
function updateLiveStats() {
  const stats = calculateStats();

  elements.wpm.textContent = String(stats.netWpm);

  elements.accuracy.innerHTML = `${stats.accuracy}<span class="stat-suffix">%</span>`;
}

// Get localStorage key
function getBestKey() {
  const modeValue = mode === "time" ? selectedDuration : selectedWordCount;

  return `typemaster-best-${mode}-${modeValue}`;
}

// Read personal best
function readBestScore() {
  currentBestKey = getBestKey();

  try {
    const score = Number(localStorage.getItem(currentBestKey));

    return Number.isFinite(score) && score > 0 ? score : null;
  } catch (error) {
    console.warn("Could not read personal best:", error);

    return null;
  }
}

// Display personal best
function updateBestDisplay() {
  const best = readBestScore();

  elements.best.textContent = best === null ? "—" : String(best);
}

// Save personal best
function saveBestScore(score) {
  const previousBest = readBestScore();

  if (previousBest !== null && previousBest >= score) {
    return false;
  }

  try {
    localStorage.setItem(currentBestKey, String(score));

    return true;
  } catch (error) {
    console.warn("Could not save personal best:", error);

    return false;
  }
}

// Start countdown timer
function startTimer() {
  if (isRunning || hasFinished) return;

  isRunning = true;

  startedAt = Date.now();

  elements.status.textContent = "test in progress";

  elements.area.classList.add("has-started");

  timerId = window.setInterval(() => {
    elapsedSeconds++;

    if (mode === "time") {
      remainingSeconds = Math.max(0, selectedDuration - elapsedSeconds);

      elements.time.innerHTML = `${remainingSeconds}<span class="stat-suffix">s</span>`;

      const currentWpm = calculateStats().netWpm;

      wpmSamples.push(currentWpm);

      if (remainingSeconds <= 0) {
        finishTest("time");
        return;
      }
    } else {
      elements.time.innerHTML = `${elapsedSeconds}<span class="stat-suffix">s</span>`;

      wpmSamples.push(calculateStats().netWpm);
    }

    updateLiveStats();
  }, 1000);
}

// Calculate typing consistency
function calculateConsistency() {
  if (wpmSamples.length < 2) return "—";

  const average =
    wpmSamples.reduce((sum, value) => sum + value, 0) / wpmSamples.length;

  if (average === 0) return "0%";

  const variance =
    wpmSamples.reduce((sum, value) => sum + (value - average) ** 2, 0) /
    wpmSamples.length;

  const standardDeviation = Math.sqrt(variance);

  const consistency = Math.max(
    0,
    Math.min(100, 100 - (standardDeviation / average) * 100),
  );

  return `${Math.round(consistency)}%`;
}

// Display result screen
function showResults(stats, reason, isNewBest) {
  const elapsed = Math.max(1, Math.round(getElapsedTime()));

  document.getElementById("result-wpm").textContent = String(stats.netWpm);

  document.getElementById("result-accuracy").textContent = `${stats.accuracy}%`;

  document.getElementById("result-raw").textContent = String(stats.rawWpm);

  document.getElementById("result-characters").textContent =
    `${correctCharacters} / ${incorrectCharacters} / ${extraCharacters}`;

  document.getElementById("result-consistency").textContent =
    calculateConsistency();

  document.getElementById("result-time").textContent = `${elapsed}s`;

  const subtitle =
    reason === "time"
      ? `${selectedDuration}-second test completed.`
      : `${selectedWordCount}-word test completed.`;

  document.getElementById("result-subtitle").textContent = subtitle;

  document.getElementById("best-message").textContent = isNewBest
    ? "New personal best! Keep that momentum going."
    : "Keep practising — your next personal best is waiting.";

  elements.modal.classList.remove("hidden");

  document.getElementById("close-results").focus();
}

// Finish typing test
function finishTest(reason = "complete") {
  if (hasFinished) return;

  hasFinished = true;

  isRunning = false;

  window.clearInterval(timerId);

  timerId = null;

  elements.status.textContent = "test completed";

  const stats = calculateStats();

  const isNewBest = saveBestScore(stats.netWpm);

  updateBestDisplay();

  showResults(stats, reason, isNewBest);
}

// Handle user input
function handleInput() {
  if (hasFinished) return;

  const inputValue = elements.input.value;

  // Start timer on first keystroke
  if (inputValue.length > 0 && !isRunning) {
    startTimer();
  }

  // Recalculate all letter states
  updateLetterDetails(inputValue);

  updateLiveStats();

  lastTypedValue = inputValue;

  // Finish word mode when all text is typed
  if (mode === "words" && inputValue.length >= targetText.length) {
    finishTest("complete");
  }
}

// Reset everything
function resetTest(showToastMessage = false) {
  window.clearInterval(timerId);

  timerId = null;

  isRunning = false;
  hasFinished = false;

  startedAt = null;

  elapsedSeconds = 0;

  remainingSeconds = mode === "time" ? selectedDuration : 0;

  lastTypedValue = "";

  correctCharacters = 0;
  incorrectCharacters = 0;
  extraCharacters = 0;

  wpmSamples = [];

  elements.input.value = "";

  elements.modal.classList.add("hidden");

  elements.status.textContent = "ready to test";

  elements.wpm.textContent = "0";

  elements.accuracy.innerHTML = '100<span class="stat-suffix">%</span>';

  elements.timeLabel.textContent = mode === "time" ? "time" : "elapsed";

  elements.time.innerHTML =
    mode === "time"
      ? `${selectedDuration}<span class="stat-suffix">s</span>`
      : `0<span class="stat-suffix">s</span>`;

  elements.area.classList.remove("has-started");

  renderPrompt();

  updateBestDisplay();

  if (showToastMessage) {
    showToast("A fresh test is ready. Good luck!");
  }
}

// Display toast message
function showToast(message) {
  elements.toast.textContent = message;

  elements.toast.classList.add("show");

  window.clearTimeout(toastTimeout);

  toastTimeout = window.setTimeout(() => {
    elements.toast.classList.remove("show");
  }, 2200);
}

// Change typing mode
function setMode(nextMode) {
  if (nextMode !== "time" && nextMode !== "words") {
    return;
  }

  mode = nextMode;

  document.querySelectorAll(".mode-tab").forEach((button) => {
    const isActive = button.dataset.mode === mode;

    button.classList.toggle("active", isActive);

    button.setAttribute("aria-pressed", String(isActive));
  });

  elements.timeOptions.classList.toggle("hidden", mode !== "time");

  elements.wordsOptions.classList.toggle("hidden", mode !== "words");

  resetTest();
}

// Change selected timer or word count
function setOptionGroup(group, value) {
  const numericValue = Number(value);

  if (!Number.isFinite(numericValue)) return;

  if (group === "time") {
    selectedDuration = numericValue;
  }

  if (group === "words") {
    selectedWordCount = numericValue;
  }

  const container =
    group === "time" ? elements.timeOptions : elements.wordsOptions;

  container.querySelectorAll(".option-button").forEach((button) => {
    button.classList.toggle(
      "active",
      Number(button.dataset.value) === numericValue,
    );
  });

  resetTest();
}

// Focus typing input
function focusTypingArea() {
  if (!hasFinished) {
    elements.input.focus({ preventScroll: true });
  }
}

// DOM CONTENT LOADED EVENT
document.addEventListener("DOMContentLoaded", () => {
  resetTest();
});

// INPUT EVENT
elements.input.addEventListener("input", handleInput);

// CLICK EVENT
elements.area.addEventListener("click", focusTypingArea);

// FOCUS EVENT
elements.area.addEventListener("focus", () => {
  elements.area.classList.add("is-focused");
});

// BLUR EVENT
elements.area.addEventListener("blur", () => {
  elements.area.classList.remove("is-focused");
});

// MODE BUTTONS
document.querySelectorAll(".mode-tab").forEach((button) => {
  button.addEventListener("click", () => {
    setMode(button.dataset.mode);
  });
});

// TIMER OPTIONS
elements.timeOptions.addEventListener("click", (event) => {
  const button = event.target.closest(".option-button");

  if (button) {
    setOptionGroup("time", button.dataset.value);
  }
});

// WORD OPTIONS
elements.wordsOptions.addEventListener("click", (event) => {
  const button = event.target.closest(".option-button");

  if (button) {
    setOptionGroup("words", button.dataset.value);
  }
});

// RESTART BUTTON
document.getElementById("restart-button").addEventListener("click", () => {
  resetTest(true);

  focusTypingArea();
});

// TOP RESTART BUTTON
document.getElementById("restart-top").addEventListener("click", () => {
  resetTest(true);

  focusTypingArea();
});

// RESULT RESTART BUTTON
document.getElementById("result-restart").addEventListener("click", () => {
  resetTest();

  focusTypingArea();
});

// CLOSE RESULTS BUTTON
document.getElementById("close-results").addEventListener("click", () => {
  elements.modal.classList.add("hidden");

  focusTypingArea();
});

// CLOSE MODAL BY CLICKING OUTSIDE
elements.modal.addEventListener("click", (event) => {
  if (event.target === elements.modal) {
    elements.modal.classList.add("hidden");

    focusTypingArea();
  }
});

// PUNCTUATION TOGGLE
elements.punctuation.addEventListener("change", () => {
  resetTest();
});

// NUMBERS TOGGLE
elements.numbers.addEventListener("change", () => {
  resetTest();
});

// THEME SWITCHER
elements.theme.addEventListener("change", () => {
  document.body.dataset.theme = elements.theme.value;
});

// KEYBOARD SHORTCUTS
document.addEventListener("keydown", (event) => {
  // Tab + Enter restarts the test
  if (event.key === "Tab" && !event.shiftKey) {
    tabWasPressed = true;

    window.setTimeout(() => {
      tabWasPressed = false;
    }, 1000);

    return;
  }

  if (event.key === "Enter" && tabWasPressed) {
    event.preventDefault();

    tabWasPressed = false;

    resetTest(true);

    focusTypingArea();

    return;
  }

  // Escape restarts the test
  if (event.key === "Escape" && elements.modal.classList.contains("hidden")) {
    event.preventDefault();

    resetTest(true);

    focusTypingArea();
  }
});
