/* ═══════════════════════════════════════
   HAAZARI LAGAO — app.js
   Full SPA: Login → Dashboard → Predictor → Analytics → Profile → Alerts
═══════════════════════════════════════ */

/* ─── Demo Data ──────────────────────────────────────────── */
const STUDENT = {
  name: 'Ansh Kaushik',
  roll: '1234567',
  branch: 'B.Tech CSE — 2nd Year',
  section: 'L19+L20',
  semester: 'Semester IV',
  college: 'VIT Bhopal University',
  cgpa: '8.4',
};

const SUBJECTS = [
  { id: 'math',   name: 'Mathematics',         icon: '📐', attended: 22, total: 28, color: '#39ff9a' },
  { id: 'phy',    name: 'Physics',              icon: '⚛️', attended: 16, total: 28, color: '#ffe74c' },
  { id: 'cpp',    name: 'C Programming',        icon: '💻', attended: 14, total: 26, color: '#ff4d6d' },
  { id: 'evs',    name: 'EVS',                  icon: '🌿', attended: 20, total: 24, color: '#39ff9a' },
  { id: 'comm',   name: 'Communication Skills', icon: '🗣️', attended: 12, total: 22, color: '#ff8c42' },
  { id: 'eg',     name: 'Engineering Graphics', icon: '📏', attended: 10, total: 24, color: '#ff4d6d' },
];

const WEEKLY = {
  labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  data:   [72, 75, 68, 80, 74, 78]
};

let charts = {};

/* ─── Computed helpers ───────────────────────────────────── */
function getPct(s) { return Math.round((s.attended / s.total) * 100); }
function getOverall() {
  const tot = SUBJECTS.reduce((a, s) => a + s.attended, 0);
  const max = SUBJECTS.reduce((a, s) => a + s.total, 0);
  return Math.round((tot / max) * 100);
}
function getStatus(pct) {
  if (pct >= 75) return { label: 'Excellent', cls: 'status-excellent' };
  if (pct >= 50) return { label: 'Good', cls: 'status-good' };
  if (pct >= 30) return { label: 'Minimum Safe', cls: 'status-safe' };
  return { label: 'Danger Zone', cls: 'status-danger' };
}
function getBunkCount(s) {
  // Max classes you can miss while staying >= 75%
  const { attended, total } = s;
  let bunks = 0;
  while (true) {
    const newPct = (attended / (total + bunks + 1)) * 100;
    if (newPct < 75) break;
    bunks++;
    if (bunks > 20) break;
  }
  return bunks;
}
function getNeededClasses(s) {
  // Classes needed to reach 75%
  const { attended, total } = s;
  if ((attended / total) * 100 >= 75) return 0;
  let need = 0;
  while (true) {
    need++;
    if (((attended + need) / (total + need)) * 100 >= 75) break;
    if (need > 50) break;
  }
  return need;
}
function colorForPct(pct) {
  if (pct >= 75) return '#10B981';  /* emerald */
  if (pct >= 50) return '#F59E0B';  /* amber */
  if (pct >= 30) return '#FB923C';  /* orange */
  return '#F43F5E';                 /* rose */
}

/* ─── Router ─────────────────────────────────────────────── */
let currentPage = 'login';

function navigate(page) {
  // destroy existing chart instances to avoid canvas reuse errors
  Object.values(charts).forEach(c => { try { c.destroy(); } catch(e) {} });
  charts = {};

  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const el = document.getElementById('page-' + page);
  if (el) el.classList.add('active');

  document.querySelectorAll('.nav-link').forEach(l => {
    l.classList.toggle('active', l.dataset.page === page);
  });

  currentPage = page;

  // Render page-specific content
  if (page === 'dashboard') renderDashboard();
  if (page === 'predictor') renderPredictor();
  if (page === 'analytics') renderAnalytics();
  if (page === 'alerts')    renderAlerts();
  if (page === 'profile')   renderProfile();

  // Close mobile nav
  document.getElementById('mobile-nav')?.classList.remove('open');
}

/* ─── Navbar HTML ───────────────────────────────────────── */
function navbarHTML() {
  return `
  <nav class="navbar">
    <div class="nav-brand">
      <div class="nav-logo">Haazari Lagao</div>
      <div class="nav-tagline">Attendance ka tension khatam</div>
    </div>
    <div class="nav-links">
      <button class="nav-link" data-page="dashboard">Dashboard</button>
      <button class="nav-link" data-page="predictor">Predictor</button>
      <button class="nav-link" data-page="alerts">Alerts</button>
      <button class="nav-link" data-page="profile">Profile</button>
    </div>
    <div class="nav-right">
      <div class="nav-bell tooltip-wrap" id="bell-btn">
        🔔
        <div class="bell-dot"></div>
        <div class="tooltip">3 new alerts</div>
      </div>
      <div class="nav-avatar tooltip-wrap" id="avatar-btn">AK
        <div class="tooltip">${STUDENT.name}</div>
      </div>
      <div class="nav-ham" id="ham-btn"><span></span><span></span><span></span></div>
    </div>
  </nav>
  <div class="mobile-nav" id="mobile-nav">
    <button class="nav-link" data-page="dashboard">Dashboard</button>
    <button class="nav-link" data-page="predictor">Predictor</button>
    <button class="nav-link" data-page="alerts">Alerts</button>
    <button class="nav-link" data-page="profile">Profile</button>
  </div>`;
}

