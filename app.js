// --- Constants ---
const USERS_KEY = 'resume_app_users';
const CURRENT_USER_KEY = 'resume_app_current_user';
const RESUMES_KEY = 'resume_app_resumes';

// --- State ---
let currentUser = JSON.parse(localStorage.getItem(CURRENT_USER_KEY)) || null;

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  const path = window.location.pathname;

  // Auth Check
  if (!currentUser && !path.includes('index.html') && !path.includes('signup.html')) {
    window.location.href = 'index.html';
    return;
  }
  if (currentUser && (path.includes('index.html') || path.includes('signup.html'))) {
    window.location.href = 'dashboard.html';
    return;
  }

  // Page Specific Logic
  if (document.getElementById('login-form')) initLogin();
  if (document.getElementById('signup-form')) initSignup();
  if (document.getElementById('resume-list')) initDashboard();
  if (document.getElementById('resume-form')) initResumeForm();
  if (document.getElementById('resume-preview-content')) initPreview();

  // Show name in dashboard
  const greeting = document.getElementById('user-greeting');
  if (greeting && currentUser) greeting.textContent = `Hello, ${currentUser.name}`;

  initTheme();
});

// --- Theme Management ---
function initTheme() {
  const theme = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', theme);
  updateThemeIcon(theme);
}

function toggleDarkMode() {
  const currentTheme = document.documentElement.getAttribute('data-theme');
  const newTheme = currentTheme === 'light' ? 'dark' : 'light';

  document.documentElement.setAttribute('data-theme', newTheme);
  localStorage.setItem('theme', newTheme);
  updateThemeIcon(newTheme);
}

function updateThemeIcon(theme) {
  const btn = document.getElementById('dark-mode-btn');
  if (btn) {
    if (theme === 'dark') {
      btn.innerHTML = '<i class="fas fa-sun"></i>';
      btn.classList.add('text-warning');
      btn.classList.remove('text-white');
    } else {
      btn.innerHTML = '<i class="fas fa-moon"></i>';
      btn.classList.add('text-white');
      btn.classList.remove('text-warning');
    }
  }
}

// --- Auth Functions ---
function initLogin() {
  document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    const users = JSON.parse(localStorage.getItem(USERS_KEY)) || [];
    const user = users.find(u => u.email === email && u.password === password);

    if (user) {
      localStorage.setItem(CURRENT_USER_KEY, JSON.stringify({ name: user.name, email: user.email }));
      window.location.href = 'dashboard.html';
    } else {
      Swal.fire({ icon: 'error', title: 'Invalid Credentials', text: 'Please check your email and password.' });
    }
  });
}

function initSignup() {
  document.getElementById('signup-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('signup-name').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const password = document.getElementById('signup-password').value;
    const confirm = document.getElementById('signup-confirm-password').value;

    if (password !== confirm) {
      Swal.fire('Error', 'Passwords do not match', 'error');
      return;
    }

    const users = JSON.parse(localStorage.getItem(USERS_KEY)) || [];
    if (users.find(u => u.email === email)) {
      Swal.fire('Error', 'Email already registered', 'error');
      return;
    }

    users.push({ name, email, password });
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    Swal.fire('Success', 'Account created! Please login.', 'success').then(() => {
      window.location.href = 'index.html';
    });
  });
}

function logout() {
  localStorage.removeItem(CURRENT_USER_KEY);
  window.location.href = 'index.html';
}

