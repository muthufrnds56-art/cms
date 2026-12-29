'use strict';

const STORE_USERS = 'cms_gh_users_v1';
const STORE_COMPLAINTS = 'cms_gh_complaints_v1';
const STORE_SESSION = 'cms_gh_session_v1';

const appEl = document.getElementById('app');

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}
function timeStr() {
  return new Date().toTimeString().slice(0, 8);
}
function makeId() {
  return (
    Math.floor(Date.now() / 1000).toString(16) +
    Math.random().toString(16).slice(2, 10) +
    Math.random().toString(16).slice(2, 10)
  ).slice(0, 24);
}
function esc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function hashPassword(pw) {
  if (window.crypto && window.crypto.subtle) {
    const buf = new TextEncoder().encode(pw);
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return 'plain:' + pw;
}

function getUsers() {
  try {
    return JSON.parse(localStorage.getItem(STORE_USERS) || '[]');
  } catch {
    return [];
  }
}
function saveUsers(list) {
  localStorage.setItem(STORE_USERS, JSON.stringify(list));
}
function getComplaints() {
  try {
    const raw = localStorage.getItem(STORE_COMPLAINTS);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
}
function saveComplaints(list) {
  localStorage.setItem(STORE_COMPLAINTS, JSON.stringify(list));
}
function getSession() {
  try {
    return JSON.parse(localStorage.getItem(STORE_SESSION) || '{}');
  } catch {
    return {};
  }
}
function setSession(s) {
  localStorage.setItem(STORE_SESSION, JSON.stringify(s));
}

async function seedIfEmpty() {
  let users = getUsers();
  let demoUser = users.find(u => u.phone === '9999999999');
  if (!demoUser) {
    demoUser = {
      id: makeId(),
      name: 'Demo User',
      phone: '9999999999',
      email: 'demo@cms.gov.in',
      passwordHash: await hashPassword('demo123'),
      gender: 'Other'
    };
    users.push(demoUser);
    saveUsers(users);
  }

  if (!localStorage.getItem(STORE_COMPLAINTS)) {
    saveComplaints([
      {
        _id: makeId(),
        user_id: demoUser.id,
        name: 'Demo User',
        mobile: '9999999999',
        age: '24',
        email: 'demo@cms.gov.in',
        type: 'Cyber Crime',
        date: todayStr(),
        time: timeStr(),
        status: 'Pending'
      },
      {
        _id: makeId(),
        user_id: demoUser.id,
        name: 'Demo User',
        mobile: '9999999999',
        age: '24',
        email: 'demo@cms.gov.in',
        type: 'Fraud / Scam',
        date: todayStr(),
        time: '09:15:00',
        status: 'Solved'
      }
    ]);
  }
}

function go(route) {
  window.location.hash = route;
}

function userHeader() {
  return `
    <header>
      <h2>CMS</h2>
      <nav>
        <a href="#dashboard">Dashboard</a>
        <a href="#complaint_history">Complaint History</a>
        <a id="userLogoutLink">Logout</a>
      </nav>
    </header>
  `;
}

function adminHeader(title) {
  return `
    <header>
      <h2 class="admin-title">${esc(title)}</h2>
      <nav>
        <a href="#admin_dashboard">Dashboard</a>
        <a href="#admin_unsolved">Unsolved</a>
        <a href="#admin_solved">Solved</a>
        <a id="adminLogoutLink">Logout</a>
      </nav>
    </header>
  `;
}

function bindUserLogout() {
  const el = document.getElementById('userLogoutLink');
  if (el) {
    el.addEventListener('click', () => {
      const s = getSession();
      delete s.user;
      setSession(s);
      go('login');
    });
  }
}

function bindAdminLogout() {
  const el = document.getElementById('adminLogoutLink');
  if (el) {
    el.addEventListener('click', () => {
      const s = getSession();
      delete s.admin;
      setSession(s);
      go('admin');
    });
  }
}

function renderLogin(error = '') {
  document.body.classList.remove('admin-auth');
  appEl.innerHTML = `
    <div class="auth-shell">
      <div class="auth-card">
        <h2>Login</h2>
        ${error ? `<div class="error-box">${esc(error)}</div>` : ''}
        <form id="loginForm">
          <input type="tel" name="phone" placeholder="Phone Number" required>
          <input type="password" name="password" placeholder="Password" required>
          <button type="submit">Login</button>
        </form>
        <p>Don't have an account? <a href="#signup">Sign Up</a></p>
        <p><a href="#admin">Admin Login</a></p>
        <div class="demo-note">
          Live GitHub Pages Edition (saved in your browser)<br>
          Demo User: <b>9999999999</b> / <b>demo123</b> &nbsp;|&nbsp; Admin: <b>giri</b> / <b>giri</b>
        </div>
      </div>
    </div>
  `;
  document.getElementById('loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const phone = String(fd.get('phone') || '').trim();
    const password = String(fd.get('password') || '');
    const hash = await hashPassword(password);
    const user = getUsers().find(u => u.phone === phone && u.passwordHash === hash);
    if (!user) {
      renderLogin('Invalid phone number or password!');
      return;
    }
    const s = getSession();
    s.user = user.id;
    setSession(s);
    go('dashboard');
  });
}

function renderSignup(error = '') {
  document.body.classList.remove('admin-auth');
  appEl.innerHTML = `
    <div class="auth-shell">
      <div class="auth-card">
        <h2>Sign Up</h2>
        ${error ? `<div class="error-box">${esc(error)}</div>` : ''}
        <form id="signupForm">
          <input type="text" name="name" placeholder="Full Name" required>
          <input type="tel" name="phone" placeholder="Mobile Number" required>
          <input type="email" name="email" placeholder="Email (Optional)">
          <input type="password" name="password" placeholder="Password" required>
          <div class="gender">
            <label><input type="radio" name="gender" value="Male" required> Male</label>
            <label><input type="radio" name="gender" value="Female"> Female</label>
            <label><input type="radio" name="gender" value="Other"> Other</label>
          </div>
          <button type="submit">Sign Up</button>
        </form>
        <p>Already have an account? <a href="#login">Login</a></p>
      </div>
    </div>
  `;
  document.getElementById('signupForm').addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const name = String(fd.get('name') || '').trim();
    const phone = String(fd.get('phone') || '').trim();
    const email = String(fd.get('email') || '').trim();
    const password = String(fd.get('password') || '');
    const gender = String(fd.get('gender') || '').trim();
    if (!name || !phone || !password || !gender) {
      renderSignup('Please fill in all required fields.');
      return;
    }
    const users = getUsers();
    if (users.some(u => u.phone === phone)) {
      renderSignup('Phone number is already registered!');
      return;
    }
    if (email && users.some(u => u.email === email)) {
      renderSignup('Email already exists!');
      return;
    }
    users.push({
      id: makeId(),
      name,
      phone,
      email,
      passwordHash: await hashPassword(password),
      gender
    });
    saveUsers(users);
    go('login');
  });
}