/* ═══════════════════════════════════════════════════════════
   LOGIN PAGE
═══════════════════════════════════════════════════════════ */
function renderLogin() {
  document.getElementById('page-login').innerHTML = `
    <div class="login-bg">
      <div class="orb orb-1"></div>
      <div class="orb orb-2"></div>
      <div class="orb orb-3"></div>
    </div>
    <div class="grid-overlay"></div>

    <div class="login-container">
      <div class="login-brand animate-in">
        <div class="brand-logo">Haazari Lagao</div>
        <div class="brand-tagline">Attendance ka tension khatam ✨</div>
      </div>

      <div class="login-hero animate-in delay-1">
        <h1 class="hero-title">Never Get<br/><span>Detained Again</span></h1>
        <p class="hero-sub">Track attendance, predict safe bunks, and know which classes matter most.</p>
      </div>

      <div class="login-card glass-card animate-in delay-2">
        <div class="login-card-title">Connect Your Portal</div>
        <div class="form-group">
          <label class="form-label" for="roll-input">Roll Number</label>
          <input class="form-input" id="roll-input" type="text" placeholder="e.g. 22BCE0742" autocomplete="off"/>
        </div>
        <div class="form-group">
          <label class="form-label" for="pass-input">Password</label>
          <input class="form-input" id="pass-input" type="password" placeholder="Enter your portal password"/>
        </div>
        <button class="btn-primary" id="login-btn">⚡ Connect Portal</button>
        <div class="login-note">Securely sync with your college portal</div>
      </div>

      <div class="login-stats animate-in delay-3">
        <div class="stat-item">
          <div class="stat-val">12K+</div>
          <div class="stat-lbl">Students Tracking</div>
        </div>
        <div class="stat-divider"></div>
        <div class="stat-item">
          <div class="stat-val">98%</div>
          <div class="stat-lbl">Accuracy Rate</div>
        </div>
        <div class="stat-divider"></div>
        <div class="stat-item">
          <div class="stat-val">0</div>
          <div class="stat-lbl">Detentions with us</div>
        </div>
      </div>
    </div>`;

  document.getElementById('login-btn').addEventListener('click', () => {
    const roll = document.getElementById('roll-input').value.trim();
    const pass = document.getElementById('pass-input').value.trim();
    if (!roll || !pass) {
      shakeElement(document.querySelector('.login-card'));
      return;
    }
    if (roll !== '1234567' || pass !== 'pass1234') {
      shakeElement(document.querySelector('.login-card'));
      document.getElementById('login-btn').textContent = '⚡ Connect Portal';
      const err = document.querySelector('.login-err');
      if (!err) {
        const note = document.querySelector('.login-note');
        const errEl = document.createElement('div');
        errEl.className = 'login-err';
        errEl.style.cssText = 'color:#F43F5E;font-size:0.8rem;text-align:center;margin-top:8px;font-family:var(--font-main)';
        errEl.textContent = '⚠️ Incorrect credentials. Try 1234567 / pass1234';
        note.parentNode.insertBefore(errEl, note.nextSibling);
      }
      return;
    }
    const btn = document.getElementById('login-btn');
    btn.textContent = '🔄 Connecting...';
    btn.disabled = true;
    setTimeout(() => navigate('dashboard'), 1400);
  });
}

function shakeElement(el) {
  el.style.animation = 'none';
  el.style.border = '1px solid rgba(255,77,109,0.5)';
  el.style.boxShadow = '0 0 20px rgba(255,77,109,0.2)';
  setTimeout(() => {
    el.style.border = '';
    el.style.boxShadow = '';
  }, 1000);
}

