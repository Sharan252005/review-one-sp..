// Global variables
let selectedFiles = [];
let currentSubjectId = null;

// Timer variables
let studyTimer = null;
let breakTimer = null;
let studyStartTime = null;
let studyElapsedTime = 0; // in seconds
let breakElapsedTime = 0;
let isBreakActive = false;
let isPaused = false;
let currentSessionSubject = null;
let currentSessionTopic = null;

// Check if user is logged in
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

  // Set minimum date to today
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('startDate').setAttribute('min', today);
  document.getElementById('examDate').setAttribute('min', today);
  document.getElementById('startDate').value = today;

  // File upload handling
  document.getElementById('fileUpload').addEventListener('change', function(e) {
    handleFileSelect(e.target.files);
  });

  // Add Enter key support for form
  document.getElementById('days').addEventListener('keypress', function(e) {
    if(e.key === 'Enter') {
      addSubject();
    }
  });

  // Update subject dropdowns
  updateSubjectDropdowns();

  // Initialize timer session dropdowns
  updateSessionDropdowns();

  // Initialize emergency dropdown
  updateEmergencyDropdown();

  // Load existing plans
  loadPlans();

  // Update timer display every second
  setInterval(updateTimerDisplay, 1000);
});

function handleSubjectChange() {
  const select = document.getElementById('subjectName');
  const customInput = document.getElementById('customSubjectName');
  
  if(select.value === '') {
    customInput.classList.remove('custom-subject-input');
    customInput.style.display = 'block';
  } else {
    customInput.classList.add('custom-subject-input');
    customInput.style.display = 'none';
    customInput.value = '';
  }
}

function logout() {
  localStorage.removeItem('isLoggedIn');
  localStorage.removeItem('currentUser');
  window.location.href = 'index.html';
}

function goToModules() {
  window.location.href = 'modules.html';
}

function addSubject() {
  const subjectSelect = document.getElementById('subjectName');
  const customSubject = document.getElementById('customSubjectName').value.trim();
  const subjectName = subjectSelect.value || customSubject;
  const examDate = document.getElementById('examDate').value;
  const startDate = document.getElementById('startDate').value;
  const hours = parseFloat(document.getElementById('hours').value);
  const days = parseInt(document.getElementById('days').value);

  // Validation
  if(!subjectName || !startDate || !hours || !days) {
    alert('Please fill all required fields (Subject, Start Date, Hours, Days)');
    return;
  }

  if(!examDate) {
    if(!confirm('No exam date provided. Continue without exam date?')) {
      return;
    }
  }

  if(hours <= 0 || days <= 0) {
    alert('Hours and days must be greater than 0');
    return;
  }

  // Validate exam date is after start date
  if(examDate && examDate < startDate) {
    alert('Exam date must be after or equal to start date');
    return;
  }

  // Calculate end date
  const start = new Date(startDate);
  const endDate = new Date(start);
  endDate.setDate(endDate.getDate() + days - 1);

  // Create plan object
  const plan = {
    id: Date.now(), // Unique ID for rescheduling
    subjectName: subjectName,
    examDate: examDate || null,
    startDate: startDate,
    endDate: endDate.toISOString().split('T')[0],
    hours: hours,
    days: days,
    status: 'Active',
    materials: [], // Array to store uploaded files
    topics: [], // Array to store topic-based divisions
    formulas: [], // Array to store key formulas and syntax
    faqs: [] // Array to store frequently asked questions
  };

  // Get existing plans
  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  plans.push(plan);
  localStorage.setItem('studyPlans', JSON.stringify(plans));

  // Clear form
  document.getElementById('subjectName').value = '';
  document.getElementById('customSubjectName').value = '';
  const customInput = document.getElementById('customSubjectName');
  customInput.classList.add('custom-subject-input');
  customInput.style.display = 'none';
  document.getElementById('examDate').value = '';
  document.getElementById('startDate').value = new Date().toISOString().split('T')[0];
  document.getElementById('hours').value = '';
  document.getElementById('days').value = '';

  // Update dropdowns and reload table
  updateSubjectDropdowns();
  loadPlans();
  
  alert('Study plan added successfully!');
}

function updateSubjectDropdowns() {
  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  const uploadSelect = document.getElementById('uploadSubjectSelect');
  const chatbotSelect = document.getElementById('chatbotSubjectSelect');
  
  // Clear existing options (except first one)
  uploadSelect.innerHTML = '<option value="">-- Select Subject for Upload --</option>';
  chatbotSelect.innerHTML = '<option value="">All Subjects</option>';
  
  plans.forEach(plan => {
    const uploadOption = document.createElement('option');
    uploadOption.value = plan.id;
    uploadOption.textContent = plan.subjectName;
    uploadSelect.appendChild(uploadOption);

    const chatbotOption = document.createElement('option');
    chatbotOption.value = plan.subjectName;
    chatbotOption.textContent = plan.subjectName;
    chatbotSelect.appendChild(chatbotOption);
  });
}

function handleFileSelect(files) {
  const fileArray = Array.from(files);
  const fileList = document.getElementById('fileList');
  const uploadBtn = document.getElementById('uploadBtn');
  
  if(fileArray.length === 0) {
    fileList.innerHTML = '';
    uploadBtn.classList.add('hidden');
    return;
  }

  // Validate file sizes (150MB max per file)
  const maxSize = 150 * 1024 * 1024; // 150MB in bytes
  const validFiles = [];
  const invalidFiles = [];
  
  fileArray.forEach(file => {
    if(file.size > maxSize) {
      invalidFiles.push({name: file.name, size: file.size});
    } else {
      validFiles.push(file);
    }
  });

  if(invalidFiles.length > 0) {
    let errorMsg = 'The following files are too large (max 150MB per file):\n';
    invalidFiles.forEach(file => {
      errorMsg += `- ${file.name} (${(file.size / (1024 * 1024)).toFixed(2)} MB)\n`;
    });
    alert(errorMsg);
  }

  selectedFiles = validFiles;
  
  if(selectedFiles.length === 0) {
    fileList.innerHTML = '';
    uploadBtn.classList.add('hidden');
    return;
  }

  fileList.innerHTML = '<strong>Selected Files (' + selectedFiles.length + '):</strong><ul>';
  selectedFiles.forEach((file, index) => {
    const sizeMB = file.size / (1024 * 1024);
    const sizeText = sizeMB >= 1 ? `${sizeMB.toFixed(2)} MB` : `${(file.size / 1024).toFixed(2)} KB`;
    fileList.innerHTML += `<li><span class="file-name">${escapeHtml(file.name)}</span> <span class="file-size">(${sizeText})</span></li>`;
  });
  fileList.innerHTML += '</ul>';
  
  uploadBtn.classList.remove('hidden');
}

function uploadFiles() {
  const subjectId = parseInt(document.getElementById('uploadSubjectSelect').value);
  
  if(!subjectId) {
    alert('Please select a subject first');
    return;
  }

  if(selectedFiles.length === 0) {
    alert('Please select files to upload');
    return;
  }

  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  const planIndex = plans.findIndex(p => p.id === subjectId);
  
  if(planIndex === -1) {
    alert('Subject not found');
    return;
  }

  const progressContainer = document.getElementById('uploadProgress');
  progressContainer.innerHTML = '';
  progressContainer.style.display = 'block';

  let uploadedCount = 0;
  const totalFiles = selectedFiles.length;

  // Process each file with progress tracking
  selectedFiles.forEach((file, index) => {
    // Create progress bar for each file
    const fileProgressDiv = document.createElement('div');
    fileProgressDiv.className = 'file-progress-item';
    fileProgressDiv.innerHTML = `
      <div class="file-progress-name">${escapeHtml(file.name)}</div>
      <div class="file-progress-bar">
        <div class="file-progress-fill" id="progress-${index}" style="width: 0%"></div>
      </div>
      <div class="file-progress-status" id="status-${index}">Processing...</div>
    `;
    progressContainer.appendChild(fileProgressDiv);

    const reader = new FileReader();
    
    reader.onprogress = function(e) {
      if(e.lengthComputable) {
        const percentLoaded = Math.round((e.loaded / e.total) * 100);
        document.getElementById(`progress-${index}`).style.width = percentLoaded + '%';
      }
    };

    reader.onload = function(e) {
      try {
        const fileData = {
          id: Date.now() + Math.random() + index,
          name: file.name,
          type: file.type,
          size: file.size,
          uploadDate: new Date().toISOString(),
          content: e.target.result, // Base64 encoded content
          topics: [], // Will be populated when dividing topics
          pagesRead: [], // Track which pages have been read
          totalPages: 0 // Will be set when PDF is first opened
        };

        plans[planIndex].materials.push(fileData);
        localStorage.setItem('studyPlans', JSON.stringify(plans));

        // Automatically divide into topics
        divideIntoTopic(fileData, plans[planIndex], planIndex);

        uploadedCount++;
        document.getElementById(`progress-${index}`).style.width = '100%';
        document.getElementById(`status-${index}`).textContent = '✓ Uploaded';
        document.getElementById(`status-${index}`).className = 'file-progress-status success';

        if(uploadedCount === totalFiles) {
          setTimeout(() => {
            alert(`${totalFiles} file(s) uploaded successfully! Topics will be generated automatically.`);
            progressContainer.innerHTML = '';
            progressContainer.style.display = 'none';
            
            // Reset
            selectedFiles = [];
            document.getElementById('fileList').innerHTML = '';
            document.getElementById('uploadBtn').classList.add('hidden');
            document.getElementById('fileUpload').value = '';
            document.getElementById('uploadSubjectSelect').value = '';
            
            loadPlans();
          }, 500);
        }
      } catch(error) {
        console.error('Error processing file:', error);
        document.getElementById(`status-${index}`).textContent = '✗ Error';
        document.getElementById(`status-${index}`).className = 'file-progress-status error';
      }
    };

    reader.onerror = function(error) {
      console.error('Error reading file:', error);
      const statusEl = document.getElementById(`status-${index}`);
      if(statusEl) {
        statusEl.textContent = '✗ Error reading file';
        statusEl.className = 'file-progress-status error';
      }
      uploadedCount++;
      // Check if all files are processed (including errors)
      if(uploadedCount === totalFiles) {
        setTimeout(() => {
          const progressContainer = document.getElementById('uploadProgress');
          if(progressContainer) {
            progressContainer.innerHTML = '';
            progressContainer.style.display = 'none';
          }
          loadPlans();
        }, 1000);
      }
    };

    try {
      reader.readAsDataURL(file);
    } catch(error) {
      console.error('Error starting file read:', error);
      const statusEl = document.getElementById(`status-${index}`);
      if(statusEl) {
        statusEl.textContent = '✗ File read error';
        statusEl.className = 'file-progress-status error';
      }
      uploadedCount++;
      if(uploadedCount === totalFiles) {
        setTimeout(() => {
          const progressContainer = document.getElementById('uploadProgress');
          if(progressContainer) {
            progressContainer.innerHTML = '';
            progressContainer.style.display = 'none';
          }
          loadPlans();
        }, 1000);
      }
    }
  });
}

