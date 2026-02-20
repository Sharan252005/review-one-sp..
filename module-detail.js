// Module Detail Page JavaScript

// Timer variables
let studyTimer = null;
let breakTimer = null;
let studyStartTime = null;
let studyElapsedTime = 0;
let breakElapsedTime = 0;
let isBreakActive = false;
let isPaused = false;
let currentModuleIndex = null;
let currentModulePlan = null;
let selectedMaterials = [];

window.addEventListener('DOMContentLoaded', function() {
  if(localStorage.getItem('isLoggedIn') !== 'true') {
    window.location.href = 'index.html';
    return;
  }

  // Get current module
  currentModuleIndex = parseInt(localStorage.getItem('currentModuleIndex') || '0');
  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  
  if(!plans[currentModuleIndex]) {
    window.location.href = 'modules.html';
    return;
  }

  currentModulePlan = plans[currentModuleIndex];

  // Display user name
  const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
  if(currentUser.name) {
    document.getElementById('userName').textContent = `Welcome, ${currentUser.name}!`;
  }

  // Set module details
  initializeModule();

  // File upload handling
  document.getElementById('materialUpload').addEventListener('change', function(e) {
    handleMaterialFileSelect(e.target.files);
  });

  // Chatbot input
  document.getElementById('moduleChatInput').addEventListener('keypress', function(e) {
    if(e.key === 'Enter') {
      sendModuleChatMessage();
    }
  });

  // Load module materials
  loadModuleMaterials();

  // Load marks data
  loadMarksData();
  
  // Initialize quiz button as hidden
  const quizBtn = document.getElementById('quizFromMaterialBtn');
  if(quizBtn) {
    quizBtn.style.display = 'none';
  }

  // Update timer display
  setInterval(updateTimerDisplay, 1000);
});

function initializeModule() {
  document.getElementById('moduleName').textContent = currentModulePlan.subjectName;
  
  const startDate = new Date(currentModulePlan.startDate);
  const examDate = currentModulePlan.examDate ? new Date(currentModulePlan.examDate) : null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  // Calculate progress
  const totalDays = currentModulePlan.days || 1;
  let progress = 0;
  
  if(today >= startDate) {
    const daysElapsed = Math.floor((today - startDate) / (1000 * 60 * 60 * 24));
    progress = Math.min(100, (daysElapsed / totalDays) * 100);
  }

  // Update info cards
  document.getElementById('infoStartDate').textContent = startDate.toLocaleDateString();
  document.getElementById('infoExamDate').textContent = examDate ? examDate.toLocaleDateString() : 'Not Set';
  document.getElementById('infoHours').textContent = currentModulePlan.hours + ' hours';
  document.getElementById('infoProgress').textContent = Math.round(progress) + '%';

  // Update subtitle
  const daysRemaining = Math.max(0, totalDays - Math.floor((today - startDate) / (1000 * 60 * 60 * 24)));
  document.getElementById('moduleSubtitle').textContent = `${daysRemaining} days remaining • ${currentModulePlan.hours} hours per day`;
}

function switchTab(tabName) {
  // Hide all tabs
  document.querySelectorAll('.tab-content').forEach(tab => {
    tab.classList.remove('active');
  });

  // Deactivate all buttons
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.remove('active');
  });

  // Show selected tab
  document.getElementById(tabName + '-tab').classList.add('active');

  // Activate button
  event.target.classList.add('active');

  // Initialize chart if analysis tab
  if(tabName === 'analysis') {
    initializeProgressChart();
  }
  
  // Load marks if marks tab
  if(tabName === 'marks') {
    loadMarksData();
  }
}

function initializeProgressChart() {
  const ctx = document.getElementById('progressChart');
  if(!ctx) return;

  // Sample data - can be customized
  const startDate = new Date(currentModulePlan.startDate);
  const totalDays = currentModulePlan.days || 1;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let daysElapsed = Math.floor((today - startDate) / (1000 * 60 * 60 * 24));
  daysElapsed = Math.max(0, Math.min(daysElapsed + 1, totalDays));

  const labels = [];
  const data = [];
  
  for(let i = 0; i < daysElapsed; i++) {
    labels.push(`Day ${i + 1}`);
    data.push(Math.round((i / totalDays) * 100));
  }

  new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Study Progress (%)',
        data: data,
        borderColor: '#667eea',
        backgroundColor: 'rgba(102, 126, 234, 0.1)',
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointRadius: 5,
        pointBackgroundColor: '#667eea',
        pointBorderColor: '#fff',
        pointBorderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          display: true,
          labels: {
            color: '#666',
            font: { size: 14 }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          max: 100,
          ticks: {
            callback: function(value) {
              return value + '%';
            }
          }
        }
      }
    }
  });
}