/* ═══════════════════════════════════════════════════════════
   DASHBOARD
═══════════════════════════════════════════════════════════ */
function renderDashboard() {
  const overall = getOverall();
  const status = getStatus(overall);
  const ringColor = colorForPct(overall);
  const circumference = 408;
  const offset = circumference - (overall / 100) * circumference;

  // Bunk suggestions
  const safeBunks = SUBJECTS.filter(s => getBunkCount(s) > 0)
    .map(s => ({ ...s, bunks: getBunkCount(s) }))
    .sort((a, b) => b.bunks - a.bunks).slice(0, 3);

  // Must attend
  const mustAttend = SUBJECTS.filter(s => getPct(s) < 75)
    .map(s => ({ ...s, need: getNeededClasses(s) }))
    .sort((a, b) => b.need - a.need).slice(0, 3);

  // Danger subjects
  const dangerSubjs = SUBJECTS.filter(s => getPct(s) < 75);

  const mainContent = document.getElementById('dash-content');
  mainContent.innerHTML = `
    <div class="dash-grid">

      <!-- Overall Card -->
      <div class="glass-card card-pad animate-in">
        <div class="section-title">Overall Attendance</div>
        <div class="overall-card">
          <div class="ring-wrap">
            <svg viewBox="0 0 140 140">
              <circle class="ring-bg" cx="70" cy="70" r="65"/>
              <circle class="ring-fill" id="ring-fill" cx="70" cy="70" r="65" stroke="${ringColor}"
                style="stroke-dasharray:${circumference}; stroke-dashoffset:${circumference}; filter: drop-shadow(0 0 8px ${ringColor})"/>
            </svg>
            <div class="ring-center">
              <div class="ring-pct" style="color:${ringColor}">${overall}%</div>
              <div class="ring-lbl">Overall</div>
            </div>
          </div>
          <div class="overall-info">
            <div class="overall-status ${status.cls}">
              <span class="status-dot"></span> ${status.label}
            </div>
            <div class="overall-big" style="color:${ringColor}">${overall}<span style="font-size:1.5rem;color:var(--text-muted)">%</span></div>
            <div class="overall-sub">Attendance this semester</div>
            <div class="overall-meta">
              <div class="meta-item">
                <div class="meta-val">${SUBJECTS.reduce((a,s)=>a+s.attended,0)}</div>
                <div class="meta-lbl">Attended</div>
              </div>
              <div class="meta-item">
                <div class="meta-val">${SUBJECTS.reduce((a,s)=>a+s.total,0)}</div>
                <div class="meta-lbl">Total Classes</div>
              </div>
              <div class="meta-item">
                <div class="meta-val">${SUBJECTS.reduce((a,s)=>a+(s.total-s.attended),0)}</div>
                <div class="meta-lbl">Missed</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Subject Cards -->
      <div class="glass-card card-pad animate-in delay-1">
        <div class="section-title">Subject Breakdown</div>
        <div class="subjects-grid">
          ${SUBJECTS.map(s => {
            const pct = getPct(s);
            const col = colorForPct(pct);
            return `
            <div class="subj-card" style="--accent-color:${col}">
              <div class="subj-header">
                <div>
                  <div class="subj-name">${s.name}</div>
                </div>
                <div class="subj-icon">${s.icon}</div>
              </div>
              <div class="subj-pct" style="color:${col}">${pct}%</div>
              <div class="subj-classes">${s.attended} / ${s.total} classes attended</div>
              <div class="prog-track">
                <div class="prog-fill" id="prog-${s.id}" style="width:0%;background:${col};box-shadow:0 0 8px ${col}50;color:${col}"></div>
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>

      <!-- Feature Cards Row -->
      <div class="animate-in delay-2">
        <div class="section-title">Smart Features</div>
        <div class="features-row">

          <!-- Safe Bunks -->
          <div class="glass-card feat-card">
            <div class="feat-icon feat-icon-green">🎯</div>
            <div class="feat-title">Predicted Safe Bunks</div>
            ${safeBunks.length ? safeBunks.map(s => `
              <div class="bunk-badge">
                <div class="bunk-num">${s.bunks}</div>
                <div class="bunk-detail">
                  <div class="bunk-name">${s.name}</div>
                  <div class="bunk-note">classes you can safely skip</div>
                </div>
                <span class="pill pill-green">Safe</span>
              </div>`).join('') : '<div style="color:var(--text-faint);font-size:0.83rem;margin-top:8px">No safe bunks available 😬</div>'}
          </div>

          <!-- Must Attend -->
          <div class="glass-card feat-card">
            <div class="feat-icon feat-icon-red">🚨</div>
            <div class="feat-title">Must Attend Urgently</div>
            ${mustAttend.length ? mustAttend.map(s => `
              <div class="attend-badge">
                <div class="attend-num">${s.need}</div>
                <div class="attend-detail">
                  <div class="attend-name">${s.name}</div>
                  <div class="attend-note">consecutive classes needed to hit 75%</div>
                </div>
                <span class="pill pill-red">Urgent</span>
              </div>`).join('') : '<div style="color:var(--neon-green);font-size:0.83rem;margin-top:8px">✅ All subjects above 75%!</div>'}
          </div>

          <!-- Alerts -->
          <div class="glass-card feat-card alert-card">
            <div class="feat-icon feat-icon-red">⚠️</div>
            <div class="feat-title" style="color:var(--neon-red)">Active Alerts</div>
            ${dangerSubjs.slice(0, 3).map(s => `
              <div class="alert-item">
                <span class="alert-icon">🔴</span>
                <span>${s.name} at ${getPct(s)}% — below safe limit</span>
              </div>`).join('')}
            ${dangerSubjs.length === 0 ? '<div style="color:var(--neon-green);font-size:0.83rem;margin-top:8px">✅ No critical alerts!</div>' : ''}
          </div>

          <!-- Smart Suggestions -->
          <div class="glass-card feat-card">
            <div class="feat-icon feat-icon-blue">💡</div>
            <div class="feat-title">Smart Suggestions</div>
            ${safeBunks.slice(0, 1).map(s => `
              <div class="suggest-badge">
                <span class="suggest-icon">😴</span>
                <span>Skip <b>${s.name}</b> once — you're still safe</span>
              </div>`).join('')}
            ${mustAttend.slice(0, 2).map(s => `
              <div class="suggest-badge" style="border-color:rgba(255,231,76,0.15);background:rgba(255,231,76,0.04)">
                <span class="suggest-icon">📚</span>
                <span>Attend <b>${s.name}</b> — ${s.need} more to recover</span>
              </div>`).join('')}
            <div class="suggest-badge" style="border-color:rgba(79,195,247,0.15);background:rgba(79,195,247,0.04)">
              <span class="suggest-icon">🧠</span>
              <span>Your best streak: 5 consecutive days attended!</span>
            </div>
          </div>

        </div>
      </div>

    </div>`;

  // Animate ring after render
  setTimeout(() => {
    const ring = document.getElementById('ring-fill');
    if (ring) ring.style.strokeDashoffset = offset;

    SUBJECTS.forEach(s => {
      const bar = document.getElementById('prog-' + s.id);
      if (bar) bar.style.width = getPct(s) + '%';
    });
  }, 100);
}

/* ═══════════════════════════════════════════════════════════
   PREDICTOR PAGE
═══════════════════════════════════════════════════════════ */
function renderPredictor() {
  const content = document.getElementById('pred-content');
  content.innerHTML = `
    <div class="page-header animate-in">
      <div class="page-header-title">🔮 <span class="neon-text">Bunk Predictor</span></div>
      <div class="page-header-sub">Simulate future attendance before making decisions</div>
    </div>
    <div class="pred-grid">
      <!-- Left: Inputs -->
      <div class="glass-card card-pad animate-in delay-1">
        <div class="pred-form-title">What-If Simulator</div>
        <div class="pred-form-sub">Drag sliders to see how your attendance changes</div>

        <div class="slider-group">
          <div class="slider-header">
            <label class="slider-label">📅 Remaining Classes This Semester</label>
            <span class="slider-val" id="total-future-val">20</span>
          </div>
          <input class="slider" type="range" id="total-future" min="0" max="40" value="20"/>
        </div>

        <div class="slider-group">
          <div class="slider-header">
            <label class="slider-label">😴 Classes You Plan to Miss</label>
            <span class="slider-val" id="miss-val">3</span>
          </div>
          <input class="slider" type="range" id="miss-slider" min="0" max="20" value="3"/>
        </div>

        <div class="slider-group">
          <div class="slider-header">
            <label class="slider-label">✅ Classes You Plan to Attend</label>
            <span class="slider-val" id="attend-val">17</span>
          </div>
          <input class="slider" type="range" id="attend-slider" min="0" max="40" value="17"/>
        </div>

        <div style="height:1px;background:var(--border);margin:8px 0 20px"></div>
        <div class="section-title">Subject Focus</div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${SUBJECTS.map(s => `
          <div style="display:flex;align-items:center;gap:12px;">
            <input type="checkbox" id="skip-${s.id}" style="accent-color:var(--neon-green);width:15px;height:15px;cursor:pointer" />
            <label for="skip-${s.id}" style="font-size:0.85rem;color:var(--text-muted);cursor:pointer;flex:1">${s.icon} ${s.name}</label>
            <span style="font-family:var(--font-mono);font-size:0.78rem;color:${colorForPct(getPct(s))}">${getPct(s)}%</span>
          </div>`).join('')}
        </div>
        <div style="margin-top:24px">
          <button class="btn-primary" id="calc-btn" style="font-size:0.9rem;">⚡ Calculate Impact</button>
        </div>
      </div>

      <!-- Right: Results -->
      <div class="pred-results animate-in delay-2" id="pred-results-panel">
        <div class="glass-card card-pad" style="margin-bottom:16px">
          <div class="result-big">
            <div class="result-label">Predicted Overall Attendance</div>
            <div class="result-pct" id="pred-overall-pct" style="color:var(--c-emerald)">${getOverall()}%</div>
            <div class="result-change" id="pred-change"></div>
          </div>
        </div>

        <div class="glass-card card-pad">
          <div class="section-title">Subject-Wise Impact</div>
          <div id="pred-subjects-list">
            ${SUBJECTS.map(s => {
              const pct = getPct(s);
              const col = colorForPct(pct);
              return `
              <div class="pred-subject-row">
                <span class="pred-subj-name">${s.icon} ${s.name}</span>
                <span class="pred-subj-val" id="pred-${s.id}" style="color:${col}">${pct}%</span>
                <span class="pred-tag ${pct>=75?'pred-tag-safe':pct>=50?'pred-tag-warn':'pred-tag-risk'}" id="tag-${s.id}">${pct>=75?'Safe':pct>=50?'Warning':'Risk'}</span>
              </div>`;
            }).join('')}
          </div>
          <div id="pred-warning-box"></div>

          <div style="margin-top:20px">
            <div class="section-title">Safe Bunks Remaining</div>
            ${SUBJECTS.filter(s=>getBunkCount(s)>0).map(s=>`
            <div class="bunk-badge" style="margin-top:8px">
              <div class="bunk-num">${getBunkCount(s)}</div>
              <div class="bunk-detail">
                <div class="bunk-name">${s.name}</div>
                <div class="bunk-note">At current attendance</div>
              </div>
            </div>`).join('')}
          </div>
        </div>
      </div>
    </div>`;

  // Sliders sync
  const missSlider    = document.getElementById('miss-slider');
  const attendSlider  = document.getElementById('attend-slider');
  const totalFuture   = document.getElementById('total-future');
  const missVal       = document.getElementById('miss-val');
  const attendVal     = document.getElementById('attend-val');
  const totalFutureV  = document.getElementById('total-future-val');

  missSlider.addEventListener('input', () => {
    missVal.textContent = missSlider.value;
    const remaining = Math.max(0, totalFuture.value - missSlider.value);
    attendSlider.max = remaining;
    if (parseInt(attendSlider.value) > remaining) attendSlider.value = remaining;
    attendVal.textContent = attendSlider.value;
  });
  attendSlider.addEventListener('input', () => { attendVal.textContent = attendSlider.value; });
  totalFuture.addEventListener('input',  () => { totalFutureV.textContent = totalFuture.value; });

  document.getElementById('calc-btn').addEventListener('click', () => {
    const miss   = parseInt(missSlider.value);
    const attend = parseInt(attendSlider.value);
    const totalFut = parseInt(totalFuture.value);

    const skipped = SUBJECTS.filter(s => document.getElementById('skip-'+s.id)?.checked);
    const currentOverall = getOverall();

    // Overall: distribute missing / attending equally if no checkbox, else penalise skipped
    const totalAtt = SUBJECTS.reduce((a,s)=>a+s.attended, 0);
    const totalCls = SUBJECTS.reduce((a,s)=>a+s.total, 0);
    const futureTotal = totalCls + totalFut;
    const futureAtt   = totalAtt + attend;
    const newOverall  = Math.min(100, Math.round((futureAtt / futureTotal) * 100));
    const delta = newOverall - currentOverall;

    document.getElementById('pred-overall-pct').textContent = newOverall + '%';
    document.getElementById('pred-overall-pct').style.color = colorForPct(newOverall);
    const changeEl = document.getElementById('pred-change');
    changeEl.textContent = delta >= 0 ? `▲ +${delta}% from current` : `▼ ${delta}% from current`;
    changeEl.className = 'result-change ' + (delta >= 0 ? 'change-up' : 'change-down');

    // Subject-wise
    SUBJECTS.forEach(s => {
      const isSkipped = skipped.find(x => x.id === s.id);
      const addMiss   = isSkipped ? Math.ceil(miss / Math.max(skipped.length, 1)) : 0;
      const share     = Math.floor(totalFut / SUBJECTS.length);
      const addAtt    = Math.max(0, share - addMiss);
      const newPct = Math.min(100, Math.round(((s.attended + addAtt) / (s.total + share)) * 100));
      const col = colorForPct(newPct);
      const el  = document.getElementById('pred-' + s.id);
      const tag = document.getElementById('tag-' + s.id);
      if (el) { el.textContent = newPct + '%'; el.style.color = col; }
      if (tag) {
        tag.textContent = newPct>=75 ? 'Safe' : newPct>=50 ? 'Warning' : 'Risk';
        tag.className = `pred-tag ${newPct>=75?'pred-tag-safe':newPct>=50?'pred-tag-warn':'pred-tag-risk'}`;
      }
    });

    // Warning box
    const warnBox = document.getElementById('pred-warning-box');
    if (newOverall < 75) {
      warnBox.innerHTML = `<div class="risk-box">⚠️ Attendance will drop below 75%! You risk detention.</div>`;
    } else if (newOverall >= 75 && delta >= 0) {
      warnBox.innerHTML = `<div class="safe-box">✅ You're safe! Attendance stays above 75%.</div>`;
    } else {
      warnBox.innerHTML = `<div class="safe-box">✅ Still above threshold, but declining.</div>`;
    }
  });
}