// --- Dashboard ---
function initDashboard() {
  const resumes = JSON.parse(localStorage.getItem(RESUMES_KEY)) || [];
  const userResumes = resumes.filter(r => r.userEmail === currentUser.email);
  const list = document.getElementById('resume-list');

  function render(items) {
    list.innerHTML = '';
    if (items.length === 0) list.innerHTML = '<p class="text-muted text-center w-100 mt-5">No resumes found.</p>';

    items.forEach(r => {
      const date = new Date(r.timestamp).toLocaleDateString();
      list.innerHTML += `
                <div class="col-md-6 col-lg-4 mb-4">
                    <div class="card h-100 shadow-sm border-0">
                        <div class="card-body">
                            <h5 class="card-title text-primary fw-bold">${r.fullname}</h5>
                            <h6 class="card-subtitle mb-2 text-muted">${r.jobtitle}</h6>
                            <span class="badge bg-info text-dark mb-2">${r.template || 'Modern'}</span>
                            <p class="card-text text-truncate">${r.summary}</p>
                            <small class="text-muted">Last Updated: ${date}</small>
                        </div>
                        <div class="card-footer bg-white border-0 d-flex justify-content-between">
                            <a href="preview.html?id=${r.id}" class="btn btn-outline-primary btn-sm"><i class="fas fa-eye"></i> View</a>
                            <a href="resume.html?id=${r.id}" class="btn btn-outline-secondary btn-sm"><i class="fas fa-edit"></i> Edit</a>
                            <button onclick="deleteResume('${r.id}')" class="btn btn-outline-danger btn-sm"><i class="fas fa-trash"></i></button>
                        </div>
                    </div>
                </div>
            `;
    });
  }
  render(userResumes);

  // Search
  window.filterResumes = () => {
    const term = document.getElementById('search-input').value.toLowerCase();
    const filtered = userResumes.filter(r =>
      (r.fullname && r.fullname.toLowerCase().includes(term)) ||
      (r.jobtitle && r.jobtitle.toLowerCase().includes(term)) ||
      (r.skills && r.skills.toLowerCase().includes(term)) ||
      (r.languages && r.languages.toLowerCase().includes(term))
    );
    render(filtered);
  };
}

function deleteResume(id) {
  Swal.fire({
    title: 'Are you sure?',
    text: "You won't be able to revert this!",
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Yes, delete it!'
  }).then((result) => {
    if (result.isConfirmed) {
      let resumes = JSON.parse(localStorage.getItem(RESUMES_KEY)) || [];
      resumes = resumes.filter(r => r.id !== id);
      localStorage.setItem(RESUMES_KEY, JSON.stringify(resumes));
      location.reload();
    }
  });
}

// --- Resume Form ---
function initResumeForm() {
  const params = new URLSearchParams(window.location.search);
  const resumeId = params.get('id');

  if (resumeId) {
    const resumes = JSON.parse(localStorage.getItem(RESUMES_KEY)) || [];
    const resume = resumes.find(r => r.id === resumeId);
    if (resume) {
      document.getElementById('resume-id').value = resume.id;
      document.getElementById('resume-fullname').value = resume.fullname;
      document.getElementById('resume-jobtitle').value = resume.jobtitle;
      document.getElementById('resume-email').value = resume.email;
      document.getElementById('resume-phone').value = resume.phone;
      document.getElementById('resume-summary').value = resume.summary;
      document.getElementById('resume-experience').value = resume.experience;
      document.getElementById('resume-education').value = resume.education;
      document.getElementById('resume-skills').value = resume.skills;
      document.getElementById('resume-languages').value = resume.languages || '';
      document.getElementById('resume-template').value = resume.template || 'modern';
      document.getElementById('resume-color').value = resume.color || '#ffb6c1';
    }
  }

  document.getElementById('resume-form').addEventListener('submit', (e) => {
    e.preventDefault();

    const data = {
      id: document.getElementById('resume-id').value || Date.now().toString(),
      userEmail: currentUser.email,
      timestamp: Date.now(),
      fullname: document.getElementById('resume-fullname').value,
      jobtitle: document.getElementById('resume-jobtitle').value,
      email: document.getElementById('resume-email').value,
      phone: document.getElementById('resume-phone').value,
      summary: document.getElementById('resume-summary').value,
      experience: document.getElementById('resume-experience').value,
      education: document.getElementById('resume-education').value,
      skills: document.getElementById('resume-skills').value,
      languages: document.getElementById('resume-languages').value,
      template: document.getElementById('resume-template').value,
      color: document.getElementById('resume-color').value
    };

    let resumes = JSON.parse(localStorage.getItem(RESUMES_KEY)) || [];
    const index = resumes.findIndex(r => r.id === data.id);

    if (index > -1) resumes[index] = data;
    else resumes.push(data);

    localStorage.setItem(RESUMES_KEY, JSON.stringify(resumes));
    Swal.fire({
      title: 'Saved!',
      text: 'Your resume has been saved.',
      icon: 'success',
      timer: 1500,
      showConfirmButton: false
    }).then(() => {
      window.location.href = 'dashboard.html';
    });
  });
}

// --- Preview & Templates ---
let currentPreviewResume = null;

function initPreview() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  if (!id) return;

  const resumes = JSON.parse(localStorage.getItem(RESUMES_KEY)) || [];
  currentPreviewResume = resumes.find(r => r.id === id);

  if (!currentPreviewResume) {
    document.getElementById('resume-preview-content').innerHTML = '<p class="text-danger text-center p-5">Resume not found.</p>';
    return;
  }

  renderResumeTemplate(currentPreviewResume);
}