function divideIntoTopic(fileData, plan, planIndex) {
  // Simulate AI-based topic division (in real app, this would use AI API)
  const fileName = fileData.name.toLowerCase();
  const topics = [];
  
  // Generate topics based on subject and file name patterns
  const subjectKeywords = {
    'mathematics': ['Algebra', 'Calculus', 'Geometry', 'Statistics', 'Trigonometry'],
    'physics': ['Mechanics', 'Thermodynamics', 'Electromagnetism', 'Optics', 'Quantum Physics'],
    'computer': ['Programming', 'Data Structures', 'Algorithms', 'Database', 'Networks', 'Operating Systems'],
    'chemistry': ['Organic Chemistry', 'Inorganic Chemistry', 'Physical Chemistry', 'Biochemistry'],
    'biology': ['Cell Biology', 'Genetics', 'Ecology', 'Anatomy', 'Physiology']
  };

  let keywords = [];
  for(let key in subjectKeywords) {
    if(plan.subjectName.toLowerCase().includes(key) || fileName.includes(key)) {
      keywords = subjectKeywords[key];
      break;
    }
  }

  // Default topics if no match
  if(keywords.length === 0) {
    keywords = ['Introduction', 'Chapter 1', 'Chapter 2', 'Chapter 3', 'Summary'];
  }

  // Calculate days per topic
  const daysPerTopic = Math.max(1, Math.floor(plan.days / keywords.length));
  const hoursPerTopic = plan.hours * daysPerTopic;
  
  let currentDate = new Date(plan.startDate);
  
  keywords.forEach((topicName, index) => {
    const topicEndDate = new Date(currentDate);
    topicEndDate.setDate(topicEndDate.getDate() + daysPerTopic - 1);
    
    // Ensure end date doesn't exceed plan end date
    const planEndDate = new Date(plan.endDate);
    if(topicEndDate > planEndDate) {
      topicEndDate.setTime(planEndDate.getTime());
    }

    const topic = {
      id: Date.now() + index,
      name: topicName,
      fileId: fileData.id,
      fileName: fileData.name,
      startDate: currentDate.toISOString().split('T')[0],
      endDate: topicEndDate.toISOString().split('T')[0],
      studyHours: hoursPerTopic,
      status: 'Pending',
      completedHours: 0,
      revised: false, // Track if topic has been revised
      revisionDate: null
    };

    topics.push(topic);
    currentDate = new Date(topicEndDate);
    currentDate.setDate(currentDate.getDate() + 1);
  });

  // Add topics to file data and plan
  fileData.topics = topics;
  
  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  const materialIndex = plans[planIndex].materials.findIndex(m => m.id === fileData.id);
  if(materialIndex !== -1) {
    plans[planIndex].materials[materialIndex].topics = topics;
    plans[planIndex].topics = plans[planIndex].topics.concat(topics);
    localStorage.setItem('studyPlans', JSON.stringify(plans));
  }
}

function loadPlans() {
  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  const tbody = document.getElementById('plansTableBody');
  const emptyState = document.getElementById('emptyState');

  if(plans.length === 0) {
    tbody.innerHTML = '';
    emptyState.style.display = 'block';
    updateSubjectDropdowns();
    return;
  }

  emptyState.style.display = 'none';
  tbody.innerHTML = '';

  plans.forEach(plan => {
    const row = document.createElement('tr');
    
    // Check if plan is completed (end date has passed)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endDate = new Date(plan.endDate);
    endDate.setHours(0, 0, 0, 0);
    
    const status = endDate < today ? 'Completed' : plan.status;
    const statusClass = status === 'Completed' ? 'status-completed' : 'status-active';

    const materialsCount = plan.materials ? plan.materials.length : 0;
    const topicsCount = plan.topics ? plan.topics.length : 0;

    row.innerHTML = `
      <td><strong>${escapeHtml(plan.subjectName)}</strong></td>
      <td>${plan.examDate ? formatDate(plan.examDate) : '<span class="no-date">Not set</span>'}</td>
      <td>${formatDate(plan.startDate)}</td>
      <td>${formatDate(plan.endDate)}</td>
      <td>${plan.hours} hrs</td>
      <td>${plan.days} days</td>
      <td>
        <span class="material-badge">${materialsCount} files</span>
        ${topicsCount > 0 ? `<span class="topic-badge">${topicsCount} topics</span>` : ''}
      </td>
      <td><span class="status ${statusClass}">${status}</span></td>
      <td>
        <button onclick="viewSubjectDetails(${plan.id})" class="action-btn view-btn">View</button>
        <button onclick="viewAnalysis(${plan.id})" class="action-btn analysis-btn">Analysis</button>
        <button onclick="openEmergencyMode(${plan.id})" class="action-btn emergency-btn">Emergency</button>
        <button onclick="reschedulePlan(${plan.id})" class="action-btn reschedule-btn">Reschedule</button>
        <button onclick="deletePlan(${plan.id})" class="action-btn delete-btn">Delete</button>
      </td>
    `;
    
    tbody.appendChild(row);
  });

  updateSubjectDropdowns();
  updateSessionDropdowns();
}

function viewSubjectDetails(planId) {
  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  const plan = plans.find(p => p.id === planId);
  
  if(!plan) {
    alert('Plan not found');
    return;
  }

  currentSubjectId = planId;
  const modal = document.getElementById('subjectModal');
  const modalContent = document.getElementById('modalContent');
  const modalSubjectName = document.getElementById('modalSubjectName');
  
  modalSubjectName.textContent = plan.subjectName;
  
  let html = `
    <div class="subject-details">
      <div class="detail-section">
        <h3>Plan Information</h3>
        <p><strong>Exam Date:</strong> ${plan.examDate ? formatDate(plan.examDate) : 'Not set'}</p>
        <p><strong>Start Date:</strong> ${formatDate(plan.startDate)}</p>
        <p><strong>End Date:</strong> ${formatDate(plan.endDate)}</p>
        <p><strong>Hours per Day:</strong> ${plan.hours} hrs</p>
        <p><strong>Total Days:</strong> ${plan.days} days</p>
      </div>
  `;

  if(plan.materials && plan.materials.length > 0) {
    html += `
      <div class="detail-section">
        <h3>Study Materials (${plan.materials.length})</h3>
        <ul class="materials-list">
    `;
    
    plan.materials.forEach(material => {
      // Initialize page tracking if not exists
      if(!material.pagesRead) {
        material.pagesRead = [];
        material.totalPages = material.type && material.type.includes('pdf') ? 0 : 1; // Will be set when PDF loads
      }
      
      const pagesRead = material.pagesRead ? material.pagesRead.length : 0;
      const totalPages = material.totalPages || 1;
      const pageProgress = totalPages > 0 ? Math.round((pagesRead / totalPages) * 100) : 0;
      
      html += `
        <li class="material-item">
          <div class="material-header">
            <span class="material-icon">📄</span>
            <strong>${escapeHtml(material.name)}</strong>
            <span class="material-size">(${(material.size / 1024).toFixed(2)} KB)</span>
            <span class="material-progress">${pageProgress}% Read</span>
            <button onclick="openStudyViewer(${planId}, ${material.id})" class="study-btn">Study Now</button>
            <button onclick="downloadMaterial(${planId}, ${material.id})" class="download-btn">Download</button>
          </div>
      `;
      
      if(material.topics && material.topics.length > 0) {
        html += `<div class="topics-list"><strong>Topics Schedule:</strong><ul>`;
        material.topics.forEach(topic => {
          const topicStatus = topic.status === 'Completed' ? 'completed' : 'pending';
          const revisedStatus = topic.revised ? 'revised' : '';
          html += `
            <li class="topic-item ${topicStatus} ${revisedStatus}">
              <div class="topic-checkbox-container">
                <input type="checkbox" ${topic.revised ? 'checked' : ''} onchange="toggleTopicRevision(${planId}, ${topic.id}, this.checked)" class="revision-checkbox" id="rev-${topic.id}">
                <label for="rev-${topic.id}" class="revision-label">Revised</label>
              </div>
              <span class="topic-name">${escapeHtml(topic.name)}</span>
              <span class="topic-dates">${formatDate(topic.startDate)} - ${formatDate(topic.endDate)}</span>
              <span class="topic-hours">${topic.studyHours} hrs</span>
              <button onclick="markTopicComplete(${planId}, ${topic.id})" class="topic-btn">Mark Complete</button>
            </li>
          `;
        });
        html += `</ul></div>`;
      }
      
      html += `</li>`;
    });
    
    html += `</ul></div>`;
  } else {
    html += `<div class="detail-section"><p>No study materials uploaded yet.</p></div>`;
  }

  html += `</div>`;
  modalContent.innerHTML = html;
  modal.style.display = 'block';
}

function closeSubjectModal() {
  document.getElementById('subjectModal').style.display = 'none';
}

window.onclick = function(event) {
  const modal = document.getElementById('subjectModal');
  if(event.target == modal) {
    modal.style.display = 'none';
  }
}