/* ═══════════════════════════════════════════════════════════
   ANALYTICS PAGE
═══════════════════════════════════════════════════════════ */
function renderAnalytics() {
  const content = document.getElementById('analytics-content');
  content.innerHTML = `
    <div class="page-header animate-in">
      <div class="page-header-title">📊 <span class="neon-text">Analytics</span></div>
      <div class="page-header-sub">Visual breakdown of your attendance trends</div>
    </div>
    <div class="charts-grid">

      <!-- Weekly Trend -->
      <div class="glass-card card-pad animate-in delay-1" style="grid-column:1/-1">
        <div class="chart-title">Weekly Attendance Trend</div>
        <div class="chart-sub">Attendance % across this week</div>
        <div class="chart-wrap">
          <canvas id="chart-weekly"></canvas>
        </div>
      </div>

      <!-- Subject Bar -->
      <div class="glass-card card-pad animate-in delay-2">
        <div class="chart-title">Subject-wise Attendance</div>
        <div class="chart-sub">Comparison across all subjects</div>
        <div class="chart-wrap-tall">
          <canvas id="chart-bar"></canvas>
        </div>
      </div>

      <!-- Pie -->
      <div class="glass-card card-pad animate-in delay-3">
        <div class="chart-title">Attendance Distribution</div>
        <div class="chart-sub">Present vs Absent breakdown</div>
        <div class="chart-wrap" style="height:260px;display:flex;align-items:center;justify-content:center">
          <canvas id="chart-pie" style="max-width:260px;max-height:260px"></canvas>
        </div>
      </div>

    </div>`;

  // Wait for DOM
  setTimeout(() => buildCharts(), 80);
}