function renderResumeTemplate(data) {
  const container = document.getElementById('resume-preview-content');
  const formatText = (txt) => txt ? txt.replace(/\n/g, '<br>') : '';
  const template = data.template || 'modern'; // modern, classic, elegant

  container.className = `resume-paper shadow mx-auto template-${template}`;

  // Apply Custom Color
  const resumeColor = data.color || 'var(--primary-color)';
  container.style.setProperty('--resume-color', resumeColor);

  let html = '';

  if (template === 'modern') {
    html = `
            <div class="modern-header bg-white p-5 border-bottom" style="border-bottom-color: var(--resume-color) !important;">
                <h1 class="fw-bold text-uppercase" style="color: var(--text-color)">${data.fullname}</h1>
                <h4 class="fw-light text-secondary">${data.jobtitle}</h4>
                <div class="mt-3 text-dark">
                    <span class="me-3"><i class="fas fa-envelope" style="color: var(--resume-color)"></i> ${data.email}</span>
                    <span><i class="fas fa-phone" style="color: var(--resume-color)"></i> ${data.phone}</span>
                </div>
            </div>
            <div class="row p-5">
                <div class="col-md-8 border-end pe-5">
// Modern
                    <h5 class="text-uppercase fw-bold mb-3 border-bottom pb-2" style="color: var(--text-color); border-color: var(--resume-color) !important;">Summary</h5>
                    <p>${formatText(data.summary)}</p>
                    
                    <h5 class="text-uppercase fw-bold mb-3 mt-5 border-bottom pb-2" style="color: var(--text-color); border-color: var(--resume-color) !important;">Experience</h5>
// ...
// Creative
                    <div class="mb-5">
                            <h5 class="fw-bold text-uppercase border-bottom pb-2 mb-3" style="border-color: var(--resume-color) !important; color: var(--text-color);">Summary</h5>
                            ${formatText(data.summary)}
                        </div>
// ...
// Elegant
                    <h5 class="text-uppercase fw-bold text-dark mb-4 border-bottom pb-2" style="border-color: var(--resume-color) !important;">Summary</h5>
                    <p class="text-muted mb-5">${formatText(data.summary)}</p>
                    <p>${formatText(data.experience)}</p>
                </div>
                <div class="col-md-4 ps-4">
                    <h5 class="text-uppercase fw-bold mb-3 border-bottom pb-2" style="color: var(--text-color); border-color: var(--resume-color) !important;">Education</h5>
                    <p>${formatText(data.education)}</p>

                    <h5 class="text-uppercase fw-bold mb-3 mt-5 border-bottom pb-2" style="color: var(--text-color); border-color: var(--resume-color) !important;">Skills</h5>
                    <p>${data.skills}</p>

                    <h5 class="text-uppercase fw-bold mb-3 mt-5 border-bottom pb-2" style="color: var(--text-color); border-color: var(--resume-color) !important;">Languages</h5>
                    <p>${data.languages}</p>
                </div>
            </div>
        `;
  } else if (template === 'creative') {
    html = `
            <div class="p-5 text-white" style="background-color: var(--resume-color);">
                <div class="row align-items-center">
                    <div class="col-md-8">
                        <h1 class="display-4 fw-bold mb-0">${data.fullname}</h1>
                        <p class="fs-4 mb-0 opacity-75">${data.jobtitle}</p>
                    </div>
                     <div class="col-md-4 text-end">
                        <p class="mb-0"><i class="fas fa-envelope me-2"></i>${data.email}</p>
                        <p class="mb-0"><i class="fas fa-phone me-2"></i>${data.phone}</p>
                    </div>
                </div>
            </div>
            <div class="p-5">
                 <div class="row">
                    <div class="col-md-4">
                         <div class="mb-5">
                            <h5 class="fw-bold text-uppercase border-bottom pb-2 mb-3" style="border-color: var(--resume-color) !important; color: var(--text-color);">Education</h5>
                            ${formatText(data.education)}
                         </div>
                         <div class="mb-5">
                            <h5 class="fw-bold text-uppercase border-bottom pb-2 mb-3" style="border-color: var(--resume-color) !important; color: var(--text-color);">Skills</h5>
                            ${data.skills}
                         </div>
                         <div>
                            <h5 class="fw-bold text-uppercase border-bottom pb-2 mb-3" style="border-color: var(--resume-color) !important; color: var(--text-color);">Languages</h5>
                            ${data.languages}
                         </div>
                    </div>
                    <div class="col-md-8 ps-5 border-start">
// Creative
                    <div class="custom-template-block">
                        <div class="mb-5">
                            <h5 class="fw-bold text-uppercase border-bottom pb-2 mb-3" style="border-color: var(--resume-color) !important; color: var(--text-color);">Summary</h5>
                            ${formatText(data.summary)}
                        </div>
                        <div>
                            <h5 class="fw-bold text-uppercase border-bottom pb-2 mb-3" style="border-color: var(--resume-color) !important; color: var(--text-color);">Experience</h5>
                            ${formatText(data.experience)}
                        </div>
                    </div>
                 </div>
            </div>
        `;
  } else if (template === 'classic') {
    html = `
            <div class="p-5 text-center border-bottom">
                <h1 class="fw-bold fs-2 font-serif" style="color: var(--text-color)">${data.fullname}</h1>
                <p class="fs-5 text-muted">${data.jobtitle}</p>
                <p class="small text-muted mb-0">${data.email} | ${data.phone}</p>
            </div>
            <div class="p-5">
                <div class="mb-4">
                    <h5 class="text-uppercase fw-bold border-bottom border-dark pb-2 mb-3" style="color: var(--text-color)">Summary</h5>
                    <p>${formatText(data.summary)}</p>
                </div>
                <div class="mb-4">
                    <h5 class="text-uppercase fw-bold border-bottom border-dark pb-2 mb-3" style="color: var(--text-color)">Experience</h5>
                    <p>${formatText(data.experience)}</p>
                </div>
                <div class="mb-4">
                    <h5 class="text-uppercase fw-bold border-bottom border-dark pb-2 mb-3" style="color: var(--text-color)">Education</h5>
                    <p>${formatText(data.education)}</p>
                </div>
                <div class="row">
                    <div class="col-6">
                        <h5 class="text-uppercase fw-bold border-bottom border-dark pb-2 mb-3" style="color: var(--text-color)">Skills</h5>
                        <p>${data.skills}</p>
                    </div>
                    <div class="col-6">
                        <h5 class="text-uppercase fw-bold border-bottom border-dark pb-2 mb-3" style="color: var(--text-color)">Languages</h5>
                        <p>${data.languages}</p>
                    </div>
                </div>
            </div>
        `;
  } else if (template === 'elegant') {
    html = `
            <div class="row h-100 g-0">
                <div class="col-4 bg-dark text-white p-5 h-100 min-vh-100">
                    <div class="mb-5">
                        <h5 class="text-uppercase text-secondary mb-3">Contact</h5>
                        <p class="mb-1 small"><i class="fas fa-envelope me-2"></i>${data.email}</p>
                        <p class="mb-1 small"><i class="fas fa-phone me-2"></i>${data.phone}</p>
                    </div>
                    <div class="mb-5">
                        <h5 class="text-uppercase text-secondary mb-3">Education</h5>
                        <div class="small text-light-50">${formatText(data.education)}</div>
                    </div>
                    <div class="mb-5">
                        <h5 class="text-uppercase text-secondary mb-3">Skills</h5>
                        <p class="small text-light-50">${data.skills}</p>
                    </div>
                     <div>
                        <h5 class="text-uppercase text-secondary mb-3">Languages</h5>
                        <p class="small text-light-50">${data.languages}</p>
                    </div>
                </div>
                <div class="col-8 bg-white p-5">
                    <h1 class="display-4 fw-bold mb-2 text-dark">${data.fullname}</h1>
                    <h4 class="text-secondary fw-light mb-5">${data.jobtitle}</h4>
                    
                    <h5 class="text-uppercase fw-bold text-dark mb-4 border-bottom pb-2" style="border-color: var(--resume-color) !important;">Summary</h5>
                    <p class="text-muted mb-5">${formatText(data.summary)}</p>

                    <h5 class="text-uppercase fw-bold text-dark mb-4 border-bottom pb-2" style="border-color: var(--resume-color) !important;">Work Experience</h5>
                    <p class="text-muted">${formatText(data.experience)}</p>
                </div>
            </div>
        `;
  }

  container.innerHTML = html;
}

function changeTemplatePreview() {
  if (!currentPreviewResume) return;
  const templates = ['modern', 'classic', 'elegant'];
  let current = currentPreviewResume.template || 'modern';
  let idx = templates.indexOf(current);
  let next = templates[(idx + 1) % templates.length]; // cycle

  currentPreviewResume.template = next;
  renderResumeTemplate(currentPreviewResume);
}