function downloadMaterial(planId, materialId) {
  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  const plan = plans.find(p => p.id === planId);
  if(!plan) return;
  
  const material = plan.materials.find(m => m.id === materialId);
  if(!material) return;

  // Create download link
  const link = document.createElement('a');
  link.href = material.content;
  link.download = material.name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Study Viewer Functions
let currentViewerMaterial = null;
let currentViewerPlanId = null;
let currentViewerPdfDoc = null;
let currentViewerPageNum = 1;
let currentViewerTotalPages = 1;

function openStudyViewer(planId, materialId) {
  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  const plan = plans.find(p => p.id === planId);
  if(!plan) return;
  
  const material = plan.materials.find(m => m.id === materialId);
  if(!material) return;

  currentViewerMaterial = material;
  currentViewerPlanId = planId;
  currentViewerPageNum = 1;

  const modal = document.getElementById('studyViewerModal');
  const materialName = document.getElementById('viewerMaterialName');
  materialName.textContent = material.name;

  const viewerContent = document.getElementById('studyViewerContent');
  viewerContent.innerHTML = '<div class="loading-viewer">Loading material...</div>';

  modal.style.display = 'block';

  // Check file type and handle accordingly
  const fileType = material.type || '';
  const fileName = material.name.toLowerCase();
  
  if(fileType.includes('pdf') || fileName.endsWith('.pdf')) {
    loadPDF(material.content);
  } else if(fileType.includes('image') || /\.(jpg|jpeg|png|gif|webp|svg|bmp)$/i.test(fileName)) {
    loadImageFile(material.content, material.name);
  } else if(fileType.includes('video') || /\.(mp4|webm|ogg|avi|mov|mkv)$/i.test(fileName)) {
    loadVideoFile(material.content, material.name);
  } else if(fileType.includes('text') || /\.(txt|md|json|xml|csv|html)$/i.test(fileName)) {
    loadTextFile(material.content);
  } else {
    // For other file types, try to display or offer download
    loadGenericFile(material.content, material.name, fileType);
  }
}

function loadPDF(dataUrl) {
  // Set up PDF.js worker
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

  // Convert data URL to ArrayBuffer
  fetch(dataUrl)
    .then(response => response.arrayBuffer())
    .then(arrayBuffer => {
      return pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    })
    .then(pdf => {
      currentViewerPdfDoc = pdf;
      currentViewerTotalPages = pdf.numPages;
      
      // Update material total pages if not set
      if(!currentViewerMaterial.totalPages || currentViewerMaterial.totalPages === 0) {
        const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
        const plan = plans.find(p => p.id === currentViewerPlanId);
        if(plan) {
          const material = plan.materials.find(m => m.id === currentViewerMaterial.id);
          if(material) {
            material.totalPages = pdf.numPages;
            localStorage.setItem('studyPlans', JSON.stringify(plans));
          }
        }
      }
      
      renderPDFPage(1);
    })
    .catch(error => {
      console.error('Error loading PDF:', error);
      document.getElementById('studyViewerContent').innerHTML = 
        '<div class="error-viewer">Error loading PDF. Please try downloading the file instead.</div>';
    });
}

function renderPDFPage(pageNum) {
  if(!currentViewerPdfDoc) return;

  currentViewerPdfDoc.getPage(pageNum).then(page => {
    // Use higher scale for better quality (uncompressed)
    const scale = 2.0; // Increased from 1.5 for better quality
    const viewport = page.getViewport({ scale: scale });

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    const renderContext = {
      canvasContext: context,
      viewport: viewport
    };

    page.render(renderContext).promise.then(() => {
      const viewerContent = document.getElementById('studyViewerContent');
      viewerContent.innerHTML = '';
      viewerContent.appendChild(canvas);
      
      updateViewerInfo();
    });
  });
}

function loadTextFile(dataUrl) {
  fetch(dataUrl)
    .then(response => response.text())
    .then(text => {
      const viewerContent = document.getElementById('studyViewerContent');
      viewerContent.innerHTML = `<div class="text-viewer">${escapeHtml(text).replace(/\n/g, '<br>')}</div>`;
      currentViewerTotalPages = 1;
      updateViewerInfo();
    })
    .catch(error => {
      console.error('Error loading text file:', error);
      document.getElementById('studyViewerContent').innerHTML = 
        '<div class="error-viewer">Error loading file. Please try downloading it instead.</div>';
    });
}

function loadImageFile(dataUrl, fileName) {
  const viewerContent = document.getElementById('studyViewerContent');
  viewerContent.innerHTML = `
    <div class="image-viewer">
      <img src="${dataUrl}" alt="${escapeHtml(fileName)}" style="max-width: 100%; height: auto; border-radius: 8px;">
    </div>
  `;
  currentViewerTotalPages = 1;
  updateViewerInfo();
}

function loadVideoFile(dataUrl, fileName) {
  const viewerContent = document.getElementById('studyViewerContent');
  viewerContent.innerHTML = `
    <div class="video-viewer">
      <video controls style="max-width: 100%; height: auto; border-radius: 8px;">
        <source src="${dataUrl}" type="video/mp4">
        Your browser does not support the video tag.
      </video>
    </div>
  `;
  currentViewerTotalPages = 1;
  updateViewerInfo();
}

function loadGenericFile(dataUrl, fileName, fileType) {
  const viewerContent = document.getElementById('studyViewerContent');
  viewerContent.innerHTML = `
    <div class="generic-file-viewer">
      <div class="file-info-card">
        <h3>${escapeHtml(fileName)}</h3>
        <p>File Type: ${fileType || 'Unknown'}</p>
        <p>This file type is not directly viewable in the browser.</p>
        <button onclick="downloadMaterial(${currentViewerPlanId}, ${currentViewerMaterial.id})" class="download-btn-large">
          Download File
        </button>
      </div>
    </div>
  `;
  currentViewerTotalPages = 1;
  updateViewerInfo();
}

function previousPage() {
  if(currentViewerPageNum > 1) {
    currentViewerPageNum--;
    if(currentViewerPdfDoc) {
      renderPDFPage(currentViewerPageNum);
    } else {
      // For text files, just update info
      updateViewerInfo();
    }
  }
}

function nextPage() {
  if(currentViewerPageNum < currentViewerTotalPages) {
    currentViewerPageNum++;
    if(currentViewerPdfDoc) {
      renderPDFPage(currentViewerPageNum);
    } else {
      updateViewerInfo();
    }
  }
}

function goToPage(pageNum) {
  const page = parseInt(pageNum);
  if(page >= 1 && page <= currentViewerTotalPages) {
    currentViewerPageNum = page;
    if(currentViewerPdfDoc) {
      renderPDFPage(currentViewerPageNum);
    } else {
      updateViewerInfo();
    }
  } else {
    document.getElementById('pageInput').value = currentViewerPageNum;
  }
}

function markPageRead() {
  if(!currentViewerMaterial || !currentViewerPlanId) return;

  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  const plan = plans.find(p => p.id === currentViewerPlanId);
  if(!plan) return;

  const material = plan.materials.find(m => m.id === currentViewerMaterial.id);
  if(!material) return;

  if(!material.pagesRead) {
    material.pagesRead = [];
  }

  if(!material.pagesRead.includes(currentViewerPageNum)) {
    material.pagesRead.push(currentViewerPageNum);
    material.pagesRead.sort((a, b) => a - b); // Keep sorted
    localStorage.setItem('studyPlans', JSON.stringify(plans));
    
    updateViewerInfo();
    alert(`Page ${currentViewerPageNum} marked as read!`);
  } else {
    alert(`Page ${currentViewerPageNum} is already marked as read.`);
  }
}

function markAllRead() {
  if(!currentViewerMaterial || !currentViewerPlanId) return;

  if(confirm('Mark all pages as read?')) {
    const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
    const plan = plans.find(p => p.id === currentViewerPlanId);
    if(!plan) return;

    const material = plan.materials.find(m => m.id === currentViewerMaterial.id);
    if(!material) return;

    material.pagesRead = [];
    for(let i = 1; i <= currentViewerTotalPages; i++) {
      material.pagesRead.push(i);
    }

    localStorage.setItem('studyPlans', JSON.stringify(plans));
    updateViewerInfo();
    alert('All pages marked as read!');
  }
}

function updateViewerInfo() {
  if(!currentViewerMaterial) return;

  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  const plan = plans.find(p => p.id === currentViewerPlanId);
  if(!plan) return;

  const material = plan.materials.find(m => m.id === currentViewerMaterial.id);
  if(!material) return;

  const pagesRead = material.pagesRead ? material.pagesRead.length : 0;
  const totalPages = material.totalPages || currentViewerTotalPages || 1;
  const progressPercent = totalPages > 0 ? Math.round((pagesRead / totalPages) * 100) : 0;

  document.getElementById('viewerPageInfo').textContent = `Page ${currentViewerPageNum} of ${totalPages}`;
  document.getElementById('viewerProgressPercent').textContent = `${progressPercent}% Complete (${pagesRead}/${totalPages} pages)`;
  document.getElementById('pageInput').value = currentViewerPageNum;
  document.getElementById('pageInput').max = totalPages;

  // Update progress bar
  document.getElementById('pageProgressFill').style.width = `${progressPercent}%`;

  // Update button states
  document.getElementById('prevPageBtn').disabled = currentViewerPageNum <= 1;
  document.getElementById('nextPageBtn').disabled = currentViewerPageNum >= totalPages;

  // Update current material reference
  currentViewerMaterial = material;
}

function closeStudyViewer() {
  document.getElementById('studyViewerModal').style.display = 'none';
  currentViewerMaterial = null;
  currentViewerPlanId = null;
  currentViewerPdfDoc = null;
  currentViewerPageNum = 1;
  
  // Refresh subject details if modal was open
  if(currentSubjectId) {
    viewSubjectDetails(currentSubjectId);
  }
}

function markTopicComplete(planId, topicId) {
  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  const planIndex = plans.findIndex(p => p.id === planId);
  if(planIndex === -1) return;
  
  const plan = plans[planIndex];
  const topic = plan.topics.find(t => t.id === topicId);
  if(!topic) return;
  
  topic.status = 'Completed';
  topic.completedHours = topic.studyHours;
  
  // Also update in materials
  plan.materials.forEach(material => {
    if(material.topics) {
      const materialTopic = material.topics.find(t => t.id === topicId);
      if(materialTopic) {
        materialTopic.status = 'Completed';
        materialTopic.completedHours = topic.studyHours;
      }
    }
  });
  
  localStorage.setItem('studyPlans', JSON.stringify(plans));
  
  // Check if topic was completed today - offer quiz
  const today = new Date().toISOString().split('T')[0];
  if(topic.endDate === today || topic.startDate <= today) {
    const shouldQuiz = confirm(`Topic "${topic.name}" marked as complete! Would you like to take a quiz to test your knowledge?`);
    if(shouldQuiz) {
      startQuiz(planId, topicId);
    }
  }
  
  viewSubjectDetails(planId); // Refresh view
}

function toggleTopicRevision(planId, topicId, isRevised) {
  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  const planIndex = plans.findIndex(p => p.id === planId);
  if(planIndex === -1) return;
  
  const plan = plans[planIndex];
  const topic = plan.topics.find(t => t.id === topicId);
  if(!topic) return;
  
  topic.revised = isRevised;
  topic.revisionDate = isRevised ? new Date().toISOString().split('T')[0] : null;
  
  // Also update in materials
  plan.materials.forEach(material => {
    if(material.topics) {
      const materialTopic = material.topics.find(t => t.id === topicId);
      if(materialTopic) {
        materialTopic.revised = isRevised;
        materialTopic.revisionDate = topic.revisionDate;
      }
    }
  });
  
  localStorage.setItem('studyPlans', JSON.stringify(plans));
}

function reschedulePlan(planId) {
  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  const planIndex = plans.findIndex(p => p.id === planId);

  if(planIndex === -1) {
    alert('Plan not found');
    return;
  }

  const plan = plans[planIndex];
  
  // Prompt for new schedule
  const newStartDate = prompt(`Enter new start date for ${plan.subjectName}:\n(Format: YYYY-MM-DD)\nCurrent: ${plan.startDate}`, plan.startDate);
  if(!newStartDate) return;

  const newDays = prompt(`Enter new number of days:\nCurrent: ${plan.days} days`, plan.days);
  if(!newDays) return;

  const days = parseInt(newDays);
  if(isNaN(days) || days <= 0) {
    alert('Invalid number of days');
    return;
  }

  // Validate date format
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if(!dateRegex.test(newStartDate)) {
    alert('Invalid date format. Please use YYYY-MM-DD');
    return;
  }

  // Update plan
  const start = new Date(newStartDate);
  const endDate = new Date(start);
  endDate.setDate(endDate.getDate() + days - 1);

  plans[planIndex].startDate = newStartDate;
  plans[planIndex].endDate = endDate.toISOString().split('T')[0];
  plans[planIndex].days = days;
  plans[planIndex].status = 'Active';

  // Recalculate topic dates if they exist
  if(plans[planIndex].topics && plans[planIndex].topics.length > 0) {
    const daysPerTopic = Math.max(1, Math.floor(days / plans[planIndex].topics.length));
    let currentDate = new Date(newStartDate);
    
    plans[planIndex].topics.forEach((topic, index) => {
      const topicEndDate = new Date(currentDate);
      topicEndDate.setDate(topicEndDate.getDate() + daysPerTopic - 1);
      
      topic.startDate = currentDate.toISOString().split('T')[0];
      topic.endDate = topicEndDate.toISOString().split('T')[0];
      
      currentDate = new Date(topicEndDate);
      currentDate.setDate(currentDate.getDate() + 1);
    });
  }

  localStorage.setItem('studyPlans', JSON.stringify(plans));
  loadPlans();
  
  alert('Study plan rescheduled successfully!');
}

function deletePlan(planId) {
  if(!confirm('Are you sure you want to delete this study plan? All associated materials will be deleted.')) {
    return;
  }

  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  const filteredPlans = plans.filter(p => p.id !== planId);
  localStorage.setItem('studyPlans', JSON.stringify(filteredPlans));
  
  loadPlans();
  alert('Study plan deleted successfully!');
}

// AI Chatbot Functions
function toggleChatbot() {
  const chatbotWindow = document.getElementById('chatbotWindow');
  chatbotWindow.classList.toggle('active');
}

function handleChatbotKeyPress(event) {
  if(event.key === 'Enter') {
    sendChatbotMessage();
  }
}

async function sendChatbotMessage() {
  const input = document.getElementById('chatbotInput');
  const subjectSelect = document.getElementById('chatbotSubjectSelect');
  const messagesContainer = document.getElementById('chatbotMessages');
  const question = input.value.trim();
  const selectedSubject = subjectSelect.value;

  if(!question) {
    return;
  }

  // Add user message
  const userMessage = document.createElement('div');
  userMessage.className = 'chatbot-message user-message';
  userMessage.innerHTML = `<p><strong>You:</strong> ${escapeHtml(question)}</p>`;
  messagesContainer.appendChild(userMessage);
  
  input.value = '';
  messagesContainer.scrollTop = messagesContainer.scrollHeight;

  // Show typing indicator
  const typingIndicator = document.createElement('div');
  typingIndicator.className = 'chatbot-message bot-message typing';
  typingIndicator.innerHTML = '<p>AI is thinking...</p>';
  messagesContainer.appendChild(typingIndicator);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;

  // Get context about user's study plans
  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  let context = '';
  
  if(selectedSubject) {
    const plan = plans.find(p => p.subjectName === selectedSubject);
    if(plan) {
      context = `Student is studying ${plan.subjectName}. Exam date: ${plan.examDate || 'Not set'}. Study schedule: ${plan.hours} hours/day for ${plan.days} days. `;
      if(plan.topics && plan.topics.length > 0) {
        context += `Topics: ${plan.topics.map(t => t.name).join(', ')}. `;
      }
    }
  } else {
    context = `Student has ${plans.length} study plan(s). Subjects: ${plans.map(p => p.subjectName).join(', ')}. `;
  }

  // Simulate AI response (in production, replace with actual AI API call)
  setTimeout(() => {
    messagesContainer.removeChild(typingIndicator);
    
    const botMessage = document.createElement('div');
    botMessage.className = 'chatbot-message bot-message';
    
    // Generate contextual response
    const response = generateAIResponse(question, context, selectedSubject, plans);
    botMessage.innerHTML = `<p><strong>AI Assistant:</strong> ${response}</p>`;
    messagesContainer.appendChild(botMessage);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }, 1000);
}

function generateAIResponse(question, context, subject, plans) {
  // Enhanced AI response generator with comprehensive question handling
  const q = question.toLowerCase();
  const currentDate = new Date();
  
  // ==================== EXAM & TEST QUESTIONS ====================
  if(q.includes('exam') || q.includes('test') || q.includes('when is')) {
    if(subject) {
      const plan = plans.find(p => p.subjectName === subject);
      if(plan && plan.examDate) {
        const daysLeft = Math.ceil((new Date(plan.examDate) - currentDate) / (1000 * 60 * 60 * 24));
        const hoursToStudy = plan.hours * Math.max(0, daysLeft);
        return `Your ${subject} exam is on ${formatDate(plan.examDate)} (${daysLeft} days away). You have ${hoursToStudy} hours of planned study time. My advice: 1) Focus on weak areas first, 2) Practice mock tests, 3) Review important formulas, 4) Get adequate sleep. You've got this! 💪`;
      }
      return `No exam date set for ${subject}. Set one to create a structured study plan! This will help me give you better time management recommendations.`;
    }
    return `You have ${plans.length} study subjects. Let me know which subject's exam you're asking about to give more specific advice!`;
  }

  // ==================== STUDY STRATEGY & TIME MANAGEMENT ====================
  if(q.includes('how to study') || q.includes('study strategy') || q.includes('better study') || q.includes('improve') || q.includes('productivity') || q.includes('efficient')) {
    let strategies = [
      '📌 **Active Recall**: Test yourself frequently on the material',
      '🔄 **Spaced Repetition**: Review topics at increasing intervals',
      '📝 **Feynman Technique**: Teach concepts to someone in simple terms',
      '⏱️ **Pomodoro Technique**: Study 25 mins, break 5 mins (Repeat)',
      '📚 **Mind Mapping**: Create visual connections between concepts',
      '🎯 **Goal Setting**: Break large topics into smaller milestones'
    ];
    return `Great question! Here are 6 proven study strategies:\n\n${strategies.join('\n')}\n\nTry combining 2-3 methods and track which works best for you! 🎓`;
  }

  // ==================== TIME & SCHEDULE QUESTIONS ====================
  if(q.includes('schedule') || q.includes('plan') || q.includes('how many') || q.includes('hours') || q.includes('daily')) {
    if(subject) {
      const plan = plans.find(p => p.subjectName === subject);
      if(plan) {
        const daysLeft = plan.examDate ? Math.ceil((new Date(plan.examDate) - currentDate) / (1000 * 60 * 60 * 24)) : plan.days;
        const totalRequiredHours = plan.hours * daysLeft;
        const completedHours = plan.completedHours || 0;
        const remainingHours = Math.max(0, totalRequiredHours - completedHours);
        
        return `📊 **${subject} Study Plan Summary**:\n\n✅ Daily Goal: ${plan.hours} hours/day\n📅 Duration: ${plan.days} days\n📈 Total Hours: ${totalRequiredHours} hours\n📉 Remaining: ${remainingHours} hours\n⏰ Period: ${formatDate(plan.startDate)} to ${formatDate(plan.endDate)}\n\nYou're on track! Consistency is key. ${remainingHours === 0 ? "You've completed the planned hours! 🎉" : "Keep going!"}`;
      }
    }
    const totalStudyHours = plans.reduce((sum, p) => sum + (p.hours * p.days), 0);
    return `You have ${plans.length} active study plan(s) with a total of ${totalStudyHours} planned study hours. Which subject would you like detailed timing for?`;
  }

  // ==================== TOPIC & CHAPTER QUESTIONS ====================
  if(q.includes('topic') || q.includes('chapter') || q.includes('section') || q.includes('module') || q.includes('unit')) {
    if(subject) {
      const plan = plans.find(p => p.subjectName === subject);
      if(plan && plan.topics && plan.topics.length > 0) {
        const completedTopics = plan.topics.filter(t => t.status === 'Completed').length;
        const topicsList = plan.topics.map(t => `${t.name} (${t.status})`).join('\n  ');
        return `📚 **${subject} Topics** (${completedTopics}/${plan.topics.length} done):\n\n  ${topicsList}\n\nFocus on incomplete topics. Need help with a specific one?`;
      }
      return `No topics scheduled yet for ${subject}. Upload study materials or manually add topics to organize your learning better!`;
    }
    return `Topics help break down your subject into manageable pieces. Select a subject above to see your topics and track progress!`;
  }

  // ==================== MATERIAL & RESOURCE QUESTIONS ====================
  if(q.includes('material') || q.includes('pdf') || q.includes('notes') || q.includes('file') || q.includes('resource') || q.includes('book') || q.includes('reference')) {
    if(subject) {
      const plan = plans.find(p => p.subjectName === subject);
      if(plan && plan.materials && plan.materials.length > 0) {
        const materialsList = plan.materials.map(m => `• ${m.name}`).join('\n');
        return `📄 **${subject} Materials** (${plan.materials.length} files):\n\n${materialsList}\n\nTip: Focus on one material at a time. Read actively - highlight, annotate, and make notes! 🎯`;
      }
      return `No materials uploaded yet for ${subject}. Upload PDFs, documents, or notes to get started. I'll help you organize them!`;
    }
    return `Upload study materials for any subjecteducation in the file upload section. Formats: PDF, Word, TXT, Images, Videos, and more!`;
  }

  // ==================== DIFFICULTY & WEAK AREAS ====================
  if(q.includes('difficult') || q.includes('hard') || q.includes('struggle') || q.includes('weak') || q.includes('confused') || q.includes('help with')) {
    if(subject) {
      return `I understand ${subject} can be challenging! Here's my guide:\n\n1️⃣ **Identify**: What specific concept confuses you?\n2️⃣ **Break it down**: Learn prerequisites first\n3️⃣ **Multiple sources**: YouTube videos, textbooks, articles\n4️⃣ **Practice**: Solve similar problems repeatedly\n5️⃣ **Teach back**: Explain it to someone\n6️⃣ **Ask for help**: Use the help & support section\n\nWhat specific topic would you like help with?`;
    }
    return `Struggling with something? Tell me which subject and topic, and I'll provide specific strategies and resources!`;
  }

  // ==================== MOTIVATION & MENTAL HEALTH ====================
  if(q.includes('motivat') || q.includes('demorali') || q.includes('tired') || q.includes('stressed') || q.includes('overwhelm') || q.includes('pressure') || q.includes('confidence')) {
    return `I get it - studying can feel overwhelming! 💪 Here's my advice:\n\n✨ **Quick Wins**: Complete one small topic today\n🎯 **Progress Tracking**: Celebrate small improvements\n🌟 **Perspective**: You're already taking action by studying!\n☕ **Self-care**: Take breaks, sleep well, eat healthy\n💬 **Talk it out**: Share your concerns\n🎊 **Celebrate**: Acknowledge your effort, not just results\n\nRemember: Progress > Perfection. You're doing great! 🙌`;
  }

  // ==================== MEMORY & RETENTION ====================
  if(q.includes('remember') || q.includes('memorize') || q.includes('sharp') || q.includes('retention') || q.includes('forget')) {
    return `🧠 **Memory & Retention Techniques**:\n\n🔗 **Association**: Link new info to existing knowledge\n🖼️ **Visualization**: Create mental images of concepts\n📣 **Elaboration**: Explain WHY, not just WHAT\n🔄 **Retrieval**: Test yourself without looking\n😴 **Sleep**: Essential for memory consolidation (8+ hrs)\n🏃 **Exercise**: Improves brain health & focus\n🎵 **Mnemonics**: Use songs, acronyms, storytelling\n\nBest retention happens with active engagement + time!`;
  }

  // ==================== QUIZ & PRACTICE QUESTIONS ====================
  if(q.includes('quiz') || q.includes('practice') || q.includes('mock') || q.includes('question') || q.includes('test yourself')) {
    return `🎯 **Practice Recommendations**:\n\n1. Start with concept review (reread notes)\n2. Do practice problems from multiple sources\n3. Take timed mock tests to simulate exam conditions\n4. Review wrong answers thoroughly\n5. Redo difficult problems until mastered\n\nIf you want to generate quizzes, I can help! Just tell me the topic. What subject would you like to practice?`;
  }

  // ==================== ANALYSIS & PROGRESS ====================
  if(q.includes('analysis') || q.includes('progress') || q.includes('performance') || q.includes('how am i') || q.includes('statistics') || q.includes('tracking')) {
    if(subject) {
      const plan = plans.find(p => p.subjectName === subject);
      if(plan) {
        const completedTopics = (plan.topics || []).filter(t => t.status === 'Completed').length;
        const totalTopics = (plan.topics || []).length;
        const completionRate = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;
        return `📊 **${subject} Progress Report**:\n\n✅ Topics Completed: ${completedTopics}/${totalTopics} (${completionRate}%)\n📈 Completion Rate: ${completionRate}%\n📅 Study Period: ${formatDate(plan.startDate)} to ${formatDate(plan.endDate)}\n⏱️ Daily Hours: ${plan.hours} hours\n\n${completionRate >= 75 ? "Excellent progress! 🌟" : completionRate >= 50 ? "Good progress! Keep it up! 💪" : "You're on your way! Maintain your momentum! 🚀"}`;
      }
    }
    return `Select a subject to see your progress analysis, completion rates, and performance insights!`;
  }

  // ==================== EMERGENCY MODE ====================
  if(q.includes('emergency') || q.includes('last minute') || q.includes('crunch') || q.includes('urgent') || q.includes('tomorrow')) {
    return `⚡ **Emergency Study Mode Guide**:\n\n🎯 **Prioritize**: Focus on high-point topics only\n💯 **Concepts**: Understand main ideas, skip details\n🔑 **Key Formulas**: Memorize essential formulas\n📝 **Quick Notes**: Create quick reference sheets\n⏰ **Time Management**: Study your weakest areas first\n😤 **Be Realistic**: Aim for pass, not perfect\n\nEmergency mode pushed? Let me know your subject and I'll help you create a crash study plan! 🚀`;
  }

  // ==================== JAI & FEATURES ====================
  if(q.includes('what can') || q.includes('how can') || q.includes('feature') || q.includes('capable') || q.includes('help') || q.includes('do')) {
    return `🤖 **Zephyr AI Capabilities**:\n\n💬 Answer study-related questions\n📊 Analyze your progress & performance\n🎯 Suggest study strategies\n⏰ Help with time management\n📚 Recommend learning techniques\n🚨 Create emergency study plans\n🧠 Memory & retention tips\n💪 Motivation & encouragement\n\nJust ask me anything about studying! I'm here to help you succeed. 🌟`;
  }

  // ==================== GENERAL/FALLBACK RESPONSE ====================
  return `Great question about: "${question}"\n\n${context}I can help with:\n✅ Exam dates & planning\n✅ Study strategies\n✅ Progress analysis\n✅ Time management\n✅ Difficult topics\n✅ Motivation & tips\n\nFor more detailed help, select a specific subject and ask away! 🎓`;
}

function formatDate(dateString) {
  if(!dateString) return 'Not set';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric' 
  });
}