function handleMaterialFileSelect(files) {
  const fileList = document.getElementById('materialFileList');
  const uploadBtn = document.getElementById('materialUploadBtn');
  
  fileList.innerHTML = '';
  selectedMaterials = Array.from(files);

  selectedMaterials.forEach((file, index) => {
    const div = document.createElement('div');
    div.className = 'file-list-item';
    div.innerHTML = `
      <div>
        <div class="file-list-item-name">${file.name}</div>
        <div class="file-list-item-size">${(file.size / 1024 / 1024).toFixed(2)} MB</div>
      </div>
      <button onclick="removeFile(${index})" style="background: #ff6b6b; color: white; border: none; padding: 5px 10px; border-radius: 4px; cursor: pointer;">Remove</button>
    `;
    fileList.appendChild(div);
  });

  if(selectedMaterials.length > 0) {
    uploadBtn.classList.remove('hidden');
  } else {
    uploadBtn.classList.add('hidden');
  }
}

function removeFile(index) {
  selectedMaterials.splice(index, 1);
  document.getElementById('materialUpload').value = '';
  handleMaterialFileSelect(selectedMaterials);
}

function uploadMaterials() {
  if(selectedMaterials.length === 0) {
    alert('Please select files to upload');
    return;
  }

  // Get existing materials
  let materials = JSON.parse(localStorage.getItem(`materials_${currentModuleIndex}`) || '[]');

  selectedMaterials.forEach((file) => {
    const reader = new FileReader();
    reader.onload = function(e) {
      materials.push({
        name: file.name,
        type: file.type,
        size: file.size,
        data: e.target.result,
        uploadDate: new Date().toISOString(),
        isRead: false
      });

      localStorage.setItem(`materials_${currentModuleIndex}`, JSON.stringify(materials));
    };
    reader.readAsArrayBuffer(file);
  });

  alert('Materials uploaded successfully!');
  document.getElementById('materialUpload').value = '';
  selectedMaterials = [];
  document.getElementById('materialFileList').innerHTML = '';
  document.getElementById('materialUploadBtn').classList.add('hidden');

  // Reload materials display
  setTimeout(() => loadModuleMaterials(), 500);
}

function loadModuleMaterials() {
  const materials = JSON.parse(localStorage.getItem(`materials_${currentModuleIndex}`) || '[]');
  const container = document.getElementById('materialsContainer');

  if(materials.length === 0) {
    container.innerHTML = '<p style="color: #999; text-align: center; padding: 30px;">No materials uploaded yet. Upload some study materials to get started!</p>';
    return;
  }

  container.innerHTML = '';

  materials.forEach((material, index) => {
    const extension = material.name.split('.').pop().toUpperCase();
    let icon = '📄';
    
    if(material.type.includes('pdf')) icon = '📕';
    else if(material.type.includes('image')) icon = '🖼️';
    else if(material.type.includes('video')) icon = '🎥';
    else if(material.type.includes('text')) icon = '📝';

    const div = document.createElement('div');
    div.className = 'material-item';
    div.innerHTML = `
      <div class="material-icon">${icon}</div>
      <div class="material-name">${material.name}</div>
      <div class="material-meta">
        <span>${(material.size / 1024).toFixed(0)} KB</span>
        <span>${new Date(material.uploadDate).toLocaleDateString()}</span>
      </div>
      <div class="material-status">${material.isRead ? '✅ Read' : '⏳ Not Read'}</div>
    `;
    div.style.cursor = 'pointer';
    div.onclick = () => viewMaterial(index, material);
    container.appendChild(div);
  });
}

// ==================== MATERIAL VIEWER FUNCTIONS ====================
let currentViewingMaterial = null;
let currentPdfDoc = null;
let currentPageNum = 1;
let currentPageRendering = false;
let pageNumPending = null;