function renderDashboard(user) {
  document.body.classList.remove('admin-auth');
  appEl.innerHTML = `
    ${userHeader()}
    <div class="wrapper">
      <div class="card" id="complaint">
        <h2>Complaint Details</h2>
        <p style="text-align:center;color:#e5e5e5;margin-bottom:14px;">Welcome, <b>${esc(user.name)}</b></p>
        <form id="complaintForm">
          <div class="input-field">
            <label>Full Name</label>
            <input type="text" name="name" value="${esc(user.name)}" required>
          </div>
          <div class="input-field">
            <label>Mobile Number</label>
            <input type="tel" name="mobile" value="${esc(user.phone)}" required>
          </div>
          <div class="input-field">
            <label>Age</label>
            <input type="number" name="age" min="1" max="120" required>
          </div>
          <div class="input-field">
            <label>Email</label>
            <input type="email" name="email" value="${esc(user.email || '')}" required>
          </div>
          <div class="input-field">
            <label>Complaint Type</label>
            <select name="type" id="complaintType" required>
              <option value="">Select type...</option>
              <option>Harassment</option>
              <option>Theft</option>
              <option>Fraud / Scam</option>
              <option>Cyber Crime</option>
              <option>Domestic Violence</option>
              <option>Threats / Blackmail</option>
              <option>Other</option>
            </select>
          </div>
          <div class="input-field hidden" id="otherBox">
            <label>Specify Other Type</label>
            <input type="text" name="other_type" id="otherTypeInput">
          </div>
          <button type="submit" class="btn-primary">Submit Complaint</button>
        </form>
      </div>

      <div class="card">
        <h2>Contact Information</h2>
        <div class="contact-row"><i class="fa-solid fa-phone"></i><b>Phone :</b><span>+91 98765 43210</span><span>+91 91234 56789</span></div>
        <div class="contact-row"><i class="fa-solid fa-envelope"></i><b>Email :</b><span>support@cms.gov.in</span><span>helpdesk@cms.gov.in</span></div>
        <div class="contact-row"><i class="fa-solid fa-location-dot"></i><b>Address :</b><span>Bengaluru, Karnataka</span><span>Mumbai, Maharashtra</span></div>
      </div>

      <div class="card">
        <h2>Help &amp; Support</h2>
        <ul class="help-list">
          <li><span>1</span> Register using correct personal details to ensure proper communication.</li>
          <li><span>2</span> Choose the most relevant complaint category for faster resolution.</li>
          <li><span>3</span> Submit factual information only; false complaints may attract action.</li>
          <li><span>4</span> After submission, save the generated Complaint Reference ID.</li>
          <li><span>5</span> Track complaint status from the Complaint History section.</li>
        </ul>
      </div>
    </div>
  `;
  bindUserLogout();
  const typeEl = document.getElementById('complaintType');
  const otherBox = document.getElementById('otherBox');
  const otherInput = document.getElementById('otherTypeInput');
  typeEl.addEventListener('change', () => {
    const show = typeEl.value === 'Other';
    otherBox.classList.toggle('hidden', !show);
    otherInput.required = show;
    if (!show) otherInput.value = '';
  });
  document.getElementById('complaintForm').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    let type = String(fd.get('type') || '').trim();
    if (type === 'Other') {
      type = String(fd.get('other_type') || '').trim() || 'Other';
    }
    const complaint = {
      _id: makeId(),
      user_id: user.id,
      name: String(fd.get('name') || '').trim(),
      mobile: String(fd.get('mobile') || '').trim(),
      age: String(fd.get('age') || '').trim(),
      email: String(fd.get('email') || '').trim(),
      type,
      date: todayStr(),
      time: timeStr(),
      status: 'Pending'
    };
    const list = getComplaints();
    list.unshift(complaint);
    saveComplaints(list);
    go(`complaint_receipt/${complaint._id}`);
  });
}