// Analysis Functions
function viewAnalysis(planId) {
  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  const plan = plans.find(p => p.id === planId);
  
  if(!plan) {
    alert('Plan not found');
    return;
  }

  const modal = document.getElementById('analysisModal');
  const modalContent = document.getElementById('analysisContent');
  const modalSubjectName = document.getElementById('analysisSubjectName');
  
  modalSubjectName.textContent = `${plan.subjectName} - Progress Analysis`;

  // Calculate statistics
  const totalTopics = plan.topics ? plan.topics.length : 0;
  const completedTopics = plan.topics ? plan.topics.filter(t => t.status === 'Completed').length : 0;
  const revisedTopics = plan.topics ? plan.topics.filter(t => t.revised === true).length : 0;
  const remainingTopics = totalTopics - completedTopics;
  
  // Calculate page-based statistics
  let totalPages = 0;
  let pagesRead = 0;
  if(plan.materials && plan.materials.length > 0) {
    plan.materials.forEach(material => {
      const materialPages = material.totalPages || 0;
      const materialRead = material.pagesRead ? material.pagesRead.length : 0;
      totalPages += materialPages;
      pagesRead += materialRead;
    });
  }
  const pageCompletionPercentage = totalPages > 0 ? Math.round((pagesRead / totalPages) * 100) : 0;
  
  const completionPercentage = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;
  const revisionPercentage = totalTopics > 0 ? Math.round((revisedTopics / totalTopics) * 100) : 0;
  const remainingPercentage = 100 - completionPercentage;

  let html = `
    <div class="analysis-container">
      <div class="stats-grid">
        <div class="stat-card">
          <h3>Completion Rate</h3>
          <div class="percentage-circle" style="background: conic-gradient(#28a745 0deg, #28a745 ${completionPercentage * 3.6}deg, #e9ecef ${completionPercentage * 3.6}deg, #e9ecef 360deg);">
            <div class="percentage-value">${completionPercentage}%</div>
            <div class="percentage-label">${completedTopics} / ${totalTopics} Topics</div>
          </div>
        </div>
        <div class="stat-card">
          <h3>Revision Rate</h3>
          <div class="percentage-circle revision" style="background: conic-gradient(#20c997 0deg, #20c997 ${revisionPercentage * 3.6}deg, #e9ecef ${revisionPercentage * 3.6}deg, #e9ecef 360deg);">
            <div class="percentage-value">${revisionPercentage}%</div>
            <div class="percentage-label">${revisedTopics} / ${totalTopics} Revised</div>
          </div>
        </div>
        ${totalPages > 0 ? `
        <div class="stat-card">
          <h3>Page Completion</h3>
          <div class="percentage-circle pages" style="background: conic-gradient(#667eea 0deg, #667eea ${pageCompletionPercentage * 3.6}deg, #e9ecef ${pageCompletionPercentage * 3.6}deg, #e9ecef 360deg);">
            <div class="percentage-value">${pageCompletionPercentage}%</div>
            <div class="percentage-label">${pagesRead} / ${totalPages} Pages</div>
          </div>
        </div>
        ` : ''}
      </div>

      <div class="progress-chart-container">
        <canvas id="progressChart"></canvas>
      </div>

      <div class="progress-breakdown">
        <h3>Progress Breakdown</h3>
        <div class="progress-bar-container">
          <div class="progress-label">
            <span>Completed (Green)</span>
            <span>${completedTopics} topics</span>
          </div>
          <div class="progress-bar">
            <div class="progress-segment completed-segment" style="width: ${completionPercentage}%"></div>
          </div>
        </div>
        <div class="progress-bar-container">
          <div class="progress-label">
            <span>Revised (Dark Green)</span>
            <span>${revisedTopics} topics</span>
          </div>
          <div class="progress-bar">
            <div class="progress-segment revised-segment" style="width: ${revisionPercentage}%"></div>
          </div>
        </div>
        <div class="progress-bar-container">
          <div class="progress-label">
            <span>Remaining (Red)</span>
            <span>${remainingTopics} topics</span>
          </div>
          <div class="progress-bar">
            <div class="progress-segment remaining-segment" style="width: ${remainingPercentage}%"></div>
          </div>
        </div>
        ${totalPages > 0 ? `
        <div class="progress-bar-container">
          <div class="progress-label">
            <span>Pages Read (Blue)</span>
            <span>${pagesRead} / ${totalPages} pages</span>
          </div>
          <div class="progress-bar">
            <div class="progress-segment pages-segment" style="width: ${pageCompletionPercentage}%"></div>
          </div>
        </div>
        ` : ''}
      </div>

      <div class="topics-status-list">
        <h3>Topic Status</h3>
        <table class="analysis-table">
          <thead>
            <tr>
              <th>Topic Name</th>
              <th>Status</th>
              <th>Revised</th>
              <th>Hours</th>
            </tr>
          </thead>
          <tbody>
  `;

  if(plan.topics && plan.topics.length > 0) {
    plan.topics.forEach(topic => {
      const statusBadge = topic.status === 'Completed' 
        ? '<span class="status-badge completed-badge">Completed</span>' 
        : '<span class="status-badge pending-badge">Pending</span>';
      const revisedBadge = topic.revised 
        ? '<span class="status-badge revised-badge">✓ Revised</span>' 
        : '<span class="status-badge not-revised-badge">Not Revised</span>';
      
      html += `
        <tr>
          <td>${escapeHtml(topic.name)}</td>
          <td>${statusBadge}</td>
          <td>${revisedBadge}</td>
          <td>${topic.studyHours} hrs</td>
        </tr>
      `;
    });
  } else {
    html += `<tr><td colspan="4" style="text-align:center; color:#999;">No topics available</td></tr>`;
  }

  html += `
          </tbody>
        </table>
      </div>
    </div>
  `;

  modalContent.innerHTML = html;
  modal.style.display = 'block';

  // Draw chart after modal is displayed
  setTimeout(() => {
    drawProgressChart(completedTopics, revisedTopics, remainingTopics, pagesRead, totalPages);
  }, 100);
}