function viewMaterial(index, material) {
  currentViewingMaterial = { index, material };
  document.getElementById('viewerMaterialName').textContent = material.name;
  
  const modal = document.getElementById('studyViewerModal');
  const viewerContent = document.getElementById('studyViewerContent');
  
  const extension = material.name.split('.').pop().toLowerCase();

  if(extension === 'pdf') {
    viewPDF(material);
  } else if(['txt', 'md', 'text'].includes(extension)) {
    viewTextFile(material);
  } else if(['jpg', 'jpeg', 'png', 'gif', 'bmp'].includes(extension)) {
    viewImage(material);
  } else {
    viewerContent.innerHTML = `<p style="text-align: center; padding: 50px; color: #999;">
      Cannot display file type: ${extension.toUpperCase()}<br>
      <small>Supported: PDF, TXT, Images, MD</small>
    </p>`;
  }
  
  modal.style.display = 'block';
}

function viewPDF(material) {
  const viewerContent = document.getElementById('studyViewerContent');
  viewerContent.innerHTML = '<canvas id="pdfCanvas" style="max-width: 100%;"></canvas>';
  
  const binaryData = new Uint8Array(material.data);
  
  // Set up PDF.js worker
  if(typeof pdfjsLib !== 'undefined') {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    
    pdfjsLib.getDocument(binaryData).promise.then(pdf => {
      currentPdfDoc = pdf;
      currentPageNum = 1;
      renderPDFPage(1);
      updatePDFPageInfo();
      document.getElementById('quizFromMaterialBtn').style.display = 'block';
    }).catch(err => {
      viewerContent.innerHTML = '<p style="color: red;">Error loading PDF: ' + err.message + '</p>';
    });
  } else {
    viewerContent.innerHTML = '<p style="color: orange;">PDF library not loaded. Please refresh the page.</p>';
  }
}

function renderPDFPage(pageNum) {
  if(currentPageRendering) {
    pageNumPending = pageNum;
    return;
  }
  currentPageRendering = true;

  currentPdfDoc.getPage(pageNum).then(page => {
    const viewport = page.getViewport({ scale: 1.5 });
    const canvas = document.getElementById('pdfCanvas');
    const context = canvas.getContext('2d');
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    const renderContext = {
      canvasContext: context,
      viewport: viewport
    };

    page.render(renderContext).promise.then(() => {
      currentPageRendering = false;
      if(pageNumPending !== null) {
        renderPDFPage(pageNumPending);
        pageNumPending = null;
      }
      updatePDFPageInfo();
    });
  });
}

function updatePDFPageInfo() {
  document.getElementById('viewerPageInfo').textContent = `Page ${currentPageNum} of ${currentPdfDoc.numPages}`;
  document.getElementById('viewerProgressPercent').textContent = 
    `${Math.round((currentPageNum / currentPdfDoc.numPages) * 100)}% Complete`;
  
  document.getElementById('pageProgressFill').style.width = 
    `${(currentPageNum / currentPdfDoc.numPages) * 100}%`;
}

function previousPage() {
  if(currentPageNum <= 1 || !currentPdfDoc) return;
  currentPageNum--;
  renderPDFPage(currentPageNum);
}

function nextPage() {
  if(!currentPdfDoc || currentPageNum >= currentPdfDoc.numPages) return;
  currentPageNum++;
  renderPDFPage(currentPageNum);
}

function goToPage(pageNum) {
  if(!currentPdfDoc) return;
  pageNum = parseInt(pageNum);
  if(pageNum >= 1 && pageNum <= currentPdfDoc.numPages) {
    currentPageNum = pageNum;
    renderPDFPage(currentPageNum);
  }
}

function viewTextFile(material) {
  const viewerContent = document.getElementById('studyViewerContent');
  
  try {
    let text;
    if(material.data instanceof ArrayBuffer) {
      text = new TextDecoder().decode(new Uint8Array(material.data));
    } else if(typeof material.data === 'string') {
      text = material.data;
    } else {
      text = String(material.data);
    }
    
    viewerContent.innerHTML = `
      <div style="background: #f9f9f9; padding: 20px; border-radius: 8px; font-family: 'Courier New', monospace; white-space: pre-wrap; word-wrap: break-word; max-height: 600px; overflow-y: auto; line-height: 1.6; color: #333;">
        ${text.replace(/</g, '&lt;').replace(/>/g, '&gt;')}
      </div>
    `;
  } catch(err) {
    viewerContent.innerHTML = `<p style="color: red;">Error reading text file: ${err.message}</p>`;
  }
  
  document.getElementById('viewerPageInfo').textContent = 'Text File';
  document.getElementById('viewerProgressPercent').textContent = '100% Complete';
  document.getElementById('pageProgressFill').style.width = '100%';
  document.getElementById('quizFromMaterialBtn').style.display = 'block';
}

