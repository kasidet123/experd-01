// Spaced Repetition Quiz App (Quizlet Style)
let audioElement = document.getElementById('audioElement');
let isAudioPlaying = false;

// DOM Elements
const questionCard = document.getElementById('questionCard');
const explanationCard = document.getElementById('explanationCard');
const resultsContainer = document.getElementById('resultsContainer');
const quizContainer = document.getElementById('quizContainer');

// Spaced Repetition State
let questionPool = []; // Questions still in the pool
let masteredQuestions = []; // Questions answered correctly 2 times
let questionProgress = {}; // Track correct count for each question
let totalQuestionsAnswered = 0;
let currentQuestion = null;
let lastAnswer = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initializeQuiz();
    loadNextQuestion();
});

// Initialize Quiz
function initializeQuiz() {
    // Add all questions to pool
    questionPool = quizData.map((q, index) => index);

    // Initialize progress tracking (each needs 2 correct answers)
    quizData.forEach((q, index) => {
        questionProgress[index] = {
            correctCount: 0,
            requiredCount: 2,
            totalAttempts: 0,
            wrongAttempts: 0
        };
    });

    // Shuffle initial pool
    shuffleArray(questionPool);
}

// Shuffle Array
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

// Load Next Question
function loadNextQuestion() {
    // Check if quiz is complete
    if (questionPool.length === 0) {
        showResults();
        return;
    }

    // Get random question from pool
    const randomIndex = Math.floor(Math.random() * questionPool.length);
    const questionIndex = questionPool[randomIndex];
    currentQuestion = questionIndex;

    const question = quizData[questionIndex];

    // Update question number and text
    document.getElementById('questionNum').textContent = question.id;
    document.getElementById('questionText').textContent = question.question;

    // Update progress
    const completed = masteredQuestions.length;
    const total = quizData.length;
    document.getElementById('currentQuestion').textContent = completed;
    document.getElementById('totalQuestions').textContent = total;

    // Clear and populate choices
    const choicesContainer = document.getElementById('choicesContainer');
    choicesContainer.innerHTML = '';

    question.choices.forEach((choice, i) => {
        const choiceDiv = document.createElement('div');
        choiceDiv.className = 'choice';
        choiceDiv.innerHTML = `
            <div class="choice-label">${String.fromCharCode(65 + i)}.</div>
            <div class="choice-text">${choice}</div>
        `;

        choiceDiv.addEventListener('click', () => selectAnswer(i, choiceDiv));
        choicesContainer.appendChild(choiceDiv);
    });

    // Show question card, hide explanation
    questionCard.classList.remove('hidden');
    explanationCard.classList.add('hidden');

    updateProgress();
}

// Select Answer
function selectAnswer(choiceIndex, choiceElement) {
    const question = quizData[currentQuestion];
    const isCorrect = choiceIndex === question.correctAnswer;

    // Remove previous selections
    document.querySelectorAll('.choice').forEach(choice => {
        choice.classList.remove('selected', 'correct', 'wrong');
    });

    // Mark selected choice
    choiceElement.classList.add('selected');

    // Store answer
    lastAnswer = {
        questionIndex: currentQuestion,
        choiceIndex: choiceIndex,
        isCorrect: isCorrect
    };

    // Update progress tracking
    questionProgress[currentQuestion].totalAttempts++;

    if (isCorrect) {
        questionProgress[currentQuestion].correctCount++;
    } else {
        questionProgress[currentQuestion].wrongAttempts++;
        // Reset correct count on wrong answer
        questionProgress[currentQuestion].correctCount = 0;
    }

    totalQuestionsAnswered++;

    // Wait a moment, then show explanation
    setTimeout(() => {
        showExplanation(isCorrect);
    }, 500);
}