function renderReceipt(complaint, isAdmin = false) {
  document.body.classList.remove('admin-auth');
  const statusClass = complaint.status === 'Solved' ? 'status-solved' : 'status-pending';
  appEl.innerHTML = `
    ${isAdmin ? adminHeader('Admin Dashboard') : userHeader()}
    <div class="wrapper">
      <div class="card">
        <h2>${isAdmin ? 'Complaint Resolution Receipt' : 'Complaint Receipt'}</h2>
        <div class="detail-row"><b>Reference ID:</b><span>${esc(complaint._id)}</span></div>
        <div class="detail-row"><b>Name:</b><span>${esc(complaint.name)}</span></div>
        <div class="detail-row"><b>Mobile:</b><span>${esc(complaint.mobile)}</span></div>
        <div class="detail-row"><b>Age:</b><span>${esc(complaint.age)}</span></div>
        <div class="detail-row"><b>Email:</b><span>${esc(complaint.email)}</span></div>
        <div class="detail-row"><b>Complaint Type:</b><span>${esc(complaint.type)}</span></div>
        <div class="detail-row"><b>Date:</b><span>${esc(complaint.date)}</span></div>
        <div class="detail-row"><b>Time:</b><span>${esc(complaint.time || '')}</span></div>
        <div class="detail-row"><b>Status:</b><span class="status-badge ${statusClass}">${esc(complaint.status)}</span></div>
        <div style="text-align:center;margin-top:16px;">
          <button type="button" class="btn-sm" id="printReceiptBtn"><i class="fa-solid fa-print"></i> Print</button>
          <a class="btn-sm secondary" href="#${isAdmin ? 'admin_solved' : 'complaint_history'}">
            ${isAdmin ? 'View All Solved Complaints' : 'View Complaint History'}
          </a>
        </div>
      </div>
    </div>
  `;
  if (isAdmin) bindAdminLogout(); else bindUserLogout();
  document.getElementById('printReceiptBtn').addEventListener('click', () => window.print());
}