function drawProgressChart(completed, revised, remaining, pagesRead = 0, totalPages = 0) {
  const canvas = document.getElementById('progressChart');
  if(!canvas) return;

  const ctx = canvas.getContext('2d');
  
  // Destroy existing chart if it exists
  if(window.progressChartInstance) {
    window.progressChartInstance.destroy();
  }

  // Prepare data - include pages if available
  const labels = ['Completed Topics', 'Revised Topics', 'Remaining Topics'];
  const data = [completed, revised, remaining];
  const colors = ['#28a745', '#20c997', '#dc3545'];
  
  // Add pages data if available
  if(totalPages > 0) {
    labels.push('Pages Read');
    data.push(pagesRead);
    colors.push('#667eea');
  }

  window.progressChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: data,
        backgroundColor: colors,
        borderWidth: 2,
        borderColor: '#fff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            padding: 15,
            font: {
              size: 14
            }
          }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const label = context.label || '';
              const value = context.parsed || 0;
              const total = data.reduce((a, b) => a + b, 0);
              const percentage = total > 0 ? Math.round((value / total) * 100) : 0;
              const unit = label.includes('Pages') ? 'pages' : 'topics';
              return `${label}: ${value} ${unit} (${percentage}%)`;
            }
          }
        }
      }
    }
  });
}

function closeAnalysisModal() {
  document.getElementById('analysisModal').style.display = 'none';
  if(window.progressChartInstance) {
    window.progressChartInstance.destroy();
    window.progressChartInstance = null;
  }
}

// Emergency Study Mode Functions
function openEmergencyMode(planId) {
  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  const plan = plans.find(p => p.id === planId);
  
  if(!plan) {
    alert('Plan not found');
    return;
  }

  const modal = document.getElementById('emergencyModal');
  const modalContent = document.getElementById('emergencyContent');
  const modalSubjectName = document.getElementById('emergencySubjectName');
  
  modalSubjectName.textContent = `🚨 Emergency Study Mode - ${plan.subjectName}`;

  // Get revised topics, formulas, and FAQs
  const revisedTopics = plan.topics ? plan.topics.filter(t => t.revised === true) : [];
  const formulas = plan.formulas || [];
  const faqs = plan.faqs || [];

  // Calculate days until exam
  let daysUntilExam = 'N/A';
  if(plan.examDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const examDate = new Date(plan.examDate);
    examDate.setHours(0, 0, 0, 0);
    const diffTime = examDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    daysUntilExam = diffDays > 0 ? diffDays : 'Today';
  }

  let html = `
    <div class="emergency-container">
      <div class="emergency-alert">
        <h3>⚠️ Exam in ${daysUntilExam} days!</h3>
        <p>Focus on revised content, key formulas, and frequently asked questions.</p>
      </div>

      <div class="emergency-tabs">
        <button class="tab-btn active" onclick="showEmergencyTab('revised')">Revised Topics</button>
        <button class="tab-btn" onclick="showEmergencyTab('formulas')">Key Formulas</button>
        <button class="tab-btn" onclick="showEmergencyTab('faqs')">Frequently Asked Questions</button>
        <button class="tab-btn" onclick="showEmergencyTab('add')">Add Content</button>
      </div>

      <!-- Revised Topics Tab -->
      <div id="emergency-revised" class="emergency-tab-content active">
        <h3>Revised Topics (${revisedTopics.length})</h3>
        ${revisedTopics.length > 0 ? `
          <div class="revised-topics-list">
            ${revisedTopics.map(topic => `
              <div class="emergency-item">
                <h4>${escapeHtml(topic.name)}</h4>
                <p><strong>Study Hours:</strong> ${topic.studyHours} hrs</p>
                <p><strong>Revised on:</strong> ${formatDate(topic.revisionDate || topic.endDate)}</p>
              </div>
            `).join('')}
          </div>
        ` : '<p class="empty-message">No revised topics yet. Start revising to see them here!</p>'}
      </div>

      <!-- Formulas Tab -->
      <div id="emergency-formulas" class="emergency-tab-content">
        <h3>Key Formulas & Syntax</h3>
        ${formulas.length > 0 ? `
          <div class="formulas-list">
            ${formulas.map((formula, index) => `
              <div class="emergency-item formula-item">
                <div class="formula-header">
                  <h4>${escapeHtml(formula.title)}</h4>
                  <button onclick="deleteFormula(${planId}, ${index})" class="delete-icon-btn">×</button>
                </div>
                <div class="formula-content">${escapeHtml(formula.content)}</div>
                ${formula.description ? `<p class="formula-desc">${escapeHtml(formula.description)}</p>` : ''}
              </div>
            `).join('')}
          </div>
        ` : '<p class="empty-message">No formulas added yet. Add key formulas in the "Add Content" tab.</p>'}
      </div>

      <!-- FAQs Tab -->
      <div id="emergency-faqs" class="emergency-tab-content">
        <h3>Frequently Asked Questions (Previous Papers)</h3>
        ${faqs.length > 0 ? `
          <div class="faqs-list">
            ${faqs.map((faq, index) => `
              <div class="emergency-item faq-item">
                <div class="faq-header">
                  <h4>Q${index + 1}: ${escapeHtml(faq.question)}</h4>
                  <button onclick="deleteFAQ(${planId}, ${index})" class="delete-icon-btn">×</button>
                </div>
                <div class="faq-answer"><strong>Answer:</strong> ${escapeHtml(faq.answer)}</div>
                ${faq.year ? `<p class="faq-year"><strong>From:</strong> ${faq.year} Paper</p>` : ''}
              </div>
            `).join('')}
          </div>
        ` : '<p class="empty-message">No FAQs added yet. Add frequently asked questions from previous papers in the "Add Content" tab.</p>'}
      </div>

      <!-- Add Content Tab -->
      <div id="emergency-add" class="emergency-tab-content">
        <h3>Add Key Content</h3>
        
        <div class="add-content-section">
          <h4>Add Formula/Syntax</h4>
          <input type="text" id="formulaTitle" placeholder="Formula/Syntax Title" class="emergency-input">
          <textarea id="formulaContent" placeholder="Enter formula or syntax (e.g., E=mc², int main() {...})" class="emergency-textarea"></textarea>
          <input type="text" id="formulaDescription" placeholder="Description (optional)" class="emergency-input">
          <button onclick="addFormula(${planId})" class="emergency-add-btn">Add Formula</button>
        </div>

        <div class="add-content-section">
          <h4>Add Frequently Asked Question</h4>
          <textarea id="faqQuestion" placeholder="Question from previous paper" class="emergency-textarea"></textarea>
          <textarea id="faqAnswer" placeholder="Answer/Solution" class="emergency-textarea"></textarea>
          <input type="text" id="faqYear" placeholder="Year/Paper Reference (optional)" class="emergency-input">
          <button onclick="addFAQ(${planId})" class="emergency-add-btn">Add FAQ</button>
        </div>
      </div>
    </div>
  `;

  modalContent.innerHTML = html;
  modal.style.display = 'block';
}