// Show Explanation
function showExplanation(isCorrect) {
    const question = quizData[currentQuestion];

    // Update all choices to show correct/wrong
    const choices = document.querySelectorAll('.choice');
    choices.forEach((choice, i) => {
        if (i === question.correctAnswer) {
            choice.classList.add('correct');
        } else if (i === lastAnswer.choiceIndex && !isCorrect) {
            choice.classList.add('wrong');
        }
    });

    // Hide question card
    questionCard.classList.add('hidden');

    // Show explanation card
    explanationCard.classList.remove('hidden');

    // Set correct answer text
    const correctAnswerText = `${String.fromCharCode(65 + question.correctAnswer)}. ${question.choices[question.correctAnswer]}`;
    document.getElementById('correctAnswerText').textContent = correctAnswerText;

    // Set explanation
    document.getElementById('explanationText').textContent = question.explanation;

    // Load and setup audio
    setupAudio(question.audioFile);

    // Setup navigation buttons
    setupNavigationButtons(isCorrect);
}

// Setup Audio Player
function setupAudio(audioFile) {
    const audioPath = audioFile;
    audioElement.src = audioPath;

    // Reset audio controls
    const playBtn = document.getElementById('playBtn');
    const progressBar = document.getElementById('progressBar');
    const currentTimeEl = document.getElementById('currentTime');
    const durationEl = document.getElementById('duration');

    // Reset state
    isAudioPlaying = false;
    playBtn.innerHTML = `
        <svg class="icon" viewBox="0 0 24 24" fill="currentColor">
            <path d="M8 5v14l11-7z"/>
        </svg>
    `;

    // Remove old event listeners by cloning
    const newAudioElement = audioElement.cloneNode(true);
    audioElement.parentNode.replaceChild(newAudioElement, audioElement);
    audioElement = newAudioElement;
    document.getElementById('audioElement').src = audioPath;
    audioElement = document.getElementById('audioElement');

    // Load audio metadata
    audioElement.addEventListener('loadedmetadata', () => {
        durationEl.textContent = formatTime(audioElement.duration);
        // Preserve playback speed
        audioElement.playbackRate = currentSpeed;
    });

    // Update progress
    audioElement.addEventListener('timeupdate', () => {
        const progress = (audioElement.currentTime / audioElement.duration) * 100;
        progressBar.style.width = `${progress}%`;
        currentTimeEl.textContent = formatTime(audioElement.currentTime);
    });

    // Auto-play audio when explanation is shown
    setTimeout(() => {
        playAudio();
    }, 500);

    // Audio ended
    audioElement.addEventListener('ended', () => {
        isAudioPlaying = false;
        playBtn.innerHTML = `
            <svg class="icon" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z"/>
            </svg>
        `;
    });

    // Play/Pause button
    playBtn.onclick = () => {
        if (isAudioPlaying) {
            pauseAudio();
        } else {
            playAudio();
        }
    };

    // Timeline click
    const timeline = document.getElementById('timeline');
    timeline.onclick = (e) => {
        const rect = timeline.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const percentage = x / rect.width;
        audioElement.currentTime = percentage * audioElement.duration;
    };
}

// Play Audio
function playAudio() {
    // Ensure speed is preserved
    audioElement.playbackRate = currentSpeed;
    audioElement.play();
    isAudioPlaying = true;
    document.getElementById('playBtn').innerHTML = `
        <svg class="icon" viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z"/>
        </svg>
    `;
}

// Pause Audio
function pauseAudio() {
    audioElement.pause();
    isAudioPlaying = false;
    document.getElementById('playBtn').innerHTML = `
        <svg class="icon" viewBox="0 0 24 24" fill="currentColor">
            <path d="M8 5v14l11-7z"/>
        </svg>
    `;
}