function renderHistory(user) {
  document.body.classList.remove('admin-auth');
  const list = getComplaints().filter(c => c.user_id === user.id);
  appEl.innerHTML = `
    ${userHeader()}
    <div class="wrapper">
      <h2 class="page-title">Complaint History</h2>
      ${list.length ? list.map(c => `
        <div class="card">
          <div class="card-header">
            <i class="fa-solid ${c.status === 'Solved' ? 'fa-circle-check solved' : 'fa-circle-exclamation'}"></i>
            <span><b>${esc(c.type)}</b> Complaint</span>
          </div>
          <p><b>Reference ID:</b> ${esc(c._id)}</p>
          <p><b>Name:</b> ${esc(c.name)}</p>
          <p><b>Mobile:</b> ${esc(c.mobile)}</p>
          <p><b>Age:</b> ${esc(c.age)}</p>
          <p><b>Email:</b> ${esc(c.email)}</p>
          <p><b>Status:</b> <span class="status-badge ${c.status === 'Solved' ? 'status-solved' : 'status-pending'}">${esc(c.status || 'Pending')}</span></p>
          <p><small>${esc(c.date)} ${esc(c.time || '')}</small></p>
          <a class="btn-sm secondary" href="#complaint_receipt/${encodeURIComponent(c._id)}">View Receipt</a>
        </div>
      `).join('') : '<div class="card no-complaints">No complaints found.</div>'}
    </div>
  `;
  bindUserLogout();
}

function renderAdminLogin(error = '') {
  document.body.classList.add('admin-auth');
  appEl.innerHTML = `
    <div class="auth-shell">
      <div class="auth-card admin-card">
        <h2>Admin Login</h2>
        ${error ? `<div class="error-box">${esc(error)}</div>` : ''}
        <form id="adminLoginForm">
          <input type="text" name="username" placeholder="Username" required>
          <input type="password" name="password" placeholder="Password" required>
          <button type="submit">Login</button>
        </form>
        <p><a href="#login">Back to User Login</a></p>
        <div class="demo-note">Default admin: <b>giri</b> / <b>giri</b></div>
      </div>
    </div>
  `;
  document.getElementById('adminLoginForm').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const username = String(fd.get('username') || '').trim();
    const password = String(fd.get('password') || '');
    if (username === 'giri' && password === 'giri') {
      const s = getSession();
      s.admin = true;
      setSession(s);
      go('admin_dashboard');
    } else {
      renderAdminLogin('Invalid admin credentials!');
    }
  });
}

function markSolved(id) {
  const list = getComplaints();
  const item = list.find(c => c._id === id);
  if (!item) return null;
  item.status = 'Solved';
  saveComplaints(list);
  return item;
}