function viewImage(material) {
  const viewerContent = document.getElementById('studyViewerContent');
  const blob = new Blob([new Uint8Array(material.data)], { type: material.type });
  const url = URL.createObjectURL(blob);
  
  viewerContent.innerHTML = `
    <img src="${url}" style="max-width: 100%; max-height: 600px; border-radius: 8px;">
  `;
  
  document.getElementById('viewerPageInfo').textContent = 'Image File';
  document.getElementById('viewerProgressPercent').textContent = '100% Complete';
  document.getElementById('pageProgressFill').style.width = '100%';
  document.getElementById('quizFromMaterialBtn').style.display = 'block';
}

function markPageRead() {
  if(!currentViewingMaterial) return;
  
  const materials = JSON.parse(localStorage.getItem(`materials_${currentModuleIndex}`) || '[]');
  if(materials[currentViewingMaterial.index]) {
    materials[currentViewingMaterial.index].isRead = true;
    localStorage.setItem(`materials_${currentModuleIndex}`, JSON.stringify(materials));
    loadModuleMaterials();
    alert('✅ Marked as read!');
  }
}

function markAllRead() {
  const materials = JSON.parse(localStorage.getItem(`materials_${currentModuleIndex}`) || '[]');
  materials.forEach(m => m.isRead = true);
  localStorage.setItem(`materials_${currentModuleIndex}`, JSON.stringify(materials));
  loadModuleMaterials();
  alert('✅ All materials marked as read!');
}

// ==================== QUIZ FUNCTIONS ====================
let currentQuiz = null;
let quizAnswers = [];
let currentMaterialForQuiz = null;

function startQuizFromMaterial() {
  if(!currentViewingMaterial) return;
  currentMaterialForQuiz = currentViewingMaterial.material;
  generateAndStartQuiz();
}

function generateAndStartQuiz() {
  // Generate quiz based on material or automatically
  const quizQuestions = generateQuizQuestions();
  
  currentQuiz = {
    subject: currentModulePlan.subjectName,
    material: currentMaterialForQuiz ? currentMaterialForQuiz.name : 'General Knowledge',
    questions: quizQuestions,
    timeStarted: new Date(),
    totalTime: quizQuestions.length * 120 // 2 minutes per question
  };
  
  quizAnswers = new Array(quizQuestions.length).fill(null);
  
  displayQuizModal();
  closeStudyViewer();
}

function generateQuizQuestions() {
  const topics = [
    { text: 'What is the primary goal of this topic?', options: ['Learning', 'Understanding', 'Mastery', 'All of above'] },
    { text: 'Which of the following is most important?', options: ['Concept A', 'Concept B', 'Concept C', 'All equally'] },
    { text: 'How would you apply this in real-world?', options: ['Method 1', 'Method 2', 'Method 3', 'Multiple ways'] },
    { text: 'What is the key difference?', options: ['Option A', 'Option B', 'Option C', 'No difference'] },
    { text: 'Which statement is correct?', options: ['Statement A', 'Statement B', 'Statement C', 'None are correct'] }
  ];
  
  return topics;
}