function buildCharts() {
  const chartDefaults = {
    plugins: {
      legend: { labels: { color: '#8899bb', font: { family: 'Space Grotesk', size: 12 }, boxWidth: 12 } },
      tooltip: {
        backgroundColor: 'rgba(10,18,35,0.95)',
        borderColor: 'rgba(57,255,154,0.2)',
        borderWidth: 1,
        titleColor: '#f0f6ff',
        bodyColor: '#8899bb',
        padding: 12,
        cornerRadius: 10,
      }
    },
    scales: {
      x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#8899bb', font: { family: 'Space Grotesk' } } },
      y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#8899bb', font: { family: 'Space Grotesk' } } }
    }
  };

  // Weekly line chart
  const ctxW = document.getElementById('chart-weekly');
  if (ctxW && !charts.weekly) {
    charts.weekly = new Chart(ctxW, {
      type: 'line',
      data: {
        labels: WEEKLY.labels,
        datasets: [{
          label: 'Attendance %',
          data: WEEKLY.data,
          borderColor: '#6C63FF',
          backgroundColor: 'rgba(108,99,255,0.08)',
          borderWidth: 2.5,
          pointBackgroundColor: '#A78BFA',
          pointBorderColor: '#070714',
          pointBorderWidth: 2,
          pointRadius: 5,
          pointHoverRadius: 8,
          fill: true,
          tension: 0.45,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        animation: { duration: 1200. },
        plugins: { ...chartDefaults.plugins,
          legend: { display: false }
        },
        scales: chartDefaults.scales
      }
    });
  }

  // Subject bar chart
  const ctxB = document.getElementById('chart-bar');
  if (ctxB && !charts.bar) {
    const pcts = SUBJECTS.map(s => getPct(s));
    const cols = pcts.map(p => colorForPct(p));
    charts.bar = new Chart(ctxB, {
      type: 'bar',
      data: {
        labels: SUBJECTS.map(s => s.name.split(' ')[0]),
        datasets: [{
          label: 'Attendance %',
          data: pcts,
          backgroundColor: cols.map(c => c + '33'),
          borderColor: cols,
          borderWidth: 2,
          borderRadius: 8,
          borderSkipped: false,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        animation: { duration: 1000 },
        plugins: { ...chartDefaults.plugins, legend: { display: false } },
        scales: {
          ...chartDefaults.scales,
          y: { ...chartDefaults.scales.y, min: 0, max: 100, ticks: { ...chartDefaults.scales.y.ticks, callback: v => v + '%' } }
        }
      }
    });
  }

  // Pie chart
  const ctxP = document.getElementById('chart-pie');
  if (ctxP && !charts.pie) {
    const totalAtt  = SUBJECTS.reduce((a,s)=>a+s.attended,0);
    const totalMiss = SUBJECTS.reduce((a,s)=>a+(s.total-s.attended),0);
    charts.pie = new Chart(ctxP, {
      type: 'doughnut',
      data: {
        labels: ['Attended', 'Absent'],
        datasets: [{
          data: [totalAtt, totalMiss],
          backgroundColor: ['rgba(57,255,154,0.25)', 'rgba(255,77,109,0.25)'],
          borderColor:      ['#39ff9a', '#ff4d6d'],
          borderWidth: 2,
          hoverOffset: 8,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        cutout: '70%',
        animation: { duration: 1200, animateRotate: true },
        plugins: {
          ...chartDefaults.plugins,
          legend: { position: 'bottom', labels: { color: '#8899bb', font: { family: 'Space Grotesk', size: 12 }, boxWidth: 14, padding: 20 } }
        }
      }
    });
  }
}

/* ═══════════════════════════════════════════════════════════
   ALERTS PAGE
═══════════════════════════════════════════════════════════ */
function renderAlerts() {
  const dangerSubjs = SUBJECTS.filter(s => getPct(s) < 75);
  const safeSubjs   = SUBJECTS.filter(s => getPct(s) >= 75);
  const safeBunkSubjs = SUBJECTS.filter(s => getBunkCount(s) > 0);

  const content = document.getElementById('alerts-content');
  content.innerHTML = `
    <div class="page-header animate-in">
      <div class="page-header-title">🔔 <span class="neon-text">Alerts & Notifications</span></div>
      <div class="page-header-sub">Stay ahead — know before it's too late</div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px">
      <div style="grid-column:1/-1">
        <div class="section-title animate-in">Critical Alerts</div>
        <div class="alerts-list animate-in delay-1">
          ${dangerSubjs.map(s => `
          <div class="alert-full">
            <div class="alert-left alert-danger-bg">🚨</div>
            <div class="alert-right">
              <div class="alert-head">${s.name} — Below Safe Limit</div>
              <div class="alert-body">Current attendance is <b style="color:var(--neon-red)">${getPct(s)}%</b>. 
                You need to attend the next <b>${getNeededClasses(s)}</b> classes consecutively to reach 75%.</div>
              <div class="alert-time">⏰ Updated just now</div>
            </div>
          </div>`).join('')}
          ${dangerSubjs.length === 0 ? `
          <div class="alert-full" style="border-color:rgba(57,255,154,0.2)">
            <div class="alert-left" style="background:rgba(57,255,154,0.12)">✅</div>
            <div class="alert-right">
              <div class="alert-head">All Clear!</div>
              <div class="alert-body">No critical attendance alerts. Keep it up! 🎉</div>
            </div>
          </div>` : ''}
        </div>
      </div>

      <div>
        <div class="section-title animate-in delay-2">Warnings</div>
        <div class="alerts-list animate-in delay-2">
          ${SUBJECTS.filter(s => getPct(s) >= 75 && getPct(s) < 80).map(s => `
          <div class="alert-full warn">
            <div class="alert-left alert-warn-bg">⚠️</div>
            <div class="alert-right">
              <div class="alert-head">${s.name} — Borderline</div>
              <div class="alert-body">At <b style="color:var(--neon-yellow)">${getPct(s)}%</b>. 
                Safe for now but avoid missing more than <b>${getBunkCount(s)}</b> class(es).</div>
              <div class="alert-time">⏰ Updated just now</div>
            </div>
          </div>`).join('')}
          <div class="alert-full warn">
            <div class="alert-left alert-warn-bg">📅</div>
            <div class="alert-right">
              <div class="alert-head">Mid-Semester Alert</div>
              <div class="alert-body">Only ~4 weeks left in this semester. Every class counts — plan wisely.</div>
              <div class="alert-time">⏰ System reminder</div>
            </div>
          </div>
        </div>
      </div>

      <div>
        <div class="section-title animate-in delay-3">Good News 🎉</div>
        <div class="alerts-list animate-in delay-3">
          ${safeBunkSubjs.map(s => `
          <div class="alert-full info">
            <div class="alert-left alert-info-bg">🎯</div>
            <div class="alert-right">
              <div class="alert-head">${s.name} — ${getBunkCount(s)} Safe Bunk${getBunkCount(s)>1?'s':''} Available</div>
              <div class="alert-body">You can safely skip <b style="color:var(--neon-blue)">${getBunkCount(s)}</b> class(es) and still stay above 75%.</div>
              <div class="alert-time">⏰ Updated just now</div>
            </div>
          </div>`).join('')}
          ${safeSubjs.map(s => `
          <div class="alert-full info">
            <div class="alert-left alert-info-bg">✅</div>
            <div class="alert-right">
              <div class="alert-head">${s.name} — On Track</div>
              <div class="alert-body">Great job! Attendance is <b style="color:var(--neon-blue)">${getPct(s)}%</b> — above the safe limit.</div>
              <div class="alert-time">⏰ Updated just now</div>
            </div>
          </div>`).join('')}
        </div>
      </div>

    </div>`;
}

/* ═══════════════════════════════════════════════════════════
   PROFILE PAGE
═══════════════════════════════════════════════════════════ */
function renderProfile() {
  const overall = getOverall();
  const totalAtt = SUBJECTS.reduce((a,s)=>a+s.attended,0);
  const totalCls = SUBJECTS.reduce((a,s)=>a+s.total,0);
  const content = document.getElementById('profile-content');
  content.innerHTML = `
    <div class="page-header animate-in">
      <div class="page-header-title">👤 <span class="neon-text">Profile</span></div>
      <div class="page-header-sub">Your academic snapshot</div>
    </div>
    <div class="profile-grid">

      <div class="glass-card profile-avatar-card animate-in">
        <div class="profile-pic">AK</div>
        <div class="profile-name">${STUDENT.name}</div>
        <div class="profile-roll">${STUDENT.roll}</div>
        <div class="profile-dept">${STUDENT.branch}</div>
        <div class="profile-divider"></div>
        <div class="profile-stat-row">
          <div class="p-stat">
            <div class="p-stat-val">${overall}%</div>
            <div class="p-stat-lbl">Attendance</div>
          </div>
          <div class="p-stat">
            <div class="p-stat-val">${STUDENT.cgpa}</div>
            <div class="p-stat-lbl">CGPA</div>
          </div>
          <div class="p-stat">
            <div class="p-stat-val">${totalAtt}/${totalCls}</div>
            <div class="p-stat-lbl">Classes</div>
          </div>
        </div>
        <div class="profile-divider"></div>
        <div style="display:flex;flex-direction:column;gap:10px;text-align:left">
          ${SUBJECTS.map(s => `
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.82rem">
            <span style="color:var(--text-muted)">${s.icon} ${s.name.split(' ')[0]}</span>
            <div style="display:flex;align-items:center;gap:8px">
              <div style="width:60px;height:4px;background:rgba(255,255,255,0.06);border-radius:99px;overflow:hidden">
                <div style="width:${getPct(s)}%;height:100%;background:${colorForPct(getPct(s))};border-radius:99px"></div>
              </div>
              <span style="font-family:var(--font-mono);color:${colorForPct(getPct(s))};font-size:0.78rem">${getPct(s)}%</span>
            </div>
          </div>`).join('')}
        </div>
      </div>

      <div class="animate-in delay-1">
        <div class="glass-card card-pad" style="margin-bottom:16px">
          <div class="section-title">Academic Info</div>
          <div class="profile-info-grid">
            <div class="profile-row"><span class="profile-row-key">College</span><span class="profile-row-val" style="font-size:0.78rem;font-family:inherit">${STUDENT.college}</span></div>
            <div class="profile-row"><span class="profile-row-key">Branch</span><span class="profile-row-val" style="font-family:inherit;font-size:0.82rem">B.Tech CSE</span></div>
            <div class="profile-row"><span class="profile-row-key">Section</span><span class="profile-row-val">${STUDENT.section}</span></div>
            <div class="profile-row"><span class="profile-row-key">Semester</span><span class="profile-row-val">${STUDENT.semester}</span></div>
            <div class="profile-row"><span class="profile-row-key">CGPA</span><span class="profile-row-val">${STUDENT.cgpa} / 10</span></div>
            <div class="profile-row"><span class="profile-row-key">Status</span><span class="profile-row-badge">${getStatus(overall).label}</span></div>
          </div>
        </div>

        <div class="glass-card card-pad">
          <div class="section-title">Subject Report Card</div>
          <table style="width:100%;border-collapse:collapse;">
            <thead>
              <tr style="font-size:0.72rem;text-transform:uppercase;letter-spacing:1px;color:var(--text-faint)">
                <th style="text-align:left;padding:8px 0;font-weight:600">Subject</th>
                <th style="text-align:center;padding:8px 0;font-weight:600">Attended</th>
                <th style="text-align:center;padding:8px 0;font-weight:600">Total</th>
                <th style="text-align:center;padding:8px 0;font-weight:600">%</th>
                <th style="text-align:center;padding:8px 0;font-weight:600">Status</th>
              </tr>
            </thead>
            <tbody>
              ${SUBJECTS.map(s => {
                const pct = getPct(s);
                const col = colorForPct(pct);
                const st  = getStatus(pct);
                return `
                <tr style="border-top:1px solid rgba(255,255,255,0.04);font-size:0.85rem">
                  <td style="padding:12px 0;color:var(--text-primary)">${s.icon} ${s.name}</td>
                  <td style="text-align:center;font-family:var(--font-mono);color:var(--text-muted)">${s.attended}</td>
                  <td style="text-align:center;font-family:var(--font-mono);color:var(--text-muted)">${s.total}</td>
                  <td style="text-align:center;font-family:var(--font-mono);font-weight:700;color:${col}">${pct}%</td>
                  <td style="text-align:center"><span class="pill ${pct>=75?'pill-green':pct>=50?'pill-yellow':'pill-red'}">${st.label}</span></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

    </div>`;
}

/* ═══════════════════════════════════════════════════════════
   FULL APP HTML BUILDER
═══════════════════════════════════════════════════════════ */
function buildApp() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <!-- Login Page -->
    <div class="page active" id="page-login"></div>

    <!-- Dashboard Page -->
    <div class="page" id="page-dashboard">
      <div class="main-bg"></div>
      ${navbarHTML()}
      <div class="main-content" id="dash-content"></div>
    </div>

    <!-- Predictor Page -->
    <div class="page" id="page-predictor">
      <div class="main-bg"></div>
      ${navbarHTML()}
      <div class="main-content" id="pred-content"></div>
    </div>

    <!-- Analytics Page -->
    <div class="page" id="page-analytics">
      <div class="main-bg"></div>
      ${navbarHTML()}
      <div class="main-content" id="analytics-content"></div>
    </div>

    <!-- Alerts Page -->
    <div class="page" id="page-alerts">
      <div class="main-bg"></div>
      ${navbarHTML()}
      <div class="main-content" id="alerts-content"></div>
    </div>

    <!-- Profile Page -->
    <div class="page" id="page-profile">
      <div class="main-bg"></div>
      ${navbarHTML()}
      <div class="main-content" id="profile-content"></div>
    </div>
  `;

  // Render login
  renderLogin();

  // Global nav click delegation
  document.addEventListener('click', e => {
    const link = e.target.closest('[data-page]');
    if (link) navigate(link.dataset.page);

    // Hamburger
    if (e.target.closest('#ham-btn')) {
      document.getElementById('mobile-nav')?.classList.toggle('open');
    }

    // Bell → go to alerts
    if (e.target.closest('#bell-btn')) navigate('alerts');
    // Avatar → go to profile
    if (e.target.closest('#avatar-btn')) navigate('profile');
  });
}

/* ─── Boot ───────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', buildApp);
