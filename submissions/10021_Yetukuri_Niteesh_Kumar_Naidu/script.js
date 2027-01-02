
"use strict";

// ================================================
// TYPE MASTER — COMPLETE APPLICATION JAVASCRIPT
// ================================================

document.addEventListener("DOMContentLoaded", () => {

    // ============================================
    // 1. SELECT HTML ELEMENTS
    // ============================================

    const textDisplay = document.getElementById("text-display");
    const inputField = document.getElementById("input-field");

    const timerDisplay = document.getElementById("timer");
    const liveWpmDisplay = document.getElementById("live-wpm");
    const liveAccuracyDisplay = document.getElementById("live-accuracy");
    const bestWpmDisplay = document.getElementById("best-wpm");

    const restartButton = document.getElementById("restart-btn");
    const resultRestartButton = document.getElementById("result-restart");

    const resultsSection = document.getElementById("results-section");
    const typingCard = document.getElementById("typing-card");
    const typingStatus = document.getElementById("typing-status");

    const timeOptions = document.getElementById("time-options");
    const wordOptions = document.getElementById("word-options");

    const punctuationButton = document.getElementById("punctuation-btn");
    const numbersButton = document.getElementById("numbers-btn");

    const themeSelect = document.getElementById("theme-select");
    const soundButton = document.getElementById("sound-btn");
    const soundIcon = document.getElementById("sound-icon");

    // Result elements
    const resultRawWpm = document.getElementById("raw-wpm");
    const resultNetWpm = document.getElementById("net-wpm");
    const resultAccuracy = document.getElementById("result-accuracy");
    const resultConsistency = document.getElementById("consistency");

    const correctCharsDisplay = document.getElementById("correct-chars");
    const incorrectCharsDisplay = document.getElementById("incorrect-chars");
    const extraCharsDisplay = document.getElementById("extra-chars");

    // Mode buttons
    const modeButtons = document.querySelectorAll(
        ".mode-btn, [data-mode]"
    );

    // ============================================
    // 2. WORD BANK
    // ============================================

    const wordBank = [
        "about", "above", "across", "action", "actually",
        "after", "again", "against", "almost", "already",
        "always", "another", "answer", "around", "because",
        "before", "begin", "better", "between", "black",
        "body", "books", "both", "brain", "bring",
        "build", "business", "called", "change", "children",
        "city", "clear", "close", "computer", "could",
        "country", "create", "different", "during", "early",
        "earth", "education", "enough", "every", "example",
        "experience", "family", "first", "follow", "found",
        "friends", "future", "game", "general", "great",
        "group", "growth", "happen", "having", "health",
        "help", "history", "home", "important", "inside",
        "interest", "journey", "keep", "knowledge", "language",
        "large", "learn", "leave", "level", "life",
        "little", "making", "meaning", "might", "moment",
        "money", "morning", "mother", "moving", "music",
        "nature", "never", "nothing", "number", "office",
        "often", "online", "open", "others", "outside",
        "people", "person", "place", "point", "possible",
        "power", "problem", "program", "public", "question",
        "quick", "rather", "really", "reason", "remember",
        "result", "right", "school", "science", "second",
        "simple", "small", "something", "sometimes", "start",
        "state", "still", "story", "student", "study",
        "system", "technology", "their", "things", "think",
        "thought", "through", "together", "under", "understand",
        "university", "until", "using", "usually", "value",
        "various", "water", "where", "which", "while",
        "without", "working", "world", "write", "young"
    ];

    // ============================================
    // 3. APPLICATION STATE
    // ============================================

    let currentMode = "time";

    let selectedTime = 30;
    let selectedWordCount = 25;

    let punctuationEnabled = false;
    let numbersEnabled = false;
    let soundEnabled = true;

    let targetText = "";
    let allLetters = [];

    let timerInterval = null;
    let startTime = null;
    let elapsedSeconds = 0;

    let testStarted = false;
    let testFinished = false;

    let correctCharacters = 0;
    let incorrectCharacters = 0;
    let extraCharacters = 0;

    let wpmHistory = [];

    let audioContext = null;

    // ============================================
    // 4. HELPER FUNCTIONS
    // ============================================

    function getRandomItem(array) {
        return array[Math.floor(Math.random() * array.length)];
    }

    function getRandomWord() {
        return getRandomItem(wordBank);
    }

    function getSelectedNumber(button, fallback) {
        if (!button) return fallback;

        const dataValue =
            button.dataset.time ||
            button.dataset.words ||
            button.dataset.value;

        if (dataValue && Number.isFinite(Number(dataValue))) {
            return Number(dataValue);
        }

        const match = button.textContent.match(/\d+/);

        return match ? Number(match[0]) : fallback;
    }

    function formatTime(seconds) {
        const safeSeconds = Math.max(0, Math.floor(seconds));

        const minutes = Math.floor(safeSeconds / 60);
        const remainingSeconds = safeSeconds % 60;

        return `${String(minutes).padStart(2, "0")}:${String(
            remainingSeconds
        ).padStart(2, "0")}`;
    }

    function updateStatus(message) {
        if (typingStatus) {
            typingStatus.textContent = message;
        }
    }

    function updateButtonState(buttons, selectedButton) {
        buttons.forEach(button => {
            button.classList.toggle(
                "active",
                button === selectedButton
            );
        });
    }

    // ============================================
    // 5. GENERATE WORDS
    // ============================================

    function generateWords(count) {
        const words = [];

        for (let i = 0; i < count; i++) {
            let word = getRandomWord();

            if (punctuationEnabled && Math.random() < 0.18) {
                const punctuation = [".", ",", "!", "?", ";"];
                word += getRandomItem(punctuation);
            }

            if (numbersEnabled && Math.random() < 0.08) {
                word = String(Math.floor(Math.random() * 1000));
            }

            words.push(word);
        }

        return words.join(" ");
    }

    function generateText() {
        if (currentMode === "words") {
            return generateWords(selectedWordCount);
        }

        // Start with only 50 words in time mode.
        return generateWords(50);
    }

    // ============================================
    // 6. RENDER TYPING TEXT
    // ============================================

    function renderText() {
        if (!textDisplay) return;

        textDisplay.innerHTML = "";

        const fragment = document.createDocumentFragment();

        for (const character of targetText) {
            const span = document.createElement("span");

            span.className = "letter";
            span.textContent = character;

            fragment.appendChild(span);
        }

        textDisplay.appendChild(fragment);

        allLetters = Array.from(
            textDisplay.querySelectorAll(".letter")
        );

        if (allLetters.length > 0) {
            allLetters[0].classList.add("current");
        }

        // Start each test at the beginning of the text.
        textDisplay.scrollTop = 0;
    }

    // ============================================
    // 7. ADD MORE TEXT IN TIME MODE
    // ============================================

    function extendTextIfNeeded() {
        if (currentMode !== "time") return;

        const remainingCharacters =
            targetText.length - inputField.value.length;

        // Add more text only when 100 characters remain.
        if (remainingCharacters > 100) return;

        const additionalText = generateWords(50);

        targetText += " " + additionalText;

        const fragment = document.createDocumentFragment();

        for (const character of " " + additionalText) {
            const span = document.createElement("span");

            span.className = "letter";
            span.textContent = character;

            fragment.appendChild(span);
        }

        textDisplay.appendChild(fragment);

        allLetters = Array.from(
            textDisplay.querySelectorAll(".letter")
        );
    }

    // ============================================
    // 8. UPDATE CHARACTER COLORS AND SCROLL
    // ============================================

    function updateLetterDetails() {
        if (!inputField || !textDisplay) return;

        const typedText = inputField.value;

        // Remove old character states.
        allLetters.forEach(letter => {
            letter.classList.remove(
                "correct",
                "incorrect",
                "current"
            );
        });

        correctCharacters = 0;
        incorrectCharacters = 0;
        extraCharacters = 0;

        // Remove previously displayed extra characters.
        textDisplay.querySelectorAll(".extra-letter").forEach(extra => {
            extra.remove();
        });

        // Compare typed characters with target characters.
        for (let i = 0; i < typedText.length; i++) {

            if (i >= targetText.length) {
                extraCharacters++;
                continue;
            }

            if (typedText[i] === targetText[i]) {
                correctCharacters++;

                allLetters[i].classList.add("correct");
            } else {
                incorrectCharacters++;

                allLetters[i].classList.add("incorrect");
            }
        }

        // Display extra typed characters.
        if (extraCharacters > 0) {
            const extraFragment = document.createDocumentFragment();

            for (
                let i = targetText.length;
                i < typedText.length;
                i++
            ) {
                const span = document.createElement("span");

                span.className = "extra-letter incorrect";
                span.textContent = typedText[i];

                extraFragment.appendChild(span);
            }

            textDisplay.appendChild(extraFragment);
        }

        // Highlight and scroll to the current character.
        if (typedText.length < targetText.length) {
            const currentLetter = allLetters[typedText.length];

            currentLetter.classList.add("current");

            currentLetter.scrollIntoView({
                behavior: "smooth",
                block: "nearest",
                inline: "nearest"
            });
        }

        updateLiveStats();
    }

    // ============================================
    // 9. CALCULATE TYPING STATISTICS
    // ============================================

    function calculateStats() {
        const typedLength = inputField.value.length;

        const elapsedMinutes = Math.max(
            elapsedSeconds / 60,
            1 / 60
        );

        const totalTypedCharacters =
            correctCharacters +
            incorrectCharacters +
            extraCharacters;

        const rawWpm =
            (totalTypedCharacters / 5) / elapsedMinutes;

        const netWpm =
            (correctCharacters / 5) / elapsedMinutes;

        const accuracy =
            totalTypedCharacters === 0
                ? 100
                : (correctCharacters / totalTypedCharacters) * 100;

        return {
            rawWpm: Math.round(rawWpm),
            netWpm: Math.round(netWpm),
            accuracy: Math.round(accuracy * 10) / 10,
            typedLength
        };
    }

    function updateLiveStats() {
        const stats = calculateStats();

        if (liveWpmDisplay) {
            liveWpmDisplay.textContent = stats.netWpm;
        }

        if (liveAccuracyDisplay) {
            liveAccuracyDisplay.textContent =
                `${stats.accuracy}%`;
        }
    }

    // ============================================
    // 10. CONSISTENCY CALCULATION
    // ============================================

    function calculateConsistency() {
        if (wpmHistory.length < 2) {
            return 100;
        }

        const average =
            wpmHistory.reduce((sum, value) => sum + value, 0) /
            wpmHistory.length;

        if (average === 0) return 100;

        const variance =
            wpmHistory.reduce((sum, value) => {
                return sum + Math.pow(value - average, 2);
            }, 0) / wpmHistory.length;

        const standardDeviation = Math.sqrt(variance);

        const consistency =
            100 - (standardDeviation / average) * 100;

        return Math.max(
            0,
            Math.min(100, Math.round(consistency))
        );
    }

    // ============================================
    // 11. TIMER
    // ============================================

    function startTimer() {
        if (testStarted || testFinished) return;

        testStarted = true;
        startTime = Date.now();

        updateStatus("Typing...");

        timerInterval = setInterval(() => {
            elapsedSeconds = Math.floor(
                (Date.now() - startTime) / 1000
            );

            if (currentMode === "time") {
                const remainingTime =
                    selectedTime - elapsedSeconds;

                if (timerDisplay) {
                    timerDisplay.textContent =
                        formatTime(remainingTime);
                }

                if (remainingTime <= 0) {
                    finishTest();
                    return;
                }
            } else {
                if (timerDisplay) {
                    timerDisplay.textContent =
                        formatTime(elapsedSeconds);
                }
            }

            const currentStats = calculateStats();

            wpmHistory.push(currentStats.netWpm);

            if (wpmHistory.length > 1000) {
                wpmHistory.shift();
            }

            updateLiveStats();

        }, 250);
    }

    // ============================================
    // 12. AUDIO FEEDBACK
    // ============================================

    function playSound() {
        if (!soundEnabled) return;

        try {
            const AudioContextClass =
                window.AudioContext ||
                window.webkitAudioContext;

            if (!AudioContextClass) return;

            if (!audioContext) {
                audioContext = new AudioContextClass();
            }

            if (audioContext.state === "suspended") {
                audioContext.resume();
            }

            const oscillator = audioContext.createOscillator();
            const gain = audioContext.createGain();

            oscillator.type = "sine";
            oscillator.frequency.value = 500;

            gain.gain.setValueAtTime(
                0.025,
                audioContext.currentTime
            );

            gain.gain.exponentialRampToValueAtTime(
                0.001,
                audioContext.currentTime + 0.04
            );

            oscillator.connect(gain);
            gain.connect(audioContext.destination);

            oscillator.start();
            oscillator.stop(audioContext.currentTime + 0.04);

        } catch (error) {
            // Sound is optional.
        }
    }

    // ============================================
    // 13. PERSONAL BEST — LOCAL STORAGE
    // ============================================

    function getBestKey() {
        const setting =
            currentMode === "time"
                ? selectedTime
                : selectedWordCount;

        return `typemaster-best-${currentMode}-${setting}`;
    }

    function getPersonalBest() {
        try {
            return Number(localStorage.getItem(getBestKey())) || 0;
        } catch (error) {
            return 0;
        }
    }

    function updatePersonalBest(wpm) {
        const oldBest = getPersonalBest();

        if (wpm > oldBest) {
            try {
                localStorage.setItem(getBestKey(), String(wpm));
            } catch (error) {
                // Continue if storage is unavailable.
            }

            return wpm;
        }

        return oldBest;
    }

    function displayPersonalBest() {
        if (bestWpmDisplay) {
            bestWpmDisplay.textContent = getPersonalBest();
        }
    }

    // ============================================
    // 14. SHOW RESULTS
    // ============================================

    function showResults() {
        const stats = calculateStats();

        const consistency = calculateConsistency();

        const bestWpm = updatePersonalBest(stats.netWpm);

        if (resultRawWpm) {
            resultRawWpm.textContent = stats.rawWpm;
        }

        if (resultNetWpm) {
            resultNetWpm.textContent = stats.netWpm;
        }

        if (resultAccuracy) {
            resultAccuracy.textContent =
                `${stats.accuracy}%`;
        }

        if (resultConsistency) {
            resultConsistency.textContent =
                `${consistency}%`;
        }

        if (correctCharsDisplay) {
            correctCharsDisplay.textContent =
                correctCharacters;
        }

        if (incorrectCharsDisplay) {
            incorrectCharsDisplay.textContent =
                incorrectCharacters;
        }

        if (extraCharsDisplay) {
            extraCharsDisplay.textContent =
                extraCharacters;
        }

        if (bestWpmDisplay) {
            bestWpmDisplay.textContent = bestWpm;
        }

        if (resultsSection) {
            resultsSection.hidden = false;
            resultsSection.classList.add("visible");
        }

        if (typingCard) {
            typingCard.classList.add("finished");
        }

        updateStatus("Test completed!");

        if (resultsSection) {
            resultsSection.scrollIntoView({
                behavior: "smooth",
                block: "nearest"
            });
        }
    }

    // ============================================
    // 15. FINISH TEST
    // ============================================

    function finishTest() {
        if (testFinished) return;

        testFinished = true;

        clearInterval(timerInterval);
        timerInterval = null;

        if (inputField) {
            inputField.disabled = true;
        }

        if (currentMode === "time" && timerDisplay) {
            timerDisplay.textContent = "00:00";
        }

        showResults();
    }

    // ============================================
    // 16. HANDLE TYPING
    // ============================================

    function handleInput() {
        if (testFinished || !inputField) return;

        if (!testStarted && inputField.value.length > 0) {
            startTimer();
        }

        extendTextIfNeeded();

        updateLetterDetails();

        playSound();

        if (
            currentMode === "words" &&
            inputField.value.length >= targetText.length
        ) {
            finishTest();
        }
    }

    // ============================================
    // 17. RESET TEST
    // ============================================

    function resetTest() {
        clearInterval(timerInterval);
        timerInterval = null;

        testStarted = false;
        testFinished = false;

        startTime = null;
        elapsedSeconds = 0;

        correctCharacters = 0;
        incorrectCharacters = 0;
        extraCharacters = 0;

        wpmHistory = [];

        if (inputField) {
            inputField.disabled = false;
            inputField.value = "";
        }

        if (resultsSection) {
            resultsSection.hidden = true;
            resultsSection.classList.remove("visible");
        }

        if (typingCard) {
            typingCard.classList.remove("finished");
        }

        if (timerDisplay) {
            timerDisplay.textContent =
                currentMode === "time"
                    ? formatTime(selectedTime)
                    : "00:00";
        }

        if (liveWpmDisplay) {
            liveWpmDisplay.textContent = "0";
        }

        if (liveAccuracyDisplay) {
            liveAccuracyDisplay.textContent = "100%";
        }

        updateStatus("Start typing to begin");

        targetText = generateText();

        renderText();

        displayPersonalBest();
    }

    // ============================================
    // 18. MODE SELECTION
    // ============================================

    function selectMode(mode, selectedButton = null) {
        if (mode !== "time" && mode !== "words") return;

        currentMode = mode;

        if (selectedButton) {
            updateButtonState(modeButtons, selectedButton);
        } else {
            modeButtons.forEach(button => {
                const buttonMode =
                    button.dataset.mode ||
                    button.textContent.trim().toLowerCase();

                button.classList.toggle(
                    "active",
                    buttonMode.includes(mode)
                );
            });
        }

        if (timeOptions) {
            timeOptions.hidden = mode !== "time";
        }

        if (wordOptions) {
            wordOptions.hidden = mode !== "words";
        }

        resetTest();
    }

    modeButtons.forEach(button => {
        button.addEventListener("click", () => {
            const mode =
                button.dataset.mode ||
                button.textContent.trim().toLowerCase();

            if (mode.includes("time")) {
                selectMode("time", button);
            } else if (mode.includes("word")) {
                selectMode("words", button);
            }
        });
    });

    // ============================================
    // 19. TIME OPTIONS
    // ============================================

    if (timeOptions) {
        const timeButtons = timeOptions.querySelectorAll("button");

        timeButtons.forEach(button => {
            button.addEventListener("click", () => {
                selectedTime = getSelectedNumber(button, 30);

                updateButtonState(timeButtons, button);

                if (currentMode !== "time") {
                    selectMode("time");
                } else {
                    resetTest();
                }
            });
        });
    }

    // ============================================
    // 20. WORD OPTIONS
    // ============================================

    if (wordOptions) {
        const wordButtons = wordOptions.querySelectorAll("button");

        wordButtons.forEach(button => {
            button.addEventListener("click", () => {
                selectedWordCount = getSelectedNumber(button, 25);

                updateButtonState(wordButtons, button);

                if (currentMode !== "words") {
                    selectMode("words");
                } else {
                    resetTest();
                }
            });
        });
    }

    // ============================================
    // 21. PUNCTUATION TOGGLE
    // ============================================

    if (punctuationButton) {
        punctuationButton.addEventListener("click", () => {
            punctuationEnabled = !punctuationEnabled;

            punctuationButton.classList.toggle(
                "active",
                punctuationEnabled
            );

            punctuationButton.setAttribute(
                "aria-pressed",
                String(punctuationEnabled)
            );

            resetTest();
        });
    }

    // ============================================
    // 22. NUMBERS TOGGLE
    // ============================================

    if (numbersButton) {
        numbersButton.addEventListener("click", () => {
            numbersEnabled = !numbersEnabled;

            numbersButton.classList.toggle(
                "active",
                numbersEnabled
            );

            numbersButton.setAttribute(
                "aria-pressed",
                String(numbersEnabled)
            );

            resetTest();
        });
    }

    // ============================================
    // 23. THEME SELECTOR
    // ============================================

    function applyTheme(theme) {
        const allowedThemes = [
            "serika",
            "dracula",
            "nord",
            "light"
        ];

        if (!allowedThemes.includes(theme)) {
            theme = "serika";
        }

        document.body.dataset.theme = theme;

        if (themeSelect) {
            themeSelect.value = theme;
        }

        try {
            localStorage.setItem("typemaster-theme", theme);
        } catch (error) {
            // Ignore storage errors.
        }
    }

    if (themeSelect) {
        themeSelect.addEventListener("change", () => {
            applyTheme(themeSelect.value);
        });
    }

    // ============================================
    // 24. SOUND TOGGLE
    // ============================================

    function updateSoundButton() {
        if (soundButton) {
            soundButton.classList.toggle(
                "active",
                soundEnabled
            );

            soundButton.setAttribute(
                "aria-pressed",
                String(soundEnabled)
            );
        }

        if (soundIcon) {
            soundIcon.textContent = soundEnabled ? "🔊" : "🔇";
        }
    }

    if (soundButton) {
        soundButton.addEventListener("click", () => {
            soundEnabled = !soundEnabled;
            updateSoundButton();
        });
    }

    // ============================================
    // 25. RESTART BUTTONS
    // ============================================

    if (restartButton) {
        restartButton.addEventListener("click", () => {
            resetTest();

            if (inputField) {
                inputField.focus();
            }
        });
    }

    if (resultRestartButton) {
        resultRestartButton.addEventListener("click", () => {
            resetTest();

            if (inputField) {
                inputField.focus();
            }
        });
    }

    // ============================================
    // 26. KEYBOARD SHORTCUTS
    // ============================================

    let tabPressed = false;
    let tabTimeout = null;

    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {
            event.preventDefault();

            resetTest();

            if (inputField) {
                inputField.focus();
            }

            return;
        }

        if (event.key === "Tab") {
            tabPressed = true;

            clearTimeout(tabTimeout);

            tabTimeout = setTimeout(() => {
                tabPressed = false;
            }, 1500);
        }

        if (event.key === "Enter" && tabPressed) {
            event.preventDefault();

            tabPressed = false;
            clearTimeout(tabTimeout);

            resetTest();

            if (inputField) {
                inputField.focus();
            }
        }
    });

    // ============================================
    // 27. INPUT FIELD SETTINGS
    // ============================================

    if (inputField) {
        inputField.addEventListener("input", handleInput);

        inputField.addEventListener("paste", event => {
            event.preventDefault();
        });

        inputField.addEventListener("keydown", event => {
            if (testFinished) {
                event.preventDefault();
            }
        });
    }

    // Clicking the typing area focuses the input.
    if (typingCard && inputField) {
        typingCard.addEventListener("click", () => {
            if (!testFinished) {
                inputField.focus();
            }
        });
    }

    // ============================================
    // 28. LOAD SAVED SETTINGS
    // ============================================

    function loadSavedSettings() {
        try {
            const savedTheme =
                localStorage.getItem("typemaster-theme");

            if (savedTheme) {
                applyTheme(savedTheme);
            }

        } catch (error) {
            applyTheme("serika");
        }
    }

    // ============================================
    // 29. INITIALIZE APPLICATION
    // ============================================

    loadSavedSettings();

    updateSoundButton();

    if (timeOptions) {
        const defaultTimeButton =
            Array.from(timeOptions.querySelectorAll("button"))
                .find(button => getSelectedNumber(button, 0) === selectedTime);

        if (defaultTimeButton) {
            defaultTimeButton.classList.add("active");
        }
    }

    if (wordOptions) {
        const defaultWordButton =
            Array.from(wordOptions.querySelectorAll("button"))
                .find(button => getSelectedNumber(button, 0) === selectedWordCount);

        if (defaultWordButton) {
            defaultWordButton.classList.add("active");
        }
    }

    modeButtons.forEach(button => {
        const mode =
            button.dataset.mode ||
            button.textContent.trim().toLowerCase();

        button.classList.toggle("active", mode.includes("time"));
    });

    if (timeOptions) timeOptions.hidden = false;
    if (wordOptions) wordOptions.hidden = true;

    resetTest();

    console.log("Type Master successfully initialized!");

});