function displayQuizModal() {
  const modal = document.getElementById('quizModal');
  const quizContent = document.getElementById('quizContent');
  
  document.getElementById('quizSubjectName').textContent = 
    `Quiz on ${currentQuiz.subject} - ${currentQuiz.material}`;
  
  quizContent.innerHTML = '';
  
  currentQuiz.questions.forEach((question, index) => {
    const questionDiv = document.createElement('div');
    questionDiv.className = `quiz-question ${index === 0 ? 'active' : 'hidden'}`;
    questionDiv.id = `question-${index}`;
    
    questionDiv.innerHTML = `
      <div class="question-number">Question ${index + 1} of ${currentQuiz.questions.length}</div>
      <div class="question-text">${question.text}</div>
      <div class="question-options">
        ${question.options.map((option, optIdx) => `
          <label class="option-label">
            <input type="radio" name="question-${index}" value="${optIdx}" 
              ${quizAnswers[index] === optIdx ? 'checked' : ''}
              onchange="selectAnswer(${index}, ${optIdx})">
            <span class="option-text">${option}</span>
          </label>
        `).join('')}
      </div>
      <div class="question-navigation">
        <button onclick="previousQuestion(${index})" class="nav-btn" ${index === 0 ? 'disabled' : ''}>← Previous</button>
        <button onclick="nextQuestion(${index})" class="nav-btn" ${index === currentQuiz.questions.length - 1 ? 'style=display:none;' : ''}>Next →</button>
      </div>
    `;
    
    quizContent.appendChild(questionDiv);
  });
  
  updateQuizProgress();
  modal.style.display = 'block';
}

function updateQuizProgress() {
  const answered = quizAnswers.filter(a => a !== null).length;
  const total = currentQuiz.questions.length;
  document.getElementById('quizProgressText').textContent = `Answered: ${answered} of ${total}`;
  document.getElementById('quizProgressFill').style.width = `${(answered / total) * 100}%`;
}

function selectAnswer(questionIndex, optionIndex) {
  quizAnswers[questionIndex] = optionIndex;
  updateQuizProgress();
}

function previousQuestion(currentIndex) {
  if(currentIndex <= 0) return;
  
  document.getElementById(`question-${currentIndex}`).classList.remove('active');
  document.getElementById(`question-${currentIndex}`).classList.add('hidden');
  document.getElementById(`question-${currentIndex - 1}`).classList.add('active');
  document.getElementById(`question-${currentIndex - 1}`).classList.remove('hidden');
}

function nextQuestion(currentIndex) {
  if(currentIndex >= currentQuiz.questions.length - 1) return;
  
  document.getElementById(`question-${currentIndex}`).classList.remove('active');
  document.getElementById(`question-${currentIndex}`).classList.add('hidden');
  document.getElementById(`question-${currentIndex + 1}`).classList.add('active');
  document.getElementById(`question-${currentIndex + 1}`).classList.remove('hidden');
}

function submitQuiz() {
  if(quizAnswers.filter(a => a !== null).length === 0) {
    alert('Please answer at least one question before submitting!');
    return;
  }
  
  const score = calculateQuizScore();
  saveQuizResult(score);
  displayQuizResults(score);
  closeQuizModal();
}

function calculateQuizScore() {
  const correctAnswers = [3, 3, 2, 0, 1]; // Define correct answers for sample quiz
  let correct = 0;
  
  quizAnswers.forEach((answer, index) => {
    if(answer === correctAnswers[index]) {
      correct++;
    }
  });
  
  return Math.round((correct / currentQuiz.questions.length) * 100);
}

function saveQuizResult(score) {
  let quizResults = JSON.parse(localStorage.getItem(`quizResults_${currentModuleIndex}`) || '[]');
  
  quizResults.push({
    date: new Date().toISOString(),
    subject: currentQuiz.subject,
    score: score,
    totalQuestions: currentQuiz.questions.length,
    material: currentQuiz.material,
    points: Math.round(score / 20) // 5 points max per quiz
  });
  
  localStorage.setItem(`quizResults_${currentModuleIndex}`, JSON.stringify(quizResults));
  loadMarksData();
}

function displayQuizResults(score) {
  const modal = document.getElementById('quizResultsModal');
  const message = score >= 80 ? '🌟 Excellent!' : score >= 60 ? '👍 Good Job!' : '💪 Keep Practicing!';
  
  document.getElementById('scorePercentage').textContent = score + '%';
  document.getElementById('scoreMessage').textContent = message;
  document.getElementById('scoreStats').textContent = 
    `You scored ${score}% on ${currentQuiz.questions.length} questions`;
  
  let resultsHTML = '<div class="results-list">';
  quizAnswers.forEach((answer, index) => {
    const isCorrect = answer === calculateCorrectAnswerForQuestion(index);
    resultsHTML += `
      <div class="result-item ${isCorrect ? 'correct' : 'incorrect'}">
        <div class="result-question">
          <span class="result-icon">${isCorrect ? '✅' : '❌'}</span>
          ${currentQuiz.questions[index].text}
        </div>
        <div class="result-answer">
          Your answer: ${currentQuiz.questions[index].options[answer] || 'Not answered'}
        </div>
      </div>
    `;
  });
  resultsHTML += '</div>';
  
  document.getElementById('resultsContent').innerHTML = resultsHTML;
  modal.style.display = 'block';
}