function showEmergencyTab(tabName) {
  // Hide all tabs
  document.querySelectorAll('.emergency-tab-content').forEach(tab => {
    tab.classList.remove('active');
  });
  
  // Remove active class from all buttons
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  
  // Show selected tab
  document.getElementById(`emergency-${tabName}`).classList.add('active');
  
  // Add active class to clicked button
  event.target.classList.add('active');
}

function addFormula(planId) {
  const title = document.getElementById('formulaTitle').value.trim();
  const content = document.getElementById('formulaContent').value.trim();
  const description = document.getElementById('formulaDescription').value.trim();

  if(!title || !content) {
    alert('Please enter formula title and content');
    return;
  }

  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  const planIndex = plans.findIndex(p => p.id === planId);
  
  if(planIndex === -1) return;

  if(!plans[planIndex].formulas) {
    plans[planIndex].formulas = [];
  }

  plans[planIndex].formulas.push({
    title: title,
    content: content,
    description: description,
    addedDate: new Date().toISOString().split('T')[0]
  });

  localStorage.setItem('studyPlans', JSON.stringify(plans));
  openEmergencyMode(planId); // Refresh view
}

function deleteFormula(planId, index) {
  if(!confirm('Delete this formula?')) return;

  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  const planIndex = plans.findIndex(p => p.id === planId);
  
  if(planIndex === -1) return;

  plans[planIndex].formulas.splice(index, 1);
  localStorage.setItem('studyPlans', JSON.stringify(plans));
  openEmergencyMode(planId); // Refresh view
}

function addFAQ(planId) {
  const question = document.getElementById('faqQuestion').value.trim();
  const answer = document.getElementById('faqAnswer').value.trim();
  const year = document.getElementById('faqYear').value.trim();

  if(!question || !answer) {
    alert('Please enter both question and answer');
    return;
  }

  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  const planIndex = plans.findIndex(p => p.id === planId);
  
  if(planIndex === -1) return;

  if(!plans[planIndex].faqs) {
    plans[planIndex].faqs = [];
  }

  plans[planIndex].faqs.push({
    question: question,
    answer: answer,
    year: year || null,
    addedDate: new Date().toISOString().split('T')[0]
  });

  localStorage.setItem('studyPlans', JSON.stringify(plans));
  openEmergencyMode(planId); // Refresh view
}

function deleteFAQ(planId, index) {
  if(!confirm('Delete this FAQ?')) return;

  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  const planIndex = plans.findIndex(p => p.id === planId);
  
  if(planIndex === -1) return;

  plans[planIndex].faqs.splice(index, 1);
  localStorage.setItem('studyPlans', JSON.stringify(plans));
  openEmergencyMode(planId); // Refresh view
}

function closeEmergencyModal() {
  document.getElementById('emergencyModal').style.display = 'none';
}

window.onclick = function(event) {
  const subjectModal = document.getElementById('subjectModal');
  const analysisModal = document.getElementById('analysisModal');
  const emergencyModal = document.getElementById('emergencyModal');
  const quizModal = document.getElementById('quizModal');
  const studyViewerModal = document.getElementById('studyViewerModal');
  const helpModal = document.getElementById('helpModal');
  
  if(event.target == subjectModal) {
    subjectModal.style.display = 'none';
  }
  if(event.target == analysisModal) {
    closeAnalysisModal();
  }
  if(event.target == emergencyModal) {
    closeEmergencyModal();
  }
  if(event.target == quizModal) {
    closeQuizModal();
  }
  if(event.target == studyViewerModal) {
    closeStudyViewer();
  }
  if(event.target == helpModal) {
    closeHelpModal();
  }
}

// Timer and Study Session Functions
function updateSessionDropdowns() {
  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  const subjectSelect = document.getElementById('sessionSubjectSelect');
  const topicSelect = document.getElementById('sessionTopicSelect');
  
  if(!subjectSelect) return;

  // Clear and populate subject dropdown
  subjectSelect.innerHTML = '<option value="">Select Subject for Session</option>';
  plans.forEach(plan => {
    const option = document.createElement('option');
    option.value = plan.id;
    option.textContent = plan.subjectName;
    subjectSelect.appendChild(option);
  });

  // Update topics when subject changes
  subjectSelect.addEventListener('change', function() {
    const planId = parseInt(this.value);
    if(!planId) {
      topicSelect.innerHTML = '<option value="">Select Topic (Optional)</option>';
      return;
    }
    
    const plan = plans.find(p => p.id === planId);
    topicSelect.innerHTML = '<option value="">Select Topic (Optional)</option>';
    
    if(plan && plan.topics) {
      plan.topics.forEach(topic => {
        const option = document.createElement('option');
        option.value = topic.id;
        option.textContent = topic.name;
        topicSelect.appendChild(option);
      });
    }
  });
}

function startStudySession() {
  const subjectSelect = document.getElementById('sessionSubjectSelect');
  const topicSelect = document.getElementById('sessionTopicSelect');
  
  if(!subjectSelect || !subjectSelect.value) {
    alert('Please select a subject to start study session');
    return;
  }

  currentSessionSubject = parseInt(subjectSelect.value);
  currentSessionTopic = topicSelect.value ? parseInt(topicSelect.value) : null;
  
  studyStartTime = Date.now();
  studyElapsedTime = 0;
  isBreakActive = false;
  isPaused = false;
  lastBreakCheck = 0;

  // Show/hide buttons
  document.getElementById('startTimerBtn').classList.add('hidden');
  document.getElementById('pauseTimerBtn').classList.remove('hidden');
  document.getElementById('stopTimerBtn').classList.remove('hidden');
  document.getElementById('breakIndicator').classList.add('hidden');

  // Start timer
  studyTimer = setInterval(() => {
    if(!isPaused && !isBreakActive) {
      studyElapsedTime++;
      checkBreakNeeded();
    }
  }, 1000);

  updateTimerDisplay();
}

function pauseTimer() {
  isPaused = true;
  document.getElementById('pauseTimerBtn').classList.add('hidden');
  document.getElementById('resumeTimerBtn').classList.remove('hidden');
}

function resumeTimer() {
  isPaused = false;
  document.getElementById('pauseTimerBtn').classList.remove('hidden');
  document.getElementById('resumeTimerBtn').classList.add('hidden');
}

function stopTimer() {
  if(confirm('Stop current study session? Progress will be saved.')) {
    clearInterval(studyTimer);
    clearInterval(breakTimer);
    
    const studyMinutes = Math.floor(studyElapsedTime / 60);
    
    // Check if topic was completed (if study time >= topic study hours)
    if(currentSessionTopic && studyMinutes > 0) {
      const shouldShowQuiz = confirm(`You studied for ${studyMinutes} minutes. Would you like to take a quiz on this topic?`);
      if(shouldShowQuiz) {
        startQuiz(currentSessionSubject, currentSessionTopic);
      }
    }

    // Reset timer
    studyElapsedTime = 0;
    breakElapsedTime = 0;
    isBreakActive = false;
    isPaused = false;
    studyStartTime = null;
    currentSessionSubject = null;
    currentSessionTopic = null;

    // Reset UI
    document.getElementById('startTimerBtn').classList.remove('hidden');
    document.getElementById('pauseTimerBtn').classList.add('hidden');
    document.getElementById('resumeTimerBtn').classList.add('hidden');
    document.getElementById('stopTimerBtn').classList.add('hidden');
    document.getElementById('breakIndicator').classList.add('hidden');
    document.getElementById('timerStatus').textContent = 'Ready to Start';
    updateTimerDisplay();
  }
}

let lastBreakCheck = 0;
function checkBreakNeeded() {
  const studyMinutes = Math.floor(studyElapsedTime / 60);
  
  // Check if study session is more than 30 minutes and hasn't checked for break in last minute
  if(studyMinutes >= 30 && studyMinutes !== lastBreakCheck && !isBreakActive) {
    lastBreakCheck = studyMinutes;
    
    // Check if exam is near (within 7 days)
    const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
    const plan = plans.find(p => p.id === currentSessionSubject);
    const breakDuration = isExamNear(plan) ? 5 : 10; // 5 mins if exam near, 10 mins otherwise
    
    // Only trigger break every 30 minutes
    if(studyMinutes % 30 === 0) {
      startBreak(breakDuration);
    }
  }
}

function isExamNear(plan) {
  if(!plan || !plan.examDate) return false;
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const examDate = new Date(plan.examDate);
  examDate.setHours(0, 0, 0, 0);
  const daysUntilExam = Math.ceil((examDate - today) / (1000 * 60 * 60 * 24));
  
  return daysUntilExam <= 7;
}

function startBreak(durationMinutes) {
  isBreakActive = true;
  isPaused = true;
  breakElapsedTime = durationMinutes * 60; // Convert to seconds
  
  document.getElementById('breakIndicator').classList.remove('hidden');
  document.getElementById('pauseTimerBtn').classList.add('hidden');
  document.getElementById('resumeTimerBtn').classList.add('hidden');
  document.getElementById('timerStatus').textContent = `Break Time - ${durationMinutes} minutes`;

  // Start break countdown
  breakTimer = setInterval(() => {
    if(breakElapsedTime > 0) {
      breakElapsedTime--;
      updateBreakDisplay();
    } else {
      endBreak();
    }
  }, 1000);

  updateBreakDisplay();
}

function updateBreakDisplay() {
  const minutes = Math.floor(breakElapsedTime / 60);
  const seconds = breakElapsedTime % 60;
  const breakText = document.querySelector('.break-text');
  if(breakText) {
    breakText.textContent = `Break Time - Timer Paused (${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')} remaining)`;
  }
}

function endBreak() {
  clearInterval(breakTimer);
  isBreakActive = false;
  isPaused = false;
  breakElapsedTime = 0;
  
  document.getElementById('breakIndicator').classList.add('hidden');
  document.getElementById('pauseTimerBtn').classList.remove('hidden');
  document.getElementById('timerStatus').textContent = 'Study Session Active';
  
  alert('Break time is over! Time to get back to studying! 🎯');
}

function updateTimerDisplay() {
  if(!studyStartTime && studyElapsedTime === 0) {
    document.getElementById('timerDisplay').querySelector('.timer-time').textContent = '00:00:00';
    return;
  }

  const totalSeconds = studyElapsedTime;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const timeString = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  document.getElementById('timerDisplay').querySelector('.timer-time').textContent = timeString;

  if(!isBreakActive && !isPaused) {
    document.getElementById('timerStatus').textContent = 'Study Session Active';
  }
}

