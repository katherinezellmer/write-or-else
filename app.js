// --- State ---
let topics = JSON.parse(localStorage.getItem('writeOrElse_topics') || '[]');
let timerInterval = null;
let secondsLeft = 25 * 60;
let yellTimeout = null;
let yellLevel = 0;
let lastKeyTime = 0;
let yellMessages = [
  "Hey... you stopped writing.",
  "WRITE! KEEP GOING!",
  "DON'T YOU DARE STOP!",
  "WRITE WRITE WRITE WRITE WRITE",
  "YOUR BLOG WON'T WRITE ITSELF!",
  "FINGERS ON KEYBOARD. NOW.",
  "I SAID WRITE!!!",
  "ARE YOU SERIOUS RIGHT NOW?!",
  "THE WORDS. TYPE THEM.",
  "NO BREAKS. ONLY WORDS.",
];
let greatAuthors = [
  "Toni Morrison", "Ernest Hemingway", "Virginia Woolf", "James Baldwin",
  "Maya Angelou", "Gabriel García Márquez", "Jane Austen", "Leo Tolstoy",
  "Zora Neale Hurston", "Franz Kafka", "Sylvia Plath", "Kurt Vonnegut",
  "Chimamanda Ngozi Adichie", "Fyodor Dostoevsky", "Joan Didion",
  "Haruki Murakami", "Ursula K. Le Guin", "George Orwell", "Octavia Butler",
  "Ray Bradbury", "Margaret Atwood", "Stephen King", "Isabel Allende",
  "Neil Gaiman", "Zadie Smith", "Jorge Luis Borges",
];

// --- DOM ---
const views = {
  home: document.getElementById('view-home'),
  custom: document.getElementById('view-custom'),
  topics: document.getElementById('view-topics'),
  write: document.getElementById('view-write'),
  done: document.getElementById('view-done'),
};

const els = {
  btnRandom: document.getElementById('btn-random'),
  btnCustom: document.getElementById('btn-custom'),
  btnManageTopics: document.getElementById('btn-manage-topics'),
  customTopicInput: document.getElementById('custom-topic-input'),
  btnStartCustom: document.getElementById('btn-start-custom'),
  btnBackCustom: document.getElementById('btn-back-custom'),
  newTopicInput: document.getElementById('new-topic-input'),
  btnAddTopic: document.getElementById('btn-add-topic'),
  topicsList: document.getElementById('topics-list'),
  topicsEmpty: document.getElementById('topics-empty'),
  btnBackTopics: document.getElementById('btn-back-topics'),
  timer: document.getElementById('timer'),
  topicDisplay: document.getElementById('topic-display'),
  yellBanner: document.getElementById('yell-banner'),
  editor: document.getElementById('editor'),
  wordCount: document.getElementById('word-count'),
  btnFinish: document.getElementById('btn-finish'),
  doneHeading: document.getElementById('done-heading'),
  doneStats: document.getElementById('done-stats'),
  doneText: document.getElementById('done-text'),
  quitConfirm: document.getElementById('quit-confirm'),
  quitShame: document.getElementById('quit-shame'),
  btnKeepWriting: document.getElementById('btn-keep-writing'),
  btnReallyQuit: document.getElementById('btn-really-quit'),
  btnCopy: document.getElementById('btn-copy'),
  btnEmail: document.getElementById('btn-email'),
  btnHome: document.getElementById('btn-home'),
};

// --- Navigation ---
function showView(name) {
  Object.values(views).forEach(v => v.classList.remove('active'));
  views[name].classList.add('active');
}

// --- Topics ---
function saveTopics() {
  localStorage.setItem('writeOrElse_topics', JSON.stringify(topics));
}