function calculateCorrectAnswerForQuestion(index) {
  const correctAnswers = [3, 3, 2, 0, 1];
  return correctAnswers[index];
}

function closeQuizModal() {
  document.getElementById('quizModal').style.display = 'none';
}

function closeQuizResults() {
  document.getElementById('quizResultsModal').style.display = 'none';
}

function retakeQuiz() {
  quizAnswers = new Array(currentQuiz.questions.length).fill(null);
  displayQuizModal();
  document.getElementById('quizResultsModal').style.display = 'none';
}

function startQuizFromMaterial() {
  if(!currentViewingMaterial) return;
  currentMaterialForQuiz = currentViewingMaterial.material;
  generateAndStartQuiz();
}

// ==================== MARKS TRACKING FUNCTIONS ====================
function loadMarksData() {
  const quizResults = JSON.parse(localStorage.getItem(`quizResults_${currentModuleIndex}`) || '[]');
  
  if(quizResults.length === 0) {
    document.getElementById('quizzesHistoryContainer').innerHTML = 
      '<p style="text-align: center; color: #999; padding: 30px;">No quizzes taken yet. Start studying and take quizzes to track your progress!</p>';
    return;
  }
  
  // Calculate stats
  const totalQuizzes = quizResults.length;
  const avgScore = Math.round(quizResults.reduce((sum, q) => sum + q.score, 0) / totalQuizzes);
  const bestScore = Math.max(...quizResults.map(q => q.score));
  const totalPoints = quizResults.reduce((sum, q) => sum + (q.points || 0), 0);
  
  document.getElementById('totalQuizzes').textContent = totalQuizzes;
  document.getElementById('avgScore').textContent = avgScore + '%';
  document.getElementById('bestScore').textContent = bestScore + '%';
  document.getElementById('totalPoints').textContent = totalPoints;
  
  // Display quiz history
  let historyHTML = '<div class="quiz-history-list">';
  quizResults.forEach((result, idx) => {
    const date = new Date(result.date).toLocaleDateString();
    const scoreClass = result.score >= 80 ? 'excellent' : result.score >= 60 ? 'good' : 'needsWork';
    
    historyHTML += `
      <div class="history-item ${scoreClass}">
        <div class="history-left">
          <div class="history-material">${result.material || 'Quiz'}</div>
          <div class="history-date">${date}</div>
        </div>
        <div class="history-right">
          <div class="history-score">${result.score}%</div>
          <div class="history-points">+${result.points || 0} pts</div>
        </div>
      </div>
    `;
  });
  historyHTML += '</div>';
  
  document.getElementById('quizzesHistoryContainer').innerHTML = historyHTML;
  
  // Draw marks chart
  drawMarksChart(quizResults);
}

function drawMarksChart(quizResults) {
  const chartCanvas = document.getElementById('marksChart');
  if(!chartCanvas) return;
  
  const labels = quizResults.map((_, idx) => `Quiz ${idx + 1}`);
  const scores = quizResults.map(q => q.score);
  
  new Chart(chartCanvas, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Quiz Scores (%)',
        data: scores,
        borderColor: '#667eea',
        backgroundColor: 'rgba(102, 126, 234, 0.1)',
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointRadius: 6,
        pointBackgroundColor: '#667eea',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointHoverRadius: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          display: true,
          labels: { color: '#666', font: { size: 14 } }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          max: 100,
          ticks: {
            callback: function(value) {
              return value + '%';
            }
          }
        }
      }
    }
  });
}

function startStudySession() {
  if(!currentModulePlan) {
    alert('No module selected');
    return;
  }

  studyStartTime = Date.now() - (studyElapsedTime * 1000);
  document.getElementById('startTimerBtn').classList.add('hidden');
  document.getElementById('pauseTimerBtn').classList.remove('hidden');
  document.getElementById('stopTimerBtn').classList.remove('hidden');
  document.getElementById('timerStatus').textContent = 'Study Session Active';

  studyTimer = setInterval(() => {
    studyElapsedTime = Math.floor((Date.now() - studyStartTime) / 1000);
  }, 100);
}

