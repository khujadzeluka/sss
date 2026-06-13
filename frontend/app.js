const API_URL = 'https://raw.githubusercontent.com/lomsadze123/movie-api/refs/heads/main/data.json';

let allData = [];
let bookmarks = JSON.parse(localStorage.getItem('bookmarks') || '[]');
let currentPage = 'home';
let searchQuery = '';
let isLoggedIn = !!localStorage.getItem('loggedIn');

const movieIcon = `<svg class="card-icon" viewBox="0 0 20 20" fill="currentColor"><path d="M16.956 0H3.044A3.044 3.044 0 0 0 0 3.044v13.912A3.044 3.044 0 0 0 3.044 20h13.912A3.044 3.044 0 0 0 20 16.956V3.044A3.044 3.044 0 0 0 16.956 0ZM4 6H2V4h2v2Zm14 0h-2V4h2v2Zm0 10h-2v-2h2v2ZM4 16H2v-2h2v2Zm8-2a4 4 0 1 1 0-8 4 4 0 0 1 0 8Z"/></svg>`;
const tvIcon = `<svg class="card-icon" viewBox="0 0 20 20" fill="currentColor"><path d="M20 4.481H9.08l2.7-3.278L10.22 0 7 3.909 3.78.029 2.22 1.203l2.7 3.278H0V20h20V4.481Zm-8 11.962H4V6.42h8v10.023Zm5-3.148H14v-1.926h3v1.926Zm0-4.444H14V6.925h3v1.926Z"/></svg>`;
const bookmarkEmptySVG = `<svg width="12" height="14" viewBox="0 0 12 14" fill="none"><path d="M10.5 0h-9A1.5 1.5 0 0 0 0 1.5v12l6-3 6 3v-12A1.5 1.5 0 0 0 10.5 0Z" stroke="white" stroke-width="1.5"/></svg>`;
const bookmarkFilledSVG = `<svg width="12" height="14" viewBox="0 0 12 14" fill="white"><path d="M10.5 0h-9A1.5 1.5 0 0 0 0 1.5v12l6-3 6 3v-12A1.5 1.5 0 0 0 10.5 0Z"/></svg>`;
const playIcon = `<svg width="30" height="30" viewBox="0 0 30 30" fill="white"><circle cx="15" cy="15" r="15" fill="white" opacity="0.2"/><path d="M11 9l12 6-12 6V9z" fill="white"/></svg>`;

function isBookmarked(title) { return bookmarks.includes(title); }

function toggleBookmark(title, e) {
  e.stopPropagation();
  if (bookmarks.includes(title)) {
    bookmarks = bookmarks.filter(b => b !== title);
  } else {
    bookmarks.push(title);
  }
  localStorage.setItem('bookmarks', JSON.stringify(bookmarks));
  renderCurrentPage();
}

function buildMeta(item) {
  const icon = item.category === 'Movie' ? movieIcon : tvIcon;
  return `<span>${item.year}</span><span class="dot"></span>${icon}<span>${item.category}</span><span class="dot"></span><span>${item.rating}</span>`;
}

function buildBookmarkBtn(title) {
  const bm = isBookmarked(title);
  return `<button class="bookmark-btn${bm ? ' bookmarked' : ''}" onclick="toggleBookmark('${title.replace(/'/g,"\\'")}', event)" aria-label="${bm ? 'Remove bookmark' : 'Add bookmark'}">${bm ? bookmarkFilledSVG : bookmarkEmptySVG}</button>`;
}

function renderTrending(items) {
  const el = document.getElementById('trending-list');
  el.innerHTML = items.filter(i => i.isTrending).map(item => `
    <div class="trending-card">
      <img src="${item.thumbnail.regular.large}" alt="${item.title}" loading="lazy">
      <div class="card-overlay"></div>
      ${buildBookmarkBtn(item.title)}
      <div class="card-info">
        <div class="card-meta">${buildMeta(item)}</div>
        <div class="card-title">${item.title}</div>
      </div>
    </div>
  `).join('');
}

function renderGrid(containerId, items) {
  const el = document.getElementById(containerId);
  if (!items.length) {
    el.innerHTML = '<p class="empty-state">Nothing here yet.</p>';
    return;
  }
  el.innerHTML = items.map(item => `
    <div class="media-card">
      <div class="thumb-wrap">
        <img src="${item.thumbnail.regular.medium}" alt="${item.title}" loading="lazy">
        <div class="play-btn">
          <div class="play-pill">${playIcon} Play</div>
        </div>
        ${buildBookmarkBtn(item.title)}
      </div>
      <div class="card-meta">${buildMeta(item)}</div>
      <div class="card-title">${item.title}</div>
    </div>
  `).join('');
}

function navigate(page) {
  currentPage = page;
  searchQuery = '';
  document.getElementById('search-input').value = '';
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.querySelector(`[data-page="${page}"]`).classList.add('active');
  renderCurrentPage();
}

function renderCurrentPage() {
  if (searchQuery) {
    renderSearch();
    return;
  }
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  document.getElementById('page-' + currentPage).classList.remove('hidden');

  if (currentPage === 'home') {
    renderTrending(allData);
    renderGrid('recommended-list', allData.filter(i => !i.isTrending));
  } else if (currentPage === 'movies') {
    renderGrid('movies-list', allData.filter(i => i.category === 'Movie'));
  } else if (currentPage === 'tv') {
    renderGrid('tv-list', allData.filter(i => i.category === 'TV Series'));
  } else if (currentPage === 'bookmarks') {
    const bmMovies = allData.filter(i => isBookmarked(i.title) && i.category === 'Movie');
    const bmTv = allData.filter(i => isBookmarked(i.title) && i.category === 'TV Series');
    renderGrid('bookmarked-movies-list', bmMovies);
    renderGrid('bookmarked-tv-list', bmTv);
  }
}

function handleSearch(q) {
  searchQuery = q.trim().toLowerCase();
  renderCurrentPage();
}

function renderSearch() {
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  document.getElementById('page-search').classList.remove('hidden');
  const results = allData.filter(i => i.title.toLowerCase().includes(searchQuery));
  document.getElementById('search-result-title').textContent = `Found ${results.length} result${results.length !== 1 ? 's' : ''} for '${searchQuery}'`;
  renderGrid('search-list', results);
}

async function loadData() {
  try {
    const res = await fetch(API_URL);
    allData = await res.json();
    allData = allData.map(item => ({
      ...item,
      isBookmarked: isBookmarked(item.title)
    }));
    renderCurrentPage();
  } catch (e) {
    console.error('Failed to load data', e);
  }
}

function showSignup() {
  document.getElementById('login-card').classList.add('hidden');
  document.getElementById('signup-card').classList.remove('hidden');
  return false;
}

function showLogin() {
  document.getElementById('signup-card').classList.add('hidden');
  document.getElementById('login-card').classList.remove('hidden');
  return false;
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function setError(id, msg) {
  document.getElementById(id).textContent = msg;
}

function clearErrors(...ids) {
  ids.forEach(id => document.getElementById(id).textContent = '');
}

function handleLogin() {
  clearErrors('login-email-err', 'login-pass-err');
  const email = document.getElementById('login-email').value.trim();
  const pass = document.getElementById('login-password').value;
  let valid = true;

  if (!email) { setError('login-email-err', "Can't be empty"); document.getElementById('login-email').classList.add('error'); valid = false; }
  else if (!validateEmail(email)) { setError('login-email-err', "Invalid email"); document.getElementById('login-email').classList.add('error'); valid = false; }
  else document.getElementById('login-email').classList.remove('error');

  if (!pass) { setError('login-pass-err', "Can't be empty"); document.getElementById('login-password').classList.add('error'); valid = false; }
  else document.getElementById('login-password').classList.remove('error');

  if (!valid) return;

  const stored = JSON.parse(localStorage.getItem('user') || 'null');
  if (!stored || stored.email !== email || stored.password !== pass) {
    setError('login-pass-err', 'Incorrect email or password');
    document.getElementById('login-password').classList.add('error');
    return;
  }
  loginSuccess();
}

function handleSignup() {
  clearErrors('signup-email-err', 'signup-pass-err', 'signup-repeat-err');
  const email = document.getElementById('signup-email').value.trim();
  const pass = document.getElementById('signup-password').value;
  const repeat = document.getElementById('signup-repeat').value;
  let valid = true;

  if (!email) { setError('signup-email-err', "Can't be empty"); document.getElementById('signup-email').classList.add('error'); valid = false; }
  else if (!validateEmail(email)) { setError('signup-email-err', "Invalid email"); document.getElementById('signup-email').classList.add('error'); valid = false; }
  else document.getElementById('signup-email').classList.remove('error');

  if (!pass) { setError('signup-pass-err', "Can't be empty"); document.getElementById('signup-password').classList.add('error'); valid = false; }
  else if (pass.length < 8) { setError('signup-pass-err', "Min 8 characters"); document.getElementById('signup-password').classList.add('error'); valid = false; }
  else document.getElementById('signup-password').classList.remove('error');

  if (!repeat) { setError('signup-repeat-err', "Can't be empty"); document.getElementById('signup-repeat').classList.add('error'); valid = false; }
  else if (repeat !== pass) { setError('signup-repeat-err', "Passwords don't match"); document.getElementById('signup-repeat').classList.add('error'); valid = false; }
  else document.getElementById('signup-repeat').classList.remove('error');

  if (!valid) return;

  localStorage.setItem('user', JSON.stringify({ email, password: pass }));
  loginSuccess();
}

function loginSuccess() {
  localStorage.setItem('loggedIn', '1');
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  loadData();
}

function handleLogout() {
  localStorage.removeItem('loggedIn');
  document.getElementById('app').classList.add('hidden');
  document.getElementById('auth-screen').classList.remove('hidden');
  showLogin();
}

if (isLoggedIn) {
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  loadData();
}
