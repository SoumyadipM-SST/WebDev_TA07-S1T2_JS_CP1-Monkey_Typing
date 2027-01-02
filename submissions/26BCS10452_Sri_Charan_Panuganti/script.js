// ---------- Data ----------
const sentences = [
  "The quick brown fox jumps over the lazy dog.",
  "Practice every day and your typing speed will improve.",
  "Good code is easy to read and simple to change.",
  "A computer does exactly what you tell it to do.",
  "Small steps taken often can lead to big results.",
  "Learning to debug is as useful as learning to code."
];

// ---------- Elements ----------
const textBox = document.getElementById("text-box");
const typingArea = document.getElementById("typing-area");
const inputField = document.getElementById("input-field");
const timerText = document.getElementById("timer");
const results = document.getElementById("results");
const resetButton = document.getElementById("reset-btn");
const modeButtons = document.querySelectorAll(".mode");

// ---------- State (values that change during a test) ----------
let allLetters = [];
let currentSentence = "";
let testDuration = 30;   // seconds
let timeLeft = 30;
let timerId = null;      // null means the timer is not running
let startTime = 0;

// ---------- Show a new sentence ----------
function renderSentence() {
  // Pick a random sentence that is different from the last one
  let newSentence = currentSentence;
  while (newSentence === currentSentence) {
    const index = Math.floor(Math.random() * sentences.length);
    newSentence = sentences[index];
  }
  currentSentence = newSentence;

  textBox.innerHTML = "";   // remove the old letters

  for (const character of currentSentence) {
    const span = document.createElement("span");
    span.classList.add("letter");
    span.textContent = character;
    textBox.appendChild(span);
  }

  // The spans are new, so select them again
  allLetters = document.querySelectorAll(".letter");
  allLetters[0].classList.add("current");

  // Don't allow typing past the end of the sentence
  inputField.maxLength = currentSentence.length;
}

// ---------- Colour the letters ----------
// We re-check EVERY letter each time. That way Backspace, an empty input
// and deleting many characters at once all work without extra code.
function updateLetterDetails(input) {
  for (let i = 0; i < allLetters.length; i++) {
    allLetters[i].classList.remove("correct", "incorrect", "current");

    if (i < input.length) {
      if (input[i] === allLetters[i].textContent) {
        allLetters[i].classList.add("correct");
      } else {
        allLetters[i].classList.add("incorrect");
      }
    }
  }

  // Underline the next letter, only if there is one
  if (input.length < allLetters.length) {
    allLetters[input.length].classList.add("current");
  }
}

// ---------- Timer ----------
function startTimer() {
  startTime = Date.now();

  timerId = setInterval(function () {
    timeLeft--;
    timerText.textContent = timeLeft;

    if (timeLeft <= 0) {
      endTest();
    }
  }, 1000);
}

// ---------- Finish the test and show stats ----------
function endTest() {
  clearInterval(timerId);
  inputField.disabled = true;

  const typed = inputField.value;
  let correctCount = 0;

  for (let i = 0; i < typed.length; i++) {
    if (typed[i] === currentSentence[i]) {
      correctCount++;
    }
  }

  // Seconds used: at least 1, and never more than the test length
  let seconds = (Date.now() - startTime) / 1000;
  seconds = Math.min(Math.max(seconds, 1), testDuration);

  // In typing tests, 5 characters count as 1 word
  const wpm = Math.round((correctCount / 5) / (seconds / 60));

  let accuracy = 0;
  if (typed.length > 0) {
    accuracy = Math.round((correctCount / typed.length) * 100);
  }

  results.textContent = "WPM: " + wpm + " | Accuracy: " + accuracy + "%";
}

// ---------- Start over ----------
function resetTest() {
  clearInterval(timerId);
  timerId = null;
  timeLeft = testDuration;

  timerText.textContent = timeLeft;
  results.textContent = "";
  inputField.value = "";
  inputField.disabled = false;

  renderSentence();
  inputField.focus();
}

// ---------- Events ----------
inputField.addEventListener("input", function () {
  // Start the timer on the first keystroke
  if (timerId === null) {
    startTimer();
  }

  updateLetterDetails(inputField.value);

  // Finished the whole sentence?
  if (inputField.value.length >= currentSentence.length) {
    endTest();
  }
});

// Stop people from pasting the answer
inputField.addEventListener("paste", function (event) {
  event.preventDefault();
});

inputField.addEventListener("focus", function () {
  typingArea.classList.add("focused");
});

inputField.addEventListener("blur", function () {
  typingArea.classList.remove("focused");
});

resetButton.addEventListener("click", resetTest);

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    resetTest();
  }
});

modeButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    modeButtons.forEach(function (other) {
      other.classList.remove("active");
    });
    button.classList.add("active");

    testDuration = Number(button.dataset.time);
    resetTest();
  });
});

document.addEventListener("DOMContentLoaded", resetTest);