function renderTopics() {
  els.topicsList.innerHTML = '';
  els.topicsEmpty.style.display = topics.length === 0 ? 'block' : 'none';
  topics.forEach((topic, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<span>${escapeHtml(topic)}</span><button title="Remove">&times;</button>`;
    li.querySelector('button').addEventListener('click', () => {
      topics.splice(i, 1);
      saveTopics();
      renderTopics();
    });
    els.topicsList.appendChild(li);
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// --- Timer ---
function formatTime(secs) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function startTimer() {
  secondsLeft = 25 * 60;
  els.timer.textContent = formatTime(secondsLeft);
  els.timer.className = '';

  timerInterval = setInterval(() => {
    secondsLeft--;
    els.timer.textContent = formatTime(secondsLeft);

    if (secondsLeft <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      els.timer.textContent = "0:00 - TIME!";
      els.timer.classList.add('done');
    } else if (secondsLeft <= 60) {
      els.timer.className = 'critical';
    } else if (secondsLeft <= 5 * 60) {
      els.timer.className = 'warning';
    }
  }, 1000);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

// --- Yelling ---
const IDLE_THRESHOLD_MS = 5000; // 5 seconds of no typing
const ESCALATION_MS = 4000;    // escalate every 4 seconds after that

function startYellWatcher() {
  lastKeyTime = Date.now();
  yellLevel = 0;
  hideYell();
  scheduleYellCheck();
}

function scheduleYellCheck() {
  yellTimeout = setTimeout(() => {
    const idle = Date.now() - lastKeyTime;
    if (idle >= IDLE_THRESHOLD_MS) {
      yellLevel = Math.min(3, 1 + Math.floor((idle - IDLE_THRESHOLD_MS) / ESCALATION_MS));
      showYell(yellLevel);
    } else {
      yellLevel = 0;
      hideYell();
    }
    scheduleYellCheck();
  }, 500);
}

function showYell(level) {
  const msg = yellMessages[Math.floor(Math.random() * yellMessages.length)];
  els.yellBanner.textContent = msg;
  els.yellBanner.className = `level-${level}`;
  views.write.classList.add('yelling');

  if (level >= 3) {
    speak(msg);
  }
}

function hideYell() {
  els.yellBanner.className = 'hidden';
  views.write.classList.remove('yelling');
}

function stopYellWatcher() {
  if (yellTimeout) {
    clearTimeout(yellTimeout);
    yellTimeout = null;
  }
  hideYell();
}

// --- Speech (for maximum yelling) ---
let lastSpokeAt = 0;
function speak(text) {
  if (!window.speechSynthesis) return;
  const now = Date.now();
  if (now - lastSpokeAt < 3000) return; // don't spam
  lastSpokeAt = now;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1.1;
  utterance.pitch = 1.3;
  utterance.volume = 1;
  window.speechSynthesis.speak(utterance);
}

// --- Word Count ---
function updateWordCount() {
  const text = els.editor.value.trim();
  const count = text === '' ? 0 : text.split(/\s+/).length;
  els.wordCount.textContent = `${count} word${count !== 1 ? 's' : ''}`;
  return count;
}

// --- Writing Session ---
function startWriting(topic) {
  els.topicDisplay.textContent = topic;
  els.editor.value = '';
  updateWordCount();
  showView('write');
  els.editor.focus();
  startTimer();
  startYellWatcher();
}

function finishWriting() {
  stopTimer();
  stopYellWatcher();
  if (window.speechSynthesis) window.speechSynthesis.cancel();

  const wordCount = updateWordCount();
  const elapsed = (25 * 60) - secondsLeft;
  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;

  els.doneHeading.textContent = secondsLeft <= 0 ? 'Time\'s up! Nice work!' : 'Nice work!';
  els.doneStats.textContent = `You wrote ${wordCount} words in ${mins}m ${secs}s.`;
  els.doneText.textContent = els.editor.value;

  showView('done');
}

// --- Event Listeners ---

// Home
els.btnRandom.addEventListener('click', () => {
  if (topics.length === 0) {
    alert('You have no topics yet! Add some topics first.');
    showView('topics');
    renderTopics();
    return;
  }
  const topic = topics[Math.floor(Math.random() * topics.length)];
  startWriting(topic);
});

els.btnCustom.addEventListener('click', () => {
  els.customTopicInput.value = '';
  showView('custom');
  els.customTopicInput.focus();
});

els.btnManageTopics.addEventListener('click', () => {
  showView('topics');
  renderTopics();
});

// Custom topic
els.btnStartCustom.addEventListener('click', () => {
  const topic = els.customTopicInput.value.trim();
  if (!topic) {
    els.customTopicInput.focus();
    return;
  }
  startWriting(topic);
});

els.customTopicInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') els.btnStartCustom.click();
});

els.btnBackCustom.addEventListener('click', () => showView('home'));

// Topics management
els.btnAddTopic.addEventListener('click', () => {
  const topic = els.newTopicInput.value.trim();
  if (!topic) return;
  topics.push(topic);
  saveTopics();
  els.newTopicInput.value = '';
  renderTopics();
  els.newTopicInput.focus();
});

els.newTopicInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') els.btnAddTopic.click();
});

els.btnBackTopics.addEventListener('click', () => showView('home'));

// Writing
els.editor.addEventListener('input', () => {
  lastKeyTime = Date.now();
  yellLevel = 0;
  hideYell();
  updateWordCount();
});

els.editor.addEventListener('keydown', () => {
  lastKeyTime = Date.now();
});

els.btnFinish.addEventListener('click', () => {
  if (els.editor.value.trim().length === 0) return;
  if (secondsLeft > 0) {
    const author = greatAuthors[Math.floor(Math.random() * greatAuthors.length)];
    els.quitShame.textContent = `Do you think ${author} would have quit before finishing?`;
    els.quitConfirm.classList.remove('hidden');
    els.editor.disabled = true;
  } else {
    finishWriting();
  }
});

els.btnKeepWriting.addEventListener('click', () => {
  els.quitConfirm.classList.add('hidden');
  els.editor.disabled = false;
  els.editor.focus();
  lastKeyTime = Date.now();
});

els.btnReallyQuit.addEventListener('click', () => {
  els.quitConfirm.classList.add('hidden');
  els.editor.disabled = false;
  finishWriting();
});

// Done
els.btnCopy.addEventListener('click', () => {
  navigator.clipboard.writeText(els.editor.value).then(() => {
    els.btnCopy.textContent = 'Copied!';
    setTimeout(() => { els.btnCopy.textContent = 'Copy to clipboard'; }, 2000);
  });
});

els.btnEmail.addEventListener('click', () => {
  const topic = els.topicDisplay.textContent;
  const subject = encodeURIComponent(`Draft: ${topic}`);
  const body = encodeURIComponent(els.editor.value);
  window.location.href = `mailto:?subject=${subject}&body=${body}`;
});

els.btnHome.addEventListener('click', () => showView('home'));

// Warn before leaving writing view
window.addEventListener('beforeunload', (e) => {
  if (views.write.classList.contains('active') && els.editor.value.trim()) {
    e.preventDefault();
  }
});