function pauseTimer() {
  if(studyTimer) {
    clearInterval(studyTimer);
    studyTimer = null;
  }
  isPaused = true;
  isBreakActive = true;
  
  document.getElementById('pauseTimerBtn').classList.add('hidden');
  document.getElementById('resumeTimerBtn').classList.remove('hidden');
  document.getElementById('breakIndicator').classList.remove('hidden');
  document.getElementById('timerStatus').textContent = 'Paused - Break Time';
}

function resumeTimer() {
  isPaused = false;
  isBreakActive = false;
  
  studyStartTime = Date.now() - (studyElapsedTime * 1000);
  
  document.getElementById('resumeTimerBtn').classList.add('hidden');
  document.getElementById('pauseTimerBtn').classList.remove('hidden');
  document.getElementById('breakIndicator').classList.add('hidden');
  document.getElementById('timerStatus').textContent = 'Study Session Active';

  studyTimer = setInterval(() => {
    studyElapsedTime = Math.floor((Date.now() - studyStartTime) / 1000);
  }, 100);
}

function stopTimer() {
  if(studyTimer) {
    clearInterval(studyTimer);
    studyTimer = null;
  }
  
  const hours = Math.floor(studyElapsedTime / 3600);
  const minutes = Math.floor((studyElapsedTime % 3600) / 60);
  const seconds = studyElapsedTime % 60;

  // Show completion message and offer quiz
  const studyInfo = `Study Session Complete!
Time: ${hours}h ${minutes}m ${seconds}s

Would you like to take a quiz to test your learning?`;

  if(confirm(studyInfo)) {
    generateAndStartQuiz();
  }

  studyElapsedTime = 0;
  isPaused = false;
  isBreakActive = false;

  document.getElementById('startTimerBtn').classList.remove('hidden');
  document.getElementById('pauseTimerBtn').classList.add('hidden');
  document.getElementById('resumeTimerBtn').classList.add('hidden');
  document.getElementById('stopTimerBtn').classList.add('hidden');
  document.getElementById('breakIndicator').classList.add('hidden');
  document.getElementById('timerStatus').textContent = 'Ready to Start';
}

function updateTimerDisplay() {
  const hours = Math.floor(studyElapsedTime / 3600);
  const minutes = Math.floor((studyElapsedTime % 3600) / 60);
  const seconds = studyElapsedTime % 60;

  const display = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  document.querySelector('.timer-time').textContent = display;
}

function sendModuleChatMessage() {
  const input = document.getElementById('moduleChatInput');
  const message = input.value.trim();

  if(!message) return;

  const messagesDiv = document.getElementById('moduleChatMessages');

  // Add user message
  const userDiv = document.createElement('div');
  userDiv.className = 'chatbot-message user-message';
  userDiv.innerHTML = `<p>${message}</p>`;
  messagesDiv.appendChild(userDiv);

  input.value = '';
  messagesDiv.scrollTop = messagesDiv.scrollHeight;

  // Simulate bot response
  setTimeout(() => {
    const botDiv = document.createElement('div');
    botDiv.className = 'chatbot-message bot-message';
    botDiv.innerHTML = `<p>That's a great question about ${currentModulePlan.subjectName}! I'm analyzing your query... 🤔</p>`;
    messagesDiv.appendChild(botDiv);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
  }, 500);
}

function goToModules() {
  window.location.href = 'modules.html';
}

function goToDashboard() {
  window.location.href = 'dashboard.html';
}

function logout() {
  localStorage.removeItem('isLoggedIn');
  localStorage.removeItem('currentUser');
  window.location.href = 'index.html';
}

function deleteModule() {
  if(!confirm('Are you sure you want to delete this module? This action cannot be undone.')) {
    return;
  }

  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  plans.splice(currentModuleIndex, 1);
  localStorage.setItem('studyPlans', JSON.stringify(plans));

  // Also delete associated materials
  localStorage.removeItem(`materials_${currentModuleIndex}`);

  window.location.href = 'modules.html';
}

function closeStudyViewer() {
  document.getElementById('studyViewerModal').style.display = 'none';
}