function renderAdminList(mode) {
  document.body.classList.remove('admin-auth');
  const all = getComplaints();
  const today = todayStr();
  const items =
    mode === 'today' ? all.filter(c => c.date === today)
    : mode === 'solved' ? all.filter(c => c.status === 'Solved')
    : all.filter(c => c.status !== 'Solved');

  const headerTitle =
    mode === 'today' ? 'Admin Dashboard'
    : mode === 'solved' ? 'Solved Complaints'
    : 'Unsolved Complaints';
  const pageTitle =
    mode === 'today' ? "Today's Complaints"
    : mode === 'solved' ? 'All Solved Complaints'
    : 'All Unsolved Complaints';
  const emptyText =
    mode === 'today' ? 'No complaints for today.'
    : mode === 'solved' ? 'No solved complaints yet.'
    : 'No unsolved complaints.';

  appEl.innerHTML = `
    ${adminHeader(headerTitle)}
    <div class="wrapper">
      <h2 class="page-title">${pageTitle}</h2>
      ${items.length ? items.map(c => `
        <div class="card">
          <div class="card-header">
            <i class="fa-solid ${c.status === 'Solved' ? 'fa-circle-check solved' : 'fa-circle-exclamation'}"></i>
            <span><b>${esc(c.type)}</b> Complaint</span>
          </div>
          <p><b>Reference ID:</b> ${esc(c._id)}</p>
          <p><b>Name:</b> ${esc(c.name)}</p>
          <p><b>Phone:</b> ${esc(c.mobile)}</p>
          <p><b>Email:</b> ${esc(c.email)}</p>
          <p><small>${esc(c.date)} ${esc(c.time || '')}</small></p>
          ${c.status !== 'Solved'
            ? `<button type="button" class="btn-sm solve-btn" data-id="${esc(c._id)}" data-receipt="${mode === 'unsolved' ? '1' : '0'}">Mark as Solved</button>`
            : `<span class="status-badge status-solved">Solved</span>`
          }
        </div>
      `).join('') : `<div class="card no-complaints">${emptyText}</div>`}
    </div>
  `;
  bindAdminLogout();
  appEl.querySelectorAll('.solve-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const updated = markSolved(btn.dataset.id);
      if (!updated) return;
      if (btn.dataset.receipt === '1') {
        go(`admin_receipt/${updated._id}`);
      } else {
        go('admin_solved');
      }
    });
  });
}

function router() {
  const hash = window.location.hash.replace(/^#/, '') || 'login';
  const session = getSession();
  const user = session.user ? getUsers().find(u => u.id === session.user) : null;

  if (hash === 'login') return renderLogin();
  if (hash === 'signup') return renderSignup();
  if (hash === 'dashboard') return user ? renderDashboard(user) : go('login');
  if (hash === 'complaint_history') return user ? renderHistory(user) : go('login');
  if (hash.startsWith('complaint_receipt/')) {
    if (!user) return go('login');
    const id = decodeURIComponent(hash.split('/')[1] || '');
    const c = getComplaints().find(x => x._id === id && x.user_id === user.id);
    if (!c) {
      appEl.innerHTML = `${userHeader()}<div class="wrapper"><div class="card no-complaints">Complaint not found.</div></div>`;
      bindUserLogout();
      return;
    }
    return renderReceipt(c, false);
  }
  if (hash === 'admin') return renderAdminLogin();
  if (hash === 'admin_dashboard') return session.admin ? renderAdminList('today') : go('admin');
  if (hash === 'admin_unsolved') return session.admin ? renderAdminList('unsolved') : go('admin');
  if (hash === 'admin_solved') return session.admin ? renderAdminList('solved') : go('admin');
  if (hash.startsWith('admin_receipt/')) {
    if (!session.admin) return go('admin');
    const id = decodeURIComponent(hash.split('/')[1] || '');
    const c = getComplaints().find(x => x._id === id);
    if (!c) {
      appEl.innerHTML = `${adminHeader('Admin Dashboard')}<div class="wrapper"><div class="card no-complaints">Complaint not found.</div></div>`;
      bindAdminLogout();
      return;
    }
    return renderReceipt(c, true);
  }
  return renderLogin();
}

window.addEventListener('hashchange', router);

seedIfEmpty().then(router);