// Quiz Functions
async function startQuiz(planId, topicId) {
  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  const plan = plans.find(p => p.id === planId);
  
  if(!plan) {
    alert('Subject not found');
    return;
  }

  const topic = plan.topics ? plan.topics.find(t => t.id === topicId) : null;
  const topicName = topic ? topic.name : 'General';

  const modal = document.getElementById('quizModal');
  const modalContent = document.getElementById('quizContent');
  const modalSubjectName = document.getElementById('quizSubjectName');
  
  modalSubjectName.textContent = `Quiz: ${plan.subjectName} - ${topicName}`;

  // Generate quiz questions based on subject, topic, and PDF content
  const questions = await generateQuizQuestionsFromContent(plan, topicId);
  let currentQuestionIndex = 0;
  let totalMarks = 0; // Total marks earned
  let userAnswers = [];
  const marksPerQuestion = 1; // +1 mark for correct
  const negativeMarks = 0.25; // -0.25 mark for wrong answer

  function displayQuestion() {
    if(currentQuestionIndex >= questions.length) {
      showQuizResults();
      return;
    }

    const question = questions[currentQuestionIndex];
    let html = `
      <div class="quiz-container">
        <div class="quiz-progress">
          Question ${currentQuestionIndex + 1} of ${questions.length}
          <div class="progress-bar-quiz">
            <div class="progress-fill" style="width: ${((currentQuestionIndex + 1) / questions.length) * 100}%"></div>
          </div>
        </div>
        <div class="quiz-question">
          <h3>${escapeHtml(question.question)}</h3>
        </div>
        <div class="quiz-options">
    `;

    question.options.forEach((option, index) => {
      html += `
        <button class="quiz-option-btn" onclick="selectAnswer(${index}, ${currentQuestionIndex})">
          ${escapeHtml(option)}
        </button>
      `;
    });

    html += `
        </div>
        <div id="quizFeedback" class="quiz-feedback"></div>
      </div>
    `;

    modalContent.innerHTML = html;
    modal.style.display = 'block';
  }

  window.selectAnswer = function(optionIndex, questionIndex) {
    const question = questions[questionIndex];
    const isCorrect = optionIndex === question.correctAnswer;
    
    // Calculate marks
    let marksEarned = 0;
    if(isCorrect) {
      marksEarned = marksPerQuestion;
      totalMarks += marksPerQuestion;
    } else {
      marksEarned = -negativeMarks;
      totalMarks -= negativeMarks;
    }
    
    userAnswers.push({ questionIndex, optionIndex, isCorrect, marksEarned });

    // Show feedback
    const feedback = document.getElementById('quizFeedback');
    feedback.innerHTML = `
      <div class="feedback-message ${isCorrect ? 'correct' : 'incorrect'}">
        ${isCorrect ? '✓ Correct!' : '✗ Incorrect. Correct answer: ' + question.options[question.correctAnswer]}
      </div>
    `;

    // Disable all options
    document.querySelectorAll('.quiz-option-btn').forEach(btn => {
      btn.disabled = true;
      if(btn.textContent.trim() === question.options[question.correctAnswer]) {
        btn.classList.add('correct-answer');
      }
      if(btn.textContent.trim() === question.options[optionIndex] && !isCorrect) {
        btn.classList.add('incorrect-answer');
      }
    });

    // Move to next question after 2 seconds
    setTimeout(() => {
      currentQuestionIndex++;
      displayQuestion();
    }, 2000);
  };

  function showQuizResults() {
    const maxMarks = questions.length * marksPerQuestion;
    const percentage = maxMarks > 0 ? Math.round((Math.max(0, totalMarks) / maxMarks) * 100) : 0;
    const correctCount = userAnswers.filter(a => a.isCorrect).length;
    const wrongCount = questions.length - correctCount;
    
    let html = `
      <div class="quiz-results">
        <h2>Quiz Complete! 🎉</h2>
        <div class="results-score">
          <div class="score-circle">
            <div class="score-value">${correctCount}/${questions.length}</div>
            <div class="score-percentage">${percentage}%</div>
          </div>
        </div>
        <div class="marks-display">
          <div class="marks-item">
            <span>Total Marks:</span>
            <span class="marks-value ${totalMarks >= 0 ? 'positive' : 'negative'}">${totalMarks.toFixed(2)} / ${maxMarks.toFixed(2)}</span>
          </div>
          <div class="marks-breakdown">
            <span class="marks-correct">Correct: +${(correctCount * marksPerQuestion).toFixed(2)}</span>
            <span class="marks-wrong">Wrong: -${(wrongCount * negativeMarks).toFixed(2)}</span>
          </div>
        </div>
        <div class="results-message">
          ${percentage >= 80 ? 'Excellent work! Keep it up! 🌟' : 
            percentage >= 60 ? 'Good job! Review the topics you missed. 👍' : 
            'Keep practicing! Review the material again. 💪'}
        </div>
        <button onclick="closeQuizModal()" class="quiz-close-btn">Close</button>
        ${topic ? `<button onclick="markTopicComplete(${planId}, ${topicId}); closeQuizModal();" class="quiz-mark-complete-btn">Mark Topic as Complete</button>` : ''}
      </div>
    `;

    modalContent.innerHTML = html;
  }

  displayQuestion();
}

async function generateQuizQuestionsFromContent(plan, topicId) {
  // Extract text from PDF materials related to the topic
  const topic = plan.topics ? plan.topics.find(t => t.id === topicId) : null;
  if(!topic) {
    return generateGenericQuestions(plan.subjectName, 'General');
  }

  // Find materials related to this topic
  const relatedMaterials = plan.materials ? plan.materials.filter(m => 
    m.topics && m.topics.some(t => t.id === topicId)
  ) : [];

  let extractedText = '';
  
  // Extract text from PDFs (simplified - in production use PDF.js text extraction)
  for(let material of relatedMaterials) {
    if(material.type && material.type.includes('pdf') && material.content) {
      try {
        // Use PDF.js to extract text (simplified version)
        // In production, you'd extract actual text from PDF
        extractedText += ` ${material.name} content related to ${topic.name}. `;
      } catch(e) {
        console.log('Error extracting PDF text:', e);
      }
    } else if(material.content && !material.type.includes('pdf')) {
      // For text files, use the content directly
      try {
        const textResponse = await fetch(material.content);
        const text = await textResponse.text();
        extractedText += text.substring(0, 5000); // Limit text length
      } catch(e) {
        console.log('Error reading text file:', e);
      }
    }
  }

  // Generate questions based on extracted content
  const questions = generateQuestionsFromText(extractedText, plan.subjectName, topic.name);
  
  // Ensure we have at least 10 questions
  while(questions.length < 10) {
    questions.push(...generateGenericQuestions(plan.subjectName, topic.name));
  }
  
  return questions.slice(0, 10); // Return exactly 10 questions
}

function generateQuestionsFromText(text, subjectName, topicName) {
  // Simulate question generation from text
  // In production, use AI API (OpenAI, etc.) to generate questions
  const questions = [];
  
  // Extract keywords from text
  const keywords = extractKeywords(text);
  
  // Generate questions based on keywords (simplified)
  keywords.slice(0, 10).forEach((keyword, index) => {
    questions.push({
      question: `Which of the following best describes "${keyword}" in ${topicName}?`,
      options: [
        `A key concept in ${topicName}`,
        `Related to ${subjectName} principles`,
        `An important term to understand`,
        `All of the above`
      ],
      correctAnswer: 3
    });
  });
  
  return questions.length > 0 ? questions : generateGenericQuestions(subjectName, topicName);
}

function extractKeywords(text) {
  // Simple keyword extraction (in production, use NLP)
  const words = text.toLowerCase().match(/\b[a-z]{4,}\b/g) || [];
  const wordFreq = {};
  words.forEach(word => {
    wordFreq[word] = (wordFreq[word] || 0) + 1;
  });
  return Object.keys(wordFreq).sort((a, b) => wordFreq[b] - wordFreq[a]).slice(0, 20);
}

function generateGenericQuestions(subjectName, topicName) {
  // Generate quiz questions based on subject and topic
  // In a real application, this would use AI to generate questions from uploaded materials
  const subjectLower = subjectName.toLowerCase();
  const topicLower = topicName.toLowerCase();

  const questionBank = {
    'mathematics': {
      'algebra': [
        {
          question: 'What is the value of x in the equation 2x + 5 = 15?',
          options: ['5', '10', '7', '8'],
          correctAnswer: 0
        },
        {
          question: 'Simplify: (x + 3)(x - 3)',
          options: ['x² - 9', 'x² + 9', 'x² - 6x + 9', 'x² + 6x + 9'],
          correctAnswer: 0
        },
        {
          question: 'What is the quadratic formula?',
          options: ['x = (-b ± √(b²-4ac)) / 2a', 'x = b ± √(b²-4ac)', 'x = -b / 2a', 'x = b² - 4ac'],
          correctAnswer: 0
        }
      ],
      'calculus': [
        {
          question: 'What is the derivative of x²?',
          options: ['x', '2x', 'x²', '2'],
          correctAnswer: 1
        },
        {
          question: 'What is the integral of 2x?',
          options: ['x²', 'x² + C', '2x²', 'x'],
          correctAnswer: 1
        }
      ]
    },
    'computer': {
      'programming': [
        {
          question: 'What does HTML stand for?',
          options: ['HyperText Markup Language', 'High Tech Modern Language', 'Home Tool Markup Language', 'Hyperlink Text Markup Language'],
          correctAnswer: 0
        },
        {
          question: 'Which keyword is used to declare a variable in JavaScript?',
          options: ['var, let, or const', 'variable', 'declare', 'def'],
          correctAnswer: 0
        }
      ],
      'data structures': [
        {
          question: 'What is the time complexity of accessing an element in an array?',
          options: ['O(1)', 'O(n)', 'O(log n)', 'O(n²)'],
          correctAnswer: 0
        },
        {
          question: 'Which data structure follows LIFO (Last In First Out) principle?',
          options: ['Queue', 'Stack', 'Array', 'Linked List'],
          correctAnswer: 1
        }
      ]
    }
  };

  // Try to find questions for the specific subject and topic
  let questions = [];
  
  for(let key in questionBank) {
    if(subjectLower.includes(key)) {
      for(let topicKey in questionBank[key]) {
        if(topicLower.includes(topicKey)) {
          questions = questionBank[key][topicKey];
          break;
        }
      }
      if(questions.length > 0) break;
    }
  }

  // If no specific questions found, generate generic questions
  if(questions.length === 0) {
    questions = [
      {
        question: `What is the main concept covered in "${topicName}"?`,
        options: ['I need to review this topic', 'The fundamental principles', 'Basic definitions and examples', 'All of the above'],
        correctAnswer: 3
      },
      {
        question: `Which of the following is most important to remember about "${topicName}"?`,
        options: ['Key formulas and definitions', 'Problem-solving approaches', 'Common mistakes to avoid', 'All are important'],
        correctAnswer: 3
      },
      {
        question: `How confident do you feel about "${topicName}" after studying?`,
        options: ['Very confident', 'Somewhat confident', 'Need more practice', 'Not confident'],
        correctAnswer: 0 // Encouraging answer
      }
    ];
  }

  // Return 10 questions
  const defaultQuestions = [
    {
      question: `What is the main concept covered in "${topicName}"?`,
      options: ['Fundamental principles', 'Advanced techniques', 'Basic definitions', 'All of the above'],
      correctAnswer: 3
    },
    {
      question: `Which of the following is most important to remember about "${topicName}"?`,
      options: ['Key formulas and definitions', 'Problem-solving approaches', 'Common mistakes to avoid', 'All are important'],
      correctAnswer: 3
    },
    {
      question: `In ${subjectName}, "${topicName}" primarily deals with:`,
      options: ['Core concepts', 'Practical applications', 'Theoretical foundations', 'All aspects'],
      correctAnswer: 3
    }
  ];
  
  // Ensure we have 10 questions
  while(questions.length < 10) {
    questions.push(...defaultQuestions);
  }
  
  return questions.slice(0, 10);
}

function closeQuizModal() {
  document.getElementById('quizModal').style.display = 'none';
}

// Help Modal Functions
function openHelpModal() {
  document.getElementById('helpModal').style.display = 'block';
  document.getElementById('helpForm').reset();
  // Pre-fill email with admin email as recipient
  const helpEmailField = document.getElementById('helpEmail');
  if(helpEmailField) {
    helpEmailField.value = '';
  }
  const helpSuccess = document.getElementById('helpSuccess');
  if(helpSuccess) {
    helpSuccess.classList.add('hidden');
  }
  const helpMessageStatus = document.getElementById('helpMessageStatus');
  if(helpMessageStatus) {
    helpMessageStatus.textContent = '';
    helpMessageStatus.classList.add('hidden');
  }
}

function closeHelpModal() {
  document.getElementById('helpModal').style.display = 'none';
}

