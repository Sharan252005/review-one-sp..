// Modules Page JavaScript
window.addEventListener('DOMContentLoaded', function() {
  if(localStorage.getItem('isLoggedIn') !== 'true') {
    window.location.href = 'index.html';
    return;
  }

  // Display user name
  const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
  if(currentUser.name) {
    document.getElementById('userName').textContent = `Welcome, ${currentUser.name}!`;
  }

  // Load and display modules
  loadModules();
});

function loadModules() {
  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  const modulesGrid = document.getElementById('modulesGrid');
  const emptyState = document.getElementById('emptyState');

  if(plans.length === 0) {
    modulesGrid.style.display = 'none';
    emptyState.style.display = 'block';
    return;
  }

  modulesGrid.style.display = 'grid';
  emptyState.style.display = 'none';
  modulesGrid.innerHTML = '';

  plans.forEach((plan, index) => {
    const card = createModuleCard(plan, index);
    modulesGrid.appendChild(card);
  });
}

function createModuleCard(plan, index) {
  const card = document.createElement('div');
  card.className = 'module-card';

  // Calculate progress
  const startDate = new Date(plan.startDate);
  const endDate = new Date(plan.startDate);
  const totalDays = plan.days || 1;
  endDate.setDate(endDate.getDate() + totalDays);
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  let progress = 0;
  if(today >= startDate) {
    const daysElapsed = Math.floor((today - startDate) / (1000 * 60 * 60 * 24));
    progress = Math.min(100, (daysElapsed / totalDays) * 100);
  }

  // Determine status
  let status = 'upcoming';
  if(today >= startDate && today <= endDate) {
    status = 'active';
  } else if(today > endDate) {
    status = 'completed';
  }

  // Get number of materials
  const materials = JSON.parse(localStorage.getItem(`materials_${index}`) || '[]');
  const materialCount = materials.length;

  // Format dates
  const startDateObj = new Date(plan.startDate);
  const examDateObj = plan.examDate ? new Date(plan.examDate) : null;

  card.innerHTML = `
    <div class="module-card-header">
      <div class="module-card-icon">📚</div>
      <div class="module-card-title">${plan.subjectName}</div>
      <div class="module-card-subtitle">${plan.days} days study plan</div>
    </div>

    <div class="module-card-content">
      <div class="module-card-detail">
        <span class="module-card-detail-label">📅 Start:</span>
        <span>${startDateObj.toLocaleDateString()}</span>
      </div>
      ${examDateObj ? `
        <div class="module-card-detail">
          <span class="module-card-detail-label">🎯 Exam:</span>
          <span>${examDateObj.toLocaleDateString()}</span>
        </div>
      ` : ''}
      <div class="module-card-detail">
        <span class="module-card-detail-label">⏱️ Hours/Day:</span>
        <span>${plan.hours}</span>
      </div>
      <div class="module-card-detail">
        <span class="module-card-detail-label">📎 Materials:</span>
        <span>${materialCount}</span>
      </div>

      <div class="module-card-progress">
        <div class="module-card-progress-label">
          <span>Progress</span>
          <span>${Math.round(progress)}%</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width: ${progress}%"></div>
        </div>
      </div>

      <div class="module-card-status ${status}">
        ${status === 'active' ? '🔴 Active' : status === 'completed' ? '✅ Completed' : '⏳ Upcoming'}
      </div>
    </div>

    <div class="module-card-footer">
      <button class="module-card-btn" onclick="openModule(${index})">Open Module →</button>
    </div>
  `;

  return card;
}

function openModule(index) {
  localStorage.setItem('currentModuleIndex', index);
  window.location.href = 'module-detail.html';
}

function goToDashboard() {
  window.location.href = 'dashboard.html';
}

function logout() {
  localStorage.removeItem('isLoggedIn');
  localStorage.removeItem('currentUser');
  window.location.href = 'index.html';
}