// Format Time
function formatTime(seconds) {
    if (isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// Setup Navigation Buttons
function setupNavigationButtons(isCorrect) {
    const reviewBtn = document.getElementById('reviewBtn');
    const nextBtn = document.getElementById('nextBtn');

    // Update button text based on result
    if (isCorrect) {
        const progress = questionProgress[currentQuestion];
        if (progress.correctCount >= progress.requiredCount) {
            reviewBtn.textContent = `✅ ทำถูก ${progress.requiredCount}/${progress.requiredCount} ครั้ง - จบข้อนี้แล้ว!`;
        } else {
            reviewBtn.textContent = `✅ ทำถูก ${progress.correctCount}/${progress.requiredCount} ครั้ง - ต้องทำถูกอีก!`;
        }
    } else {
        reviewBtn.textContent = '❌ ทำผิด - จะวนกลับมาอีกครั้ง';
    }

    // Review button - reload current question
    reviewBtn.onclick = () => {
        // Reset audio
        audioElement.pause();
        audioElement.currentTime = 0;

        // Reload same question (don't remove from pool)
        loadNextQuestion();
    };

    // Next button
    nextBtn.textContent = 'ข้อถัดไป →';
    nextBtn.onclick = () => {
        // Stop audio
        audioElement.pause();
        audioElement.currentTime = 0;

        // Check if question is mastered
        const progress = questionProgress[currentQuestion];
        if (progress.correctCount >= progress.requiredCount) {
            // Remove from pool, add to mastered
            const poolIndex = questionPool.indexOf(currentQuestion);
            if (poolIndex > -1) {
                questionPool.splice(poolIndex, 1);
                masteredQuestions.push(currentQuestion);
            }
        } else {
            // Keep in pool - will appear again randomly
            // If wrong, it stays in pool and will appear again
        }

        // Load next question
        loadNextQuestion();

        // Scroll to top
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };
}

// Update Progress Bar
function updateProgress() {
    const completed = masteredQuestions.length;
    const total = quizData.length;
    const progress = (completed / total) * 100;
    document.getElementById('progressFill').style.width = `${progress}%`;
}

// Show Results
function showResults() {
    quizContainer.classList.add('hidden');
    resultsContainer.classList.remove('hidden');

    // Calculate statistics
    const totalQuestions = quizData.length;
    const totalCorrect = masteredQuestions.length;

    let totalWrong = 0;
    Object.values(questionProgress).forEach(progress => {
        totalWrong += progress.wrongAttempts;
    });

    const percentage = Math.round((totalCorrect / totalQuestions) * 100);

    // Update results display
    document.getElementById('scoreNum').textContent = totalCorrect;
    document.getElementById('scorePercentage').textContent = `${percentage}%`;
    document.getElementById('correctCount').textContent = totalQuestionsAnswered;
    document.getElementById('wrongCount').textContent = totalWrong;

    // Update labels
    document.querySelector('.results-subtitle').textContent = `คุณทำข้อสอบจนครบทุกข้อ (แต่ละข้อถูก 2 ครั้ง)`;
    document.querySelectorAll('.stat-label')[0].textContent = 'ตอบทั้งหมด';
    document.querySelectorAll('.stat-label')[1].textContent = 'ตอบผิด';

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Volume Control
document.getElementById('volumeBtn').onclick = () => {
    if (audioElement.muted) {
        audioElement.muted = false;
        document.getElementById('volumeBtn').innerHTML = `
            <svg class="icon" viewBox="0 0 24 24" fill="currentColor">
                <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/>
            </svg>
        `;
    } else {
        audioElement.muted = true;
        document.getElementById('volumeBtn').innerHTML = `
            <svg class="icon" viewBox="0 0 24 24" fill="currentColor">
                <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>
            </svg>
        `;
    }
};

// Speed Control
let currentSpeed = 1;

document.getElementById('speedBtn').onclick = () => {
    const speedMenu = document.getElementById('speedMenu');
    speedMenu.classList.toggle('hidden');
};

// Speed option click handlers
document.querySelectorAll('.speed-option').forEach(option => {
    option.addEventListener('click', () => {
        const speed = parseFloat(option.dataset.speed);

        // Update audio playback rate
        audioElement.playbackRate = speed;
        currentSpeed = speed;

        // Update button text
        document.getElementById('speedBtn').textContent = `${speed}x`;

        // Update active state
        document.querySelectorAll('.speed-option').forEach(opt => {
            opt.classList.remove('active');
        });
        option.classList.add('active');

        // Hide menu
        document.getElementById('speedMenu').classList.add('hidden');
    });
});

// Close speed menu when clicking outside
document.addEventListener('click', (e) => {
    const speedBtn = document.getElementById('speedBtn');
    const speedMenu = document.getElementById('speedMenu');

    if (speedBtn && speedMenu && !speedBtn.contains(e.target) && !speedMenu.contains(e.target)) {
        speedMenu.classList.add('hidden');
    }
});