function submitHelpRequest(event) {
  event.preventDefault();
  
  const name = document.getElementById('helpName').value.trim();
  const email = document.getElementById('helpEmail').value.trim();
  const subject = document.getElementById('helpSubject') ? document.getElementById('helpSubject').value : '';
  const message = document.getElementById('helpMessage').value.trim();

  // Get current user info
  const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
  const userName = currentUser.name || name;
  const userEmail = currentUser.email || email;

  // Create email content
  const emailBody = `
New Help Request from StudyForge AI

Name: ${name}
Email: ${userEmail}
User Account: ${userName} (${userEmail})
Subject: ${subject}

Message:
${message}

---
This message was sent from StudyForge AI Help System
Timestamp: ${new Date().toLocaleString()}
  `;

  // Store help request in localStorage (for admin viewing)
  const helpRequests = JSON.parse(localStorage.getItem('helpRequests') || '[]');
  helpRequests.push({
    id: Date.now(),
    name: name,
    email: userEmail,
    subject: subject,
    message: message,
    timestamp: new Date().toISOString(),
    userId: currentUser.email || 'guest',
    status: 'pending'
  });
  localStorage.setItem('helpRequests', JSON.stringify(helpRequests));

  // For production, use EmailJS or backend service
  // Using mailto as fallback (opens email client)
  const mailtoLink = `mailto:sharantv25@gmail.com?subject=StudyForge AI - ${encodeURIComponent(subject)}&body=${encodeURIComponent(emailBody)}`;
  
  // Try to open email client
  window.location.href = mailtoLink;

  // Show success message
  const statusEl = document.getElementById('helpMessageStatus');
  if(statusEl) {
    statusEl.textContent = 'Message prepared! Your email client should open. If it doesn\'t, please send manually to sharantv25@gmail.com';
    statusEl.style.color = 'green';
    statusEl.classList.remove('hidden');
  }
  
  // Reset form
  document.getElementById('helpForm').reset();
  
  // Clear status after 5 seconds (don't auto-close modal)
  setTimeout(() => {
    if(statusEl) {
      statusEl.textContent = '';
      statusEl.classList.add('hidden');
    }
  }, 5000);
}

// ==================== EMERGENCY STUDY MODE FUNCTIONS ====================
function activateEmergencyMode() {
  const emergencySubjectSelect = document.getElementById('emergencySubjectSelect');
  if(!emergencySubjectSelect.value) {
    alert('Please select a subject first');
    return;
  }

  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  const selectedSubject = emergencySubjectSelect.value;
  const plan = plans.find(p => p.id === parseInt(selectedSubject));

  if(!plan) {
    alert('Subject not found');
    return;
  }

  // Open emergency modal and populate with crash study plan
  const modal = document.getElementById('emergencyModal');
  const emergencyContent = document.getElementById('emergencyContent');
  
  let emergencyHTML = `
    <div class="emergency-plan">
      <h3>🚨 Emergency Study Plan for ${plan.subjectName}</h3>
      <div class="emergency-stats">
  `;

  // Calculate emergency stats
  const daysLeft = plan.examDate ? Math.ceil((new Date(plan.examDate) - new Date()) / (1000 * 60 * 60 * 24)) : 1;
  const totalTopics = (plan.topics || []).length;
  const completedTopics = (plan.topics || []).filter(t => t.status === 'Completed').length;
  const remainingTopics = totalTopics - completedTopics;
  const topicsPerDay = Math.ceil(remainingTopics / Math.max(1, daysLeft));

  emergencyHTML += `
        <div class="emergency-stat">
          <span class="stat-label">Days Until Exam:</span>
          <span class="stat-value">${daysLeft} days</span>
        </div>
        <div class="emergency-stat">
          <span class="stat-label">Remaining Topics:</span>
          <span class="stat-value">${remainingTopics} / ${totalTopics}</span>
        </div>
        <div class="emergency-stat">
          <span class="stat-label">Topics/Day Required:</span>
          <span class="stat-value">${topicsPerDay}</span>
        </div>
      </div>

      <div class="emergency-advice">
        <h4>⚡ Quick Action Plan:</h4>
        <ol>
          <li><strong>Prioritize</strong>: Focus on high-weightage topics first</li>
          <li><strong>Skip Details</strong>: Learn main concepts, not minute details</li>
          <li><strong>Key Formulas</strong>: Memorize essential equations/formulas</li>
          <li><strong>Quick Notes</strong>: Create one-page summaries per topic</li>
          <li><strong>Practice</strong>: Do previous year questions for ${plan.hours * 2} hours daily</li>
          <li><strong>Sleep</strong>: Get at least 6-7 hours sleep before exam</li>
        </ol>
      </div>

      <div class="emergency-priority-topics">
        <h4>📋 Topics to Focus On:</h4>
  `;

  if(plan.topics && plan.topics.length > 0) {
    const incompleteTopic = plan.topics.filter(t => t.status !== 'Completed').slice(0, 5);
    incompleteTopic.forEach((topic, idx) => {
      emergencyHTML += `<div class="priority-topic">${idx + 1}. ${topic.name}</div>`;
    });
  } else {
    emergencyHTML += '<p>No topics set. Start studying high-value areas!</p>';
  }

  emergencyHTML += `
      </div>

      <div class="emergency-tips">
        <h4>💡 Emergency Tips:</h4>
        <ul>
          <li>Study your strongest time of day</li>
          <li>Eliminate distractions (phone, notifications)</li>
          <li>Take 10-min breaks every hour</li>
          <li>Drink water, stay hydrated</li>
          <li>Believe in yourself! You can do this! 💪</li>
        </ul>
      </div>

      <button onclick="startEmergencyStudySession('${plan.subjectName}')" class="btn btn-emergency">
        🚀 Start Emergency Study Session
      </button>
    </div>
  `;

  emergencyContent.innerHTML = emergencyHTML;
  modal.style.display = 'block';
}

function startEmergencyStudySession(subject) {
  // Set focus mode and start timer
  document.getElementById('sessionSubjectSelect').value = subject;
  document.getElementById('emergencyModal').style.display = 'none';
  startStudySession();
  alert(`⚡ Emergency Mode Activated for ${subject}! Focus time starts now. Good luck! 🍀`);
}

// ==================== HELP & SUPPORT CONTAINER FUNCTIONS ====================
function openHelpFAQ() {
  const helpForm = document.getElementById('helpForm');
  const helpIntro = document.querySelector('.help-intro');
  
  const faqHTML = `
    <div class="help-faq">
      <h3>Frequently Asked Questions</h3>
      <div class="faq-item">
        <h4>Q: How do I create a study plan?</h4>
        <p>A: Fill in the "Add New Study Plan" section with your subject, exam date, start date, daily hours, and number of days. Click "Add to Plan" to create it.</p>
      </div>
      <div class="faq-item">
        <h4>Q: Can I upload multiple files at once?</h4>
        <p>A: Yes! In the "Upload Study Materials" section, select a subject and choose multiple files. Maximum 150MB per file.</p>
      </div>
      <div class="faq-item">
        <h4>Q: How do I track my progress?</h4>
        <p>A: Click the "View Analysis" button on any subject in your study plans table. You'll see completion rates, topic breakdown, and progress charts.</p>
      </div>
      <div class="faq-item">
        <h4>Q: What is Emergency Study Mode?</h4>
        <p>A: A focused study mode for exam crunch time. It helps you prioritize topics and creates a crash study plan based on days left and remaining material.</p>
      </div>
      <div class="faq-item">
        <h4>Q: How can I reset my progress?</h4>
        <p>A: Click the "Delete" button on any study plan. This will remove the plan and all associated data.</p>
      </div>
      <div class="faq-item">
        <h4>Q: Can the AI chatbot help with specific concepts?</h4>
        <p>A: Yes! Select a subject and ask the chatbot about specific topics, study strategies, or exam tips. The more specific, the better the answer!</p>
      </div>
      <button onclick="closeFAQ()" class="btn btn-secondary">Close FAQ</button>
    </div>
  `;
  
  helpIntro.parentElement.innerHTML = faqHTML;
}

function openHelpContact() {
  const helpForm = document.getElementById('helpForm');
  const helpIntro = document.querySelector('.help-intro');
  
  helpIntro.parentElement.innerHTML = `
    <div class="help-contact-form">
      <h3>Contact Us</h3>
      <p>Have a question or issue? Send us a message and we'll get back to you within 24 hours.</p>
      ${helpForm.outerHTML}
      <button onclick="closeContactForm()" class="btn btn-secondary">Close Form</button>
    </div>
  `;
  helpForm.style.display = 'block';
}

function openHelpGuide() {
  const helpIntro = document.querySelector('.help-intro');
  
  const guideHTML = `
    <div class="help-guide">
      <h3>User Guide</h3>
      <div class="guide-section">
        <h4>1. Getting Started</h4>
        <p>Create your first study plan by selecting a subject, setting an exam date, and defining your daily study hours.</p>
      </div>
      <div class="guide-section">
        <h4>2. Organize Materials</h4>
        <p>Upload your study materials (PDFs, notes, videos) and organize them by subject for easy access.</p>
      </div>
      <div class="guide-section">
        <h4>3. Study Sessions</h4>
        <p>Use the Active Study Session timer to track your study time. It automatically records your progress.</p>
      </div>
      <div class="guide-section">
        <h4>4. AI Chatbot</h4>
        <p>Ask Zephyr AI about study strategies, exam tips, difficult concepts, or motivation. Select a subject for specific help.</p>
      </div>
      <div class="guide-section">
        <h4>5. Progress Tracking</h4>
        <p>Monitor your progress in the Study Plans table. Click "View Analysis" to see detailed statistics and charts.</p>
      </div>
      <div class="guide-section">
        <h4>6. Emergency Mode</h4>
        <p>When the exam is near, activate Emergency Study Mode for a last-minute focused study plan.</p>
      </div>
      <button onclick="closeGuide()" class="btn btn-secondary">Close Guide</button>
    </div>
  `;
  
  helpIntro.parentElement.innerHTML = guideHTML;
}

function openHelpFeedback() {
  const helpIntro = document.querySelector('.help-intro');
  
  helpIntro.parentElement.innerHTML = `
    <div class="help-feedback">
      <h3>Send Your Feedback</h3>
      <p>We love hearing from you! Tell us what you think about StudyForge AI.</p>
      <form onsubmit="submitFeedback(event)">
        <div class="form-group">
          <label>What's your feedback?</label>
          <select id="feedbackType" required>
            <option value="">Select type</option>
            <option value="praise">I love this feature!</option>
            <option value="improve">This could be better</option>
            <option value="feature">I have a feature idea</option>
            <option value="bug">I found a bug</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div class="form-group">
          <label>Your Message</label>
          <textarea id="feedbackMessage" rows="5" required placeholder="Tell us more..."></textarea>
        </div>
        <button type="submit" class="btn btn-primary">Submit Feedback</button>
      </form>
      <button onclick="closeFeedback()" class="btn btn-secondary">Close</button>
    </div>
  `;
}

function closeFAQ() {
  const helpIntro = document.querySelector('.help-intro');
  location.reload();
}

function closeContactForm() {
  const helpIntro = document.querySelector('.help-intro');
  location.reload();
}

function closeGuide() {
  location.reload();
}

function closeFeedback() {
  location.reload();
}

function submitFeedback(event) {
  event.preventDefault();
  const feedbackType = document.getElementById('feedbackType').value;
  const feedbackMessage = document.getElementById('feedbackMessage').value;
  
  // Store feedback in localStorage
  const feedback = {
    type: feedbackType,
    message: feedbackMessage,
    date: new Date().toISOString(),
    user: JSON.parse(localStorage.getItem('currentUser') || '{}')
  };
  
  const allFeedback = JSON.parse(localStorage.getItem('userFeedback') || '[]');
  allFeedback.push(feedback);
  localStorage.setItem('userFeedback', JSON.stringify(allFeedback));
  
  alert('Thank you for your feedback! We appreciate your input. 🙏');
  location.reload();
}

// ==================== UPDATE EMERGENCY SELECT DROPDOWN ====================
function updateEmergencyDropdown() {
  const plans = JSON.parse(localStorage.getItem('studyPlans') || '[]');
  const emergencySelect = document.getElementById('emergencySubjectSelect');
  
  if(emergencySelect) {
    emergencySelect.innerHTML = '<option value="">-- Select Subject for Emergency Mode --</option>';
    plans.forEach(plan => {
      const option = document.createElement('option');
      option.value = plan.id;
      option.textContent = plan.subjectName;
      emergencySelect.appendChild(option);
    });
  }
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}