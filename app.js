// ─── CONFIG ───────────────────────────────────────────────────────
const STORAGE_KEY = 'wildcard_applied_v1';

const TAG_CLASS_MAP = {
    'AI & Tech': 'tag-ai-tech',
    'Law & Legal Tech': 'tag-law',
    'Policy & Intelligence': 'tag-policy',
    'Fellowships & Academia': 'tag-fellow',
    'Venture & Finance': 'tag-venture',
    'Remote & Creative': 'tag-remote',
    'Wildcard & Absurd': 'tag-wild',
    'Other': 'tag-other'
};

const DOT_COLOR_MAP = {
    'AI & Tech': '#7c5cfc',
    'Law & Legal Tech': '#0ea5e9',
    'Policy & Intelligence': '#f59e0b',
    'Fellowships & Academia': '#10b981',
    'Venture & Finance': '#f43f5e',
    'Remote & Creative': '#a78bfa',
    'Wildcard & Absurd': '#fb923c',
    'Other': '#64748b'
};

// ─── STATE ────────────────────────────────────────────────────────
let applied = new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'));
let currentFilter = 'all';
let currentSearch = '';
let displayedJobs = [...JOBS_DATA];
let openJobIndex = null;

// ─── DOM REFS ─────────────────────────────────────────────────────
const grid = document.getElementById('jobs-grid');
const searchInput = document.getElementById('search-input');
const filterBtns = document.querySelectorAll('.tag-btn');
const modalOverlay = document.getElementById('modal-overlay');
const modalClose = document.getElementById('modal-close');
const resultsInfo = document.getElementById('results-info');
const noResults = document.getElementById('no-results');

// stats
const statTotal = document.getElementById('stat-total');
const statApplied = document.getElementById('stat-applied');
const statRemaining = document.getElementById('stat-remaining');
const progressBar = document.getElementById('progress-bar');

// modal fields
const modalOrg = document.getElementById('modal-org');
const modalRole = document.getElementById('modal-role');
const modalTag = document.getElementById('modal-tag');
const modalCat = document.getElementById('modal-cat');
const modalDesc = document.getElementById('modal-desc');
const modalProfile = document.getElementById('modal-profile');
const modalEmailSubject = document.getElementById('modal-email-subject');
const modalEmailBody = document.getElementById('modal-email-body');
const modalApplyLink = document.getElementById('modal-apply-link');
const modalMailtoBtn = document.getElementById('modal-mailto-btn');
const modalCopyBtn = document.getElementById('modal-copy-btn');
const modalMarkBtn = document.getElementById('modal-mark-btn');

// ─── HELPERS ──────────────────────────────────────────────────────
function saveApplied() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...applied]));
}

function getJobId(job) {
    return `${job.org}||${job.role}`;
}

function isApplied(job) {
    return applied.has(getJobId(job));
}

function updateStats() {
    const total = JOBS_DATA.length;
    const appliedCount = applied.size;
    const remaining = total - appliedCount;
    const pct = ((appliedCount / total) * 100).toFixed(1);

    statTotal.textContent = `${total} Opportunities`;
    statApplied.textContent = `${appliedCount} Applied`;
    statRemaining.textContent = `${remaining} Remaining`;
    progressBar.style.width = `${pct}%`;
}

function buildMailtoLink(job) {
    const subject = encodeURIComponent(job.emailSubject);
    const body = encodeURIComponent(job.emailBody);
    return `mailto:?subject=${subject}&body=${body}`;
}

// ─── FILTER + SEARCH ──────────────────────────────────────────────
function getFiltered() {
    let jobs = JOBS_DATA;

    if (currentFilter === '__applied__') {
        jobs = jobs.filter(j => isApplied(j));
    } else if (currentFilter === '__pending__') {
        jobs = jobs.filter(j => !isApplied(j));
    } else if (currentFilter !== 'all') {
        jobs = jobs.filter(j => j.tag === currentFilter);
    }

    if (currentSearch.trim()) {
        const q = currentSearch.toLowerCase();
        jobs = jobs.filter(j =>
            j.org.toLowerCase().includes(q) ||
            j.role.toLowerCase().includes(q) ||
            j.cat.toLowerCase().includes(q) ||
            j.desc.toLowerCase().includes(q) ||
            j.profile.toLowerCase().includes(q)
        );
    }

    return jobs;
}

// ─── RENDER ───────────────────────────────────────────────────────
function renderGrid() {
    displayedJobs = getFiltered();
    grid.innerHTML = '';

    if (displayedJobs.length === 0) {
        noResults.classList.remove('hidden');
        resultsInfo.textContent = 'No results found';
        return;
    }

    noResults.classList.add('hidden');
    resultsInfo.textContent = `Showing ${displayedJobs.length} of ${JOBS_DATA.length} opportunities`;

    const frag = document.createDocumentFragment();

    displayedJobs.forEach((job, i) => {
        const card = document.createElement('div');
        card.className = 'card' + (isApplied(job) ? ' applied' : '');
        card.dataset.index = i;

        const tagClass = TAG_CLASS_MAP[job.tag] || 'tag-other';
        const dotColor = DOT_COLOR_MAP[job.tag] || '#64748b';

        card.innerHTML = `
      <div class="card-header">
        <div class="card-org">${escHtml(job.org)}</div>
        <div class="card-tag-dot" style="background:${dotColor}"></div>
      </div>
      <div class="card-role">${escHtml(job.role)}</div>
      <div class="card-desc">${escHtml(job.desc)}</div>
      <div class="card-footer">
        <span class="card-tag-pill ${tagClass}">${escHtml(job.tag)}</span>
        <span class="card-cta">Open →</span>
      </div>
    `;

        card.addEventListener('click', () => openModal(i));
        frag.appendChild(card);
    });

    grid.appendChild(frag);
}

function escHtml(str) {
    const d = document.createElement('div');
    d.textContent = str;
    return d.innerHTML;
}

// ─── MODAL ────────────────────────────────────────────────────────
function openModal(displayIndex) {
    const job = displayedJobs[displayIndex];
    openJobIndex = displayIndex;

    const tagClass = TAG_CLASS_MAP[job.tag] || 'tag-other';

    modalOrg.textContent = job.org;
    modalRole.textContent = job.role;
    modalTag.textContent = job.tag;
    modalTag.className = `modal-tag ${tagClass}`;
    modalCat.textContent = job.cat;
    modalDesc.textContent = job.desc;
    modalProfile.textContent = job.profile;
    modalEmailSubject.textContent = job.emailSubject;
    modalEmailBody.textContent = job.emailBody;

    modalApplyLink.href = job.link;
    modalMailtoBtn.href = buildMailtoLink(job);

    updateModalMarkBtn(job);

    modalOverlay.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    modalOverlay.classList.add('hidden');
    document.body.style.overflow = '';
    openJobIndex = null;
}

function updateModalMarkBtn(job) {
    const already = isApplied(job);
    if (already) {
        modalMarkBtn.textContent = '↩ Unmark Applied';
        modalMarkBtn.classList.add('unmarked');
    } else {
        modalMarkBtn.textContent = '☑ Mark as Applied';
        modalMarkBtn.classList.remove('unmarked');
    }
}

// ─── EVENTS ───────────────────────────────────────────────────────
modalClose.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

modalMarkBtn.addEventListener('click', () => {
    if (openJobIndex === null) return;
    const job = displayedJobs[openJobIndex];
    const id = getJobId(job);

    if (applied.has(id)) {
        applied.delete(id);
    } else {
        applied.add(id);
    }

    saveApplied();
    updateStats();
    updateModalMarkBtn(job);

    // refresh card
    const card = grid.querySelector(`[data-index="${openJobIndex}"]`);
    if (card) {
        card.className = 'card' + (isApplied(job) ? ' applied' : '');
    }
});

modalCopyBtn.addEventListener('click', () => {
    if (openJobIndex === null) return;
    const job = displayedJobs[openJobIndex];
    const text = `Subject: ${job.emailSubject}\n\n${job.emailBody}`;
    navigator.clipboard.writeText(text).then(() => {
        modalCopyBtn.textContent = '✅ Copied!';
        setTimeout(() => { modalCopyBtn.textContent = '📋 Copy Email'; }, 2000);
    });
});

// Filter buttons
filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.tag;
        renderGrid();
    });
});

// Search
searchInput.addEventListener('input', () => {
    currentSearch = searchInput.value;
    renderGrid();
});

// Shuffle
document.getElementById('shuffle-btn').addEventListener('click', () => {
    for (let i = JOBS_DATA.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [JOBS_DATA[i], JOBS_DATA[j]] = [JOBS_DATA[j], JOBS_DATA[i]];
    }
    renderGrid();
});

// Reset applied
document.getElementById('reset-btn').addEventListener('click', () => {
    if (!confirm('Reset all applied markers? This cannot be undone.')) return;
    applied.clear();
    saveApplied();
    updateStats();
    renderGrid();
});

// ─── INIT ─────────────────────────────────────────────────────────
updateStats();
renderGrid();
