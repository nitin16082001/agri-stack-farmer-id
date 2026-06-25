// ============================================================
// AGRISTACK — Farmer ID Card Portal
// script.js  |  Supabase Backend
// ============================================================

// =========== SUPABASE CONFIG ===========
const SUPABASE_URL = 'https://pdujrycasxhtxwntgxlz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_cnRFGZVXXOw09H4Tv789WQ_DpEMoAPs';

async function sbFetch(path, options = {}) {
    const url = `${SUPABASE_URL}/rest/v1/${path}`;
    const headers = {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': options.prefer || 'return=representation',
        ...(options.headers || {})
    };
    const res = await fetch(url, { ...options, headers });
    if (!res.ok) {
        const err = await res.text();
        throw new Error('Supabase: ' + err);
    }
    const txt = await res.text();
    return txt ? JSON.parse(txt) : [];
}

// =========== DB HELPERS ===========
async function dbGetAll() {
    try { return await sbFetch('farmers?order=created_at.desc'); }
    catch(e) { console.error(e); return []; }
}
async function dbGetOne(id) {
    try {
        const rows = await sbFetch(`farmers?id=eq.${id}`);
        return rows[0] || null;
    } catch(e) { console.error(e); return null; }
}
async function dbInsert(payload) {
    try {
        const r = await sbFetch('farmers', { method:'POST', body: JSON.stringify(payload), prefer:'return=representation' });
        return r[0];
    } catch(e) { console.error(e); return null; }
}
async function dbUpdate(id, payload) {
    try { await sbFetch(`farmers?id=eq.${id}`, { method:'PATCH', body: JSON.stringify(payload), prefer:'return=minimal' }); }
    catch(e) { console.error(e); }
}
async function dbDelete(id) {
    try { await sbFetch(`farmers?id=eq.${id}`, { method:'DELETE', prefer:'return=minimal' }); }
    catch(e) { console.error(e); }
}

function rowToRecord(r) {
    return {
        id:             r.id,
        farmerID:       r.farmer_id,
        nameMarathi:    r.name_mr,
        nameEnglish:    r.name_en,
        dob:            r.dob,
        gender:         r.gender,
        mobile:         r.mobile,
        password:       r.password,
        aadhaar:        r.aadhaar,
        addressMarathi: r.address_mr,
        addressEnglish: r.address_en,
        photo:          r.photo,
        signature:      r.signature,
        generatedDate:  r.created_at,
        downloadCount:  r.download_count || 0
    };
}

// =========== SESSION ===========
function requireLogin() {
    if (sessionStorage.getItem('farmerLoggedIn') !== 'true') {
        window.location.href = 'index.html';
    }
}

// =========== TOAST ===========
function showToast(msg, type = 'success') {
    let container = document.getElementById('toastContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toastContainer';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.innerHTML = `<span class="toast-icon">${type==='success'?'✅':type==='error'?'❌':'⚠️'}</span><div class="toast-text">${msg}</div>`;
    container.appendChild(t);
    setTimeout(() => { t.classList.add('fade-out'); setTimeout(() => t.remove(), 350); }, 3000);
}

// =========== SIDEBAR / HAMBURGER ===========
function initSidebar() {
    const hamburger = document.getElementById('hamburger');
    const sidebar   = document.querySelector('.sidebar');
    const overlay   = document.querySelector('.sidebar-overlay');
    if (hamburger && sidebar) {
        hamburger.addEventListener('click', () => {
            sidebar.classList.toggle('open');
            if (overlay) overlay.classList.toggle('show');
        });
    }
    if (overlay) {
        overlay.addEventListener('click', () => {
            if (sidebar) sidebar.classList.remove('open');
            overlay.classList.remove('show');
        });
    }
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            sessionStorage.removeItem('farmerLoggedIn');
            window.location.href = 'index.html';
        });
    }
}

// ============================================================
// PAGE: index.html  (Login)
// ============================================================
function initLoginPage() {
    // Restore remember me
    const rm = localStorage.getItem('farmerRememberMe');
    if (rm) {
        try {
            const d = JSON.parse(rm);
            const u = document.getElementById('username');
            const p = document.getElementById('password');
            const c = document.getElementById('rememberMe');
            if (u) u.value = d.username || '';
            if (p) p.value = d.password || '';
            if (c) c.checked = true;
        } catch(e) {}
    }

    // If already logged in go to dashboard
    if (sessionStorage.getItem('farmerLoggedIn') === 'true') {
        window.location.href = 'dashboard.html';
        return;
    }

    // Toggle password show/hide
    const toggleBtn = document.getElementById('togglePass');
    const passInput = document.getElementById('password');
    if (toggleBtn && passInput) {
        toggleBtn.addEventListener('click', () => {
            if (passInput.type === 'password') {
                passInput.type = 'text';
                toggleBtn.textContent = 'Hide';
            } else {
                passInput.type = 'password';
                toggleBtn.textContent = 'Show';
            }
        });
    }

    // Login form submit
    const form = document.getElementById('loginForm');
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const user = (document.getElementById('username').value || '').trim();
            const pass = document.getElementById('password').value || '';
            const remember = document.getElementById('rememberMe')?.checked;

            if (user === 'admin' && pass === 'Pass@1234') {
                sessionStorage.setItem('farmerLoggedIn', 'true');
                if (remember) {
                    localStorage.setItem('farmerRememberMe', JSON.stringify({ username: user, password: pass }));
                } else {
                    localStorage.removeItem('farmerRememberMe');
                }
                window.location.href = 'dashboard.html';
            } else {
                // Shake animation
                form.classList.add('shake');
                setTimeout(() => form.classList.remove('shake'), 400);
                showToast('Invalid username or password!', 'error');
                if (passInput) passInput.value = '';
            }
        });
    }
}

// ============================================================
// PAGE: dashboard.html
// ============================================================
async function initDashboardPage() {
    requireLogin();
    initSidebar();

    const totalEl   = document.getElementById('statTotal');
    const todayEl   = document.getElementById('statToday');
    const dlEl      = document.getElementById('statDownloads');
    const histEl    = document.getElementById('statHistory');
    const recentBody= document.getElementById('recentBody');

    // Stats
    const rows  = await dbGetAll();
    const today = new Date().toLocaleDateString('en-IN');
    const todayCount = rows.filter(r => r.created_at && new Date(r.created_at).toLocaleDateString('en-IN') === today).length;
    const stats = JSON.parse(localStorage.getItem('farmerStats') || '{"downloaded":0}');

    if (totalEl)  totalEl.textContent  = rows.length;
    if (todayEl)  todayEl.textContent  = todayCount;
    if (dlEl)     dlEl.textContent     = stats.downloaded || 0;
    if (histEl)   histEl.textContent   = rows.length;

    // Recent table
    if (recentBody) {
        if (rows.length === 0) {
            recentBody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:30px;color:#888;">No records yet.</td></tr>';
        } else {
            recentBody.innerHTML = rows.slice(0, 8).map(r => `
                <tr>
                    <td><img src="${r.photo}" style="width:38px;height:42px;object-fit:cover;border-radius:5px;border:1px solid #cfe3d6;" onerror="this.style.display='none'"></td>
                    <td><span class="badge">${r.farmer_id}</span></td>
                    <td><strong>${r.name_en}</strong><br><small style="color:#666;">${r.name_mr}</small></td>
                    <td>${r.mobile}</td>
                    <td>
                        <a href="view-card.html?id=${r.id}" class="btn btn-primary btn-sm">👁 View</a>
                    </td>
                </tr>
            `).join('');
        }
    }
}

// ============================================================
// PAGE: new-farmer.html
// ============================================================
function initNewFarmerPage() {
    requireLogin();
    initSidebar();

    // Photo preview
    const photoInput = document.getElementById('photoInput');
    const photoPreview = document.getElementById('photoPreview');
    if (photoInput) {
        photoInput.addEventListener('change', () => {
            const file = photoInput.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = e => {
                photoPreview.innerHTML = `<img src="${e.target.result}" style="width:100%;height:100%;object-fit:cover;border-radius:8px;">`;
            };
            reader.readAsDataURL(file);
        });
    }

    // Signature preview
    const signInput = document.getElementById('signInput');
    const signPreview = document.getElementById('signPreview');
    if (signInput) {
        signInput.addEventListener('change', () => {
            const file = signInput.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = e => {
                signPreview.innerHTML = `<img src="${e.target.result}" style="width:100%;height:100%;object-fit:contain;border-radius:8px;">`;
            };
            reader.readAsDataURL(file);
        });
    }

    const passwordInput = document.getElementById("password");
    const toggleBtn = document.getElementById("togglePassword");

    toggleBtn.addEventListener("click", () => {
        if (passwordInput.type === "password") {
            passwordInput.type = "text";
            toggleBtn.textContent = "🙈";
        } else {
            passwordInput.type = "password";
            toggleBtn.textContent = "👁️";
        }
    });

    // Form submit (Generate ID Card -> goes to View Card page)
    const form = document.getElementById('farmerForm');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await submitNewFarmer('view');
        });
    }

    // Print Preview (No Save) button (Prints directly from current page)
    const printPreviewBtn = document.getElementById('printPreviewBtn');
    if (printPreviewBtn) {
        printPreviewBtn.addEventListener('click', () => {
            const nameMr    = (document.getElementById('nameMr')?.value || '').trim();
            const nameEn    = (document.getElementById('nameEn')?.value || '').trim();
            const dob       = (document.getElementById('dob')?.value || '').trim();
            const gender    = (document.getElementById('gender')?.value || '').trim();
            const mobile    = (document.getElementById('mobile')?.value || '').trim();
            const aadhaarRaw= (document.getElementById('aadhaar')?.value || '').trim();
            const farmerId  = (document.getElementById('farmerId')?.value || '').trim();
            const addressMr = (document.getElementById('addressMr')?.value || '').trim();
            const addressEn = (document.getElementById('addressEn')?.value || '').trim();

            const photoImg = document.getElementById('photoPreview')?.querySelector('img');
            const signImg  = document.getElementById('signPreview')?.querySelector('img');

            if (!photoImg) { showToast('Please upload farmer photo first.', 'error'); return; }
            if (!signImg) { showToast('Please upload signature first.', 'error'); return; }
            if (!/^\d{10}$/.test(mobile)) { showToast('Mobile must be 10 digits.', 'error'); return; }
            if (!/^\d{12}$/.test(aadhaarRaw)) { showToast('Aadhaar must be 12 digits.', 'error'); return; }

            const aadhaar = aadhaarRaw.replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3');

            // 1. Create a hidden print sheet container on the current page
            let printSheet = document.getElementById('tempPrintSheet');
            if (printSheet) printSheet.remove(); // Clean up if it already exists from a previous click

            printSheet = document.createElement('div');
            printSheet.id = 'tempPrintSheet';
            printSheet.className = 'print-sheet';
            
            // Inject HTML and inline CSS to hide it on screen but show it when printing
            printSheet.innerHTML = `
            <style>
                @media screen { #tempPrintSheet { display: none !important; } }
                @media print { #tempPrintSheet { display: flex !important; z-index: 9999; } }
            </style>
            <div class="card-stage" id="cardStage">
                <div class="print-scale-wrap">
                    <div class="id-card" id="frontCard">
                        <div class="id-card-head">
                            <img src="images/agristack.jpeg" class="id-card-logo">
                            <div class="id-card-title"><h3>शेतकरी ओळख पत्र</h3><p>Farmer Identity Card</p></div>
                            <div class="head-spacer"></div>
                        </div>
                        <div class="id-card-divider"></div>
                        <div class="id-card-body">
                            <div class="id-photo-col">
                                <div class="id-photo-box"><img src="${photoImg.src}"></div>
                                <div class="id-sign-box"><img src="${signImg.src}"></div>
                            </div>
                            <div class="id-info-col">
                                <div class="id-info-row"><span class="lbl">नाव / Name</span><span class="val">${nameMr} / ${nameEn}</span></div>
                                <div class="id-info-row"><span class="lbl">जन्म दिनांक</span><span class="val">${dob}</span></div>
                                <div class="id-info-row"><span class="lbl">लिंग / Gender</span><span class="val">${gender}</span></div>
                                <div class="id-info-row"><span class="lbl">मोबाईल</span><span class="val">${mobile}</span></div>
                                <div class="id-info-row"><span class="lbl">आधार</span><span class="val">${aadhaar}</span></div>
                            </div>
                            <div class="id-illus-col"><img src="images/farmer.jpeg"></div>
                        </div>
                        <div class="id-card-divider2"></div>
                        <div class="id-card-banner">Farmer ID: ${farmerId}</div>
                    </div>
                </div>
                <div class="print-scale-wrap">
                    <div class="id-card id-card-back" id="backCard">
                        <div class="id-card-head">
                            <img src="images/agristack.jpeg" class="id-card-logo">
                            <div class="id-card-title"><h3>पत्ता / Address</h3><p>Farmer Address Details</p></div>
                            <div class="head-spacer"></div>
                        </div>
                        <div class="id-card-divider"></div>
                        <div class="id-card-body">
                            <div class="id-back-addr">
                                <div class="addr-block"><div class="lbl">पत्ता (मराठी):</div><div class="val">${addressMr}</div></div>
                                <div class="addr-block"><div class="lbl">Address (English):</div><div class="val">${addressEn}</div></div>
                            </div>
                            <div class="id-qr-col">
                                <div class="id-qr-box" id="tempQrBox"></div>
                                <div class="id-qr-caption">Scan for Details</div>
                            </div>
                        </div>
                        <div class="id-card-footnote-line"></div>
                        <div class="id-card-footnote">हे ओळखपत्र शेतकऱ्याच्या माहितीसाठी आहे.</div>
                    </div>
                </div>
            </div>`;

            document.body.appendChild(printSheet);

            // 2. Generate QR Code inside the hidden container
            const qrBox = printSheet.querySelector('#tempQrBox');
            if (qrBox && typeof QRCode !== 'undefined') {
                new QRCode(qrBox, {
                    text: `Name: ${nameEn}\nFarmer ID: ${farmerId}\nMobile: ${mobile}`,
                    width: 120, height: 120,
                    colorDark: '#0f5132', colorLight: '#ffffff'
                });
            }

            // 3. Trigger Print, then clean up the DOM
            // A 300ms delay ensures the QR code finishes rendering before the print spooler grabs the page
            setTimeout(() => {
                window.print();
                setTimeout(() => printSheet.remove(), 1000); 
            }, 300); 
        });
    }
}

async function submitNewFarmer(mode = 'view') {
    // Collect values
    const nameMr    = (document.getElementById('nameMr')?.value || '').trim();
    const nameEn    = (document.getElementById('nameEn')?.value || '').trim();
    const dob       = (document.getElementById('dob')?.value || '').trim();
    const gender    = (document.getElementById('gender')?.value || '').trim();
    const mobile    = (document.getElementById('mobile')?.value || '').trim();
    const password  = (document.getElementById('password')?.value || '').trim();
    const aadhaarRaw= (document.getElementById('aadhaar')?.value || '').trim();
    const farmerId  = (document.getElementById('farmerId')?.value || '').trim();
    const addressMr = (document.getElementById('addressMr')?.value || '').trim();
    const addressEn = (document.getElementById('addressEn')?.value || '').trim();

    const photoImg  = document.getElementById('photoPreview')?.querySelector('img');
    const signImg   = document.getElementById('signPreview')?.querySelector('img');

    // Validation
    const errors = [];
    if (!photoImg) errors.push('Please upload farmer photo.');
    if (!signImg)  errors.push('Please upload signature.');
    if (!nameMr)   errors.push('Name in Marathi is required.');
    if (!nameEn)   errors.push('Name in English is required.');
    if (!dob)      errors.push('Date of Birth is required.');
    if (!gender)   errors.push('Gender is required.');
    if (!/^\d{10}$/.test(mobile)) errors.push('Mobile must be 10 digits.');
    if (!password) errors.push('Password is required.');
    if (!/^\d{12}$/.test(aadhaarRaw)) errors.push('Aadhaar must be 12 digits.');
    if (!farmerId) errors.push('Farmer ID is required.');
    if (!addressMr)errors.push('Address in Marathi is required.');
    if (!addressEn)errors.push('Address in English is required.');

    if (errors.length > 0) {
        showToast(errors[0], 'error');
        return;
    }

    const aadhaar = aadhaarRaw.replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3');

    showToast('Saving to database...', 'warning');

    const payload = {
        farmer_id:      farmerId,
        name_mr:        nameMr,
        name_en:        nameEn,
        dob:            dob,
        gender:         gender,
        mobile:         mobile,
        password:       password,
        aadhaar:        aadhaar,
        address_mr:     addressMr,
        address_en:     addressEn,
        photo:          photoImg ? photoImg.src : '',
        signature:      signImg  ? signImg.src  : '',
        download_count: 0
    };

    const saved = await dbInsert(payload);
    if (saved) {
        showToast('Farmer ID Card saved successfully! ✅', 'success');
        setTimeout(() => {
            if (mode === 'print') {
                // Open the print page in A4-centered, auto-print mode.
                window.location.href = `print-card.html?id=${saved.id}&size=a4&auto=1`;
            } else {
                window.location.href = `view-card.html?id=${saved.id}`;
            }
        }, 800);
    } else {
        showToast('Error saving record. Try again.', 'error');
    }
}

// ============================================================
// PAGE: history.html
// ============================================================
let _allRecords = [];

async function initHistoryPage() {
    requireLogin();
    initSidebar();

    await loadHistoryTable();

    // Search
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', () => {
            filterHistoryTable(searchInput.value);
        });
    }

    // Delete modal buttons
    const cancelBtn  = document.getElementById('cancelDelete');
    const confirmBtn = document.getElementById('confirmDelete');
    if (cancelBtn)  cancelBtn.addEventListener('click',  closeDeleteModal);
    if (confirmBtn) confirmBtn.addEventListener('click', doDeleteRecord);
}

async function loadHistoryTable() {
    const tbody = document.getElementById('historyBody');
    if (tbody) tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:30px;">Loading...</td></tr>';

    const rows = await dbGetAll();
    _allRecords = rows;
    renderHistoryRows(rows);
}

function renderHistoryRows(rows) {
    const tbody = document.getElementById('historyBody');
    if (!tbody) return;

    if (rows.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:40px;color:#888;"><div style="font-size:32px;margin-bottom:8px;">📭</div>No records found.</td></tr>';
        return;
    }

    tbody.innerHTML = rows.map(r => {
        const dateStr = r.created_at ? new Date(r.created_at).toLocaleString('en-IN', { dateStyle:'medium', timeStyle:'short' }) : '-';
        return `
        <tr>
            <td><img src="${r.photo}" style="width:38px;height:44px;object-fit:cover;border-radius:6px;border:1px solid #cfe3d6;" onerror="this.style.display='none'"></td>
            <td><span class="badge">${r.farmer_id}</span></td>
            <td><strong>${r.name_en}</strong><br><small style="color:#666;">${r.name_mr}</small></td>
            <td>${r.mobile}</td>
            <td style="font-size:12px;">${dateStr}</td>
            <td>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <a href="view-card.html?id=${r.id}" class="btn btn-primary btn-sm">👁 View</a>
                    <a href="edit-card.html?id=${r.id}" class="btn btn-outline btn-sm">✏️ Edit</a>
                    <button class="btn btn-danger btn-sm" onclick="openDeleteModal('${r.id}')">🗑 Delete</button>
                </div>
            </td>
        </tr>`;
    }).join('');
}

function filterHistoryTable(q) {
    if (!q.trim()) { renderHistoryRows(_allRecords); return; }
    const lower = q.toLowerCase();
    const filtered = _allRecords.filter(r =>
        (r.name_en || '').toLowerCase().includes(lower) ||
        (r.name_mr || '').includes(q) ||
        (r.farmer_id || '').toLowerCase().includes(lower)
    );
    renderHistoryRows(filtered);
}

let _deleteTargetId = null;
function openDeleteModal(id) {
    _deleteTargetId = id;
    const modal = document.getElementById('deleteModal');
    if (modal) modal.classList.remove('hidden');
}
function closeDeleteModal() {
    _deleteTargetId = null;
    const modal = document.getElementById('deleteModal');
    if (modal) modal.classList.add('hidden');
}
async function doDeleteRecord() {
    if (!_deleteTargetId) return;
    await dbDelete(_deleteTargetId);
    closeDeleteModal();
    showToast('Record deleted.', 'success');
    await loadHistoryTable();
}

// ============================================================
// PAGE: view-card.html
// ============================================================
async function initViewCardPage() {
    requireLogin();
    initSidebar();

    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    if (!id) { window.location.href = 'history.html'; return; }

    const row = await dbGetOne(id);
    if (!row) { showToast('Record not found!', 'error'); return; }

    const r = rowToRecord(row);
    renderCard(r);

    // Edit button
    const editBtn = document.getElementById('editBtn');
    if (editBtn) editBtn.href = `edit-card.html?id=${id}`;

    // Print button
    const printBtn = document.getElementById('printBtnLink');
    if (printBtn) printBtn.href = `print-card.html?id=${id}`;

    // Download PDF
    const dlBtn = document.getElementById('downloadPdfBtn');
    if (dlBtn) {
        dlBtn.addEventListener('click', async () => {
            await downloadCardPDF(r);
        });
    }
}

function renderCard(r) {
    const stage = document.getElementById('cardStage');
    if (!stage) return;

    stage.innerHTML = `
    <!-- FRONT CARD -->
    <div style="margin-bottom:20px;">
        <div style="text-align:center;font-weight:700;color:#157347;margin-bottom:8px;font-size:13px;">▸ Front Side</div>
        <div class="id-card" id="frontCard">
            <div class="id-card-head">
                <img src="images/agristack.jpeg" class="id-card-logo" alt="Logo">
                <div class="id-card-title">
                    <h3>शेतकरी ओळख पत्र</h3>
                    <p>Farmer Identity Card</p>
                </div>
                <div class="head-spacer"></div>
            </div>
            <div class="id-card-divider"></div>
            <div class="id-card-body">
                <div class="id-photo-col">
                    <div class="id-photo-box"><img src="${r.photo}" alt="Photo"></div>
                    <div class="id-sign-box"><img src="${r.signature}" alt="Signature"></div>
                </div>
                <div class="id-info-col">
                    <div class="id-info-row"><span class="lbl">नाव / Name<small>मराठी / English</small></span><span class="val">${r.nameMarathi}<br>${r.nameEnglish}</span></div>
                    <div class="id-info-row"><span class="lbl">जन्म दिनांक<small>Date of Birth</small></span><span class="val">${r.dob}</span></div>
                    <div class="id-info-row"><span class="lbl">लिंग / Gender</span><span class="val">${r.gender}</span></div>
                    <div class="id-info-row"><span class="lbl">मोबाईल / Mobile</span><span class="val">${r.mobile}</span></div>
                    <div class="id-info-row"><span class="lbl">आधार / Aadhaar</span><span class="val">${r.aadhaar}</span></div>
                </div>
                <div class="id-illus-col">
                    <img src="images/farmer.jpeg" alt="Farmer Illustration">
                </div>
            </div>
            <div class="id-card-divider2"></div>
            <div class="id-card-banner">Farmer ID: ${r.farmerID}</div>
        </div>
    </div>

    <!-- BACK CARD -->
    <div>
        <div style="text-align:center;font-weight:700;color:#157347;margin-bottom:8px;font-size:13px;">▸ Back Side</div>
        <div class="id-card id-card-back" id="backCard">
            <div class="id-card-head">
                <img src="images/agristack.jpeg" class="id-card-logo" alt="Logo">
                <div class="id-card-title">
                    <h3>पत्ता / Address</h3>
                    <p>Farmer Address Details</p>
                </div>
                <div class="head-spacer"></div>
            </div>
            <div class="id-card-divider"></div>
            <div class="id-card-body">
                <div class="id-back-addr">
                    <div class="addr-block">
                        <div class="lbl">पत्ता (मराठी):</div>
                        <div class="val">${r.addressMarathi}</div>
                    </div>
                    <div class="addr-block">
                        <div class="lbl">Address (English):</div>
                        <div class="val">${r.addressEnglish}</div>
                    </div>
                </div>
                <div class="id-qr-col">
                    <div class="id-qr-box" id="qrBox"></div>
                    <div class="id-qr-caption">Scan for Details</div>
                </div>
            </div>
            <div class="id-card-footnote-line"></div>
            <div class="id-card-footnote">
                हे ओळखपत्र शेतकऱ्याच्या माहितीसाठी आहे. | This ID is for farmer identification.
            </div>
        </div>
    </div>`;

    // Generate QR
    const qrBox = document.getElementById('qrBox');
    if (qrBox && typeof QRCode !== 'undefined') {
        new QRCode(qrBox, {
            text: `Name: ${r.nameEnglish}\nFarmer ID: ${r.farmerID}\nMobile: ${r.mobile}\nAadhaar: ${r.aadhaar}`,
            width: 120, height: 120,
            colorDark: '#0f5132', colorLight: '#ffffff',
            correctLevel: QRCode.CorrectLevel.M
        });
    }
}

async function downloadCardPDF(r) {
    if (typeof html2canvas === 'undefined' || typeof window.jspdf === 'undefined') {
        showToast('PDF libraries loading, try again in a second.', 'error');
        return;
    }
    showToast('Generating PDF...', 'warning');
    try {
        const { jsPDF } = window.jspdf;

        // ── Capture front & back cards ──────────────────────────
        const front = document.getElementById('frontCard');
        const back  = document.getElementById('backCard');
        const fc = await html2canvas(front, { scale:3, useCORS:true, backgroundColor:'#fff' });
        const bc = await html2canvas(back,  { scale:3, useCORS:true, backgroundColor:'#fff' });

        // ── Single 4in × 6in portrait page ──────────────────────
        // Page: width=4in, height=6in  (portrait)
        // Each card box: 3.6in wide × 2.5in tall
        // Box X margin: (4 - 3.6) / 2 = 0.2in
        // Box 1 Y: 0.2in   Box 2 Y: 0.2 + 2.5 + 0.35 (gap) = 3.05in
        const pdf = new jsPDF({ orientation:'portrait', unit:'in', format:[4, 6] });

        const pageW   = 4;
        const boxW    = 3.6;   // cutting box width
        const boxH    = 2.5;   // cutting box height
        const xMargin = (pageW - boxW) / 2;  // 0.2in left & right
        const gap     = 0.35;  // gap between two boxes
        const y1      = 0.2;
        const y2      = y1 + boxH + gap;

        // Card image inside box: leave 0.08in padding inside dotted border
        const imgPad  = 0.08;
        const imgX    = xMargin + imgPad;
        const imgW    = boxW - imgPad * 2;
        const imgH    = boxH - imgPad * 2;

        // Draw dotted cutting-guide boxes
        pdf.setDrawColor(0, 0, 0);
        pdf.setLineWidth(0.01);
        pdf.setLineDashPattern([0.06, 0.06], 0);

        pdf.rect(xMargin, y1, boxW, boxH);  // front box
        pdf.rect(xMargin, y2, boxW, boxH);  // back box

        // Labels outside boxes (tiny)
        pdf.setLineDashPattern([], 0);
        pdf.setFontSize(6);
        pdf.setTextColor(100, 100, 100);
        pdf.text('FRONT', xMargin, y1 - 0.05);
        pdf.text('BACK',  xMargin, y2 - 0.05);

        // Insert card images inside boxes
        pdf.addImage(fc.toDataURL('image/png'), 'PNG', imgX, y1 + imgPad, imgW, imgH);
        pdf.addImage(bc.toDataURL('image/png'), 'PNG', imgX, y2 + imgPad, imgW, imgH);

        pdf.save(`farmer-id-${r.nameEnglish.replace(/\s/g,'-')}.pdf`);

        // Increment download count
        const stats = JSON.parse(localStorage.getItem('farmerStats') || '{"downloaded":0}');
        stats.downloaded = (stats.downloaded || 0) + 1;
        localStorage.setItem('farmerStats', JSON.stringify(stats));

        showToast('PDF downloaded! ✅', 'success');
    } catch(err) {
        console.error(err);
        showToast('PDF failed. Try again.', 'error');
    }
}

// ============================================================
// PAGE: edit-card.html
// ============================================================
async function initEditCardPage() {
    requireLogin();
    initSidebar();

    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    if (!id) { window.location.href = 'history.html'; return; }

    const row = await dbGetOne(id);
    if (!row) { showToast('Record not found!', 'error'); return; }

    const r = rowToRecord(row);

    // Fill form
    const set = (elId, val) => { const el = document.getElementById(elId); if (el) el.value = val || ''; };
    set('nameMr',    r.nameMarathi);
    set('nameEn',    r.nameEnglish);
    set('dob',       r.dob);
    set('gender',    r.gender);
    set('mobile',    r.mobile);
    set('password',  r.password);
    set('aadhaar',   r.aadhaar.replace(/\s/g,''));
    set('farmerId',  r.farmerID);
    set('addressMr', r.addressMarathi);
    set('addressEn', r.addressEnglish);

    // Show existing photo & signature
    const photoPreview = document.getElementById('photoPreview');
    const signPreview  = document.getElementById('signPreview');
    if (photoPreview && r.photo) photoPreview.innerHTML = `<img src="${r.photo}" style="width:100%;height:100%;object-fit:cover;border-radius:8px;">`;
    if (signPreview  && r.signature) signPreview.innerHTML = `<img src="${r.signature}" style="width:100%;height:100%;object-fit:contain;border-radius:8px;">`;

    // Photo change preview
    const photoInput = document.getElementById('photoInput');
    if (photoInput) {
        photoInput.addEventListener('change', () => {
            const file = photoInput.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = e => { if (photoPreview) photoPreview.innerHTML = `<img src="${e.target.result}" style="width:100%;height:100%;object-fit:cover;border-radius:8px;">`; };
            reader.readAsDataURL(file);
        });
    }

    // Signature change preview
    const signInput = document.getElementById('signInput');
    if (signInput) {
        signInput.addEventListener('change', () => {
            const file = signInput.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = e => { if (signPreview) signPreview.innerHTML = `<img src="${e.target.result}" style="width:100%;height:100%;object-fit:contain;border-radius:8px;">`; };
            reader.readAsDataURL(file);
        });
    }

    // Form submit
    const form = document.getElementById('farmerForm');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await submitEditFarmer(id, r);
        });
    }
}

async function submitEditFarmer(id, existing) {
    const nameMr    = (document.getElementById('nameMr')?.value || '').trim();
    const nameEn    = (document.getElementById('nameEn')?.value || '').trim();
    const dob       = (document.getElementById('dob')?.value || '').trim();
    const gender    = (document.getElementById('gender')?.value || '').trim();
    const mobile    = (document.getElementById('mobile')?.value || '').trim();
    const password  = (document.getElementById('password')?.value || '').trim();
    const aadhaarRaw= (document.getElementById('aadhaar')?.value || '').trim();
    const farmerId  = (document.getElementById('farmerId')?.value || '').trim();
    const addressMr = (document.getElementById('addressMr')?.value || '').trim();
    const addressEn = (document.getElementById('addressEn')?.value || '').trim();

    // Photo / Signature — keep existing if not changed
    const photoPreview = document.getElementById('photoPreview');
    const signPreview  = document.getElementById('signPreview');
    const photoSrc = photoPreview?.querySelector('img')?.src || existing.photo;
    const signSrc  = signPreview?.querySelector('img')?.src  || existing.signature;

    if (!/^\d{10}$/.test(mobile)) { showToast('Mobile must be 10 digits.', 'error'); return; }
    if (!/^\d{12}$/.test(aadhaarRaw)) { showToast('Aadhaar must be 12 digits.', 'error'); return; }

    const aadhaar = aadhaarRaw.replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3');

    showToast('Saving changes...', 'warning');

    await dbUpdate(id, {
        farmer_id:  farmerId,
        name_mr:    nameMr,
        name_en:    nameEn,
        dob:        dob,
        gender:     gender,
        mobile:     mobile,
        password:   password,
        aadhaar:    aadhaar,
        address_mr: addressMr,
        address_en: addressEn,
        photo:      photoSrc,
        signature:  signSrc
    });

    showToast('Record updated successfully! ✅', 'success');
    setTimeout(() => { window.location.href = `view-card.html?id=${id}`; }, 800);
}

// ============================================================
// PAGE: print-card.html
// ============================================================
async function initPrintCardPage() {
    requireLogin();
    initSidebar();

    const params = new URLSearchParams(window.location.search);
    const id   = params.get('id');
    const size = (params.get('size') || '4x6').toLowerCase(); // '4x6' (default, unchanged) or 'a4'
    const auto = params.get('auto') === '1';
    if (!id) { window.location.href = 'history.html'; return; }

    const row = await dbGetOne(id);
    if (!row) { showToast('Record not found!', 'error'); return; }

    const r = rowToRecord(row);

    // Render card in print sheet
    const printSheet = document.querySelector('.print-sheet');
    const stage = document.getElementById('cardStage');

    // A4 mode: center the card(s) on a full A4 page instead of the
    // default 4x6 photo-paper layout, without touching the default styles.
    if (size === 'a4') {
        if (printSheet) printSheet.classList.add('a4-mode');
        injectA4PrintStyle();
    }

    if (stage) {
        stage.innerHTML = `
        <div class="print-scale-wrap">
            <div class="id-card" id="frontCard">
                <div class="id-card-head">
                    <img src="images/agristack.jpeg" class="id-card-logo">
                    <div class="id-card-title"><h3>शेतकरी ओळख पत्र</h3><p>Farmer Identity Card</p></div>
                    <div class="head-spacer"></div>
                </div>
                <div class="id-card-divider"></div>
                <div class="id-card-body">
                    <div class="id-photo-col">
                        <div class="id-photo-box"><img src="${r.photo}"></div>
                        <div class="id-sign-box"><img src="${r.signature}"></div>
                    </div>
                    <div class="id-info-col">
                        <div class="id-info-row"><span class="lbl">नाव / Name</span><span class="val">${r.nameMarathi} / ${r.nameEnglish}</span></div>
                        <div class="id-info-row"><span class="lbl">जन्म दिनांक</span><span class="val">${r.dob}</span></div>
                        <div class="id-info-row"><span class="lbl">लिंग / Gender</span><span class="val">${r.gender}</span></div>
                        <div class="id-info-row"><span class="lbl">मोबाईल</span><span class="val">${r.mobile}</span></div>
                        <div class="id-info-row"><span class="lbl">आधार</span><span class="val">${r.aadhaar}</span></div>
                    </div>
                    <div class="id-illus-col"><img src="images/farmer.jpeg"></div>
                </div>
                <div class="id-card-divider2"></div>
                <div class="id-card-banner">Farmer ID: ${r.farmerID}</div>
            </div>
        </div>
        <div class="print-scale-wrap">
            <div class="id-card id-card-back" id="backCard">
                <div class="id-card-head">
                    <img src="images/agristack.jpeg" class="id-card-logo">
                    <div class="id-card-title"><h3>पत्ता / Address</h3><p>Farmer Address Details</p></div>
                    <div class="head-spacer"></div>
                </div>
                <div class="id-card-divider"></div>
                <div class="id-card-body">
                    <div class="id-back-addr">
                        <div class="addr-block"><div class="lbl">पत्ता (मराठी):</div><div class="val">${r.addressMarathi}</div></div>
                        <div class="addr-block"><div class="lbl">Address (English):</div><div class="val">${r.addressEnglish}</div></div>
                    </div>
                    <div class="id-qr-col">
                        <div class="id-qr-box" id="qrBox"></div>
                        <div class="id-qr-caption">Scan for Details</div>
                    </div>
                </div>
                <div class="id-card-footnote-line"></div>
                <div class="id-card-footnote">हे ओळखपत्र शेतकऱ्याच्या माहितीसाठी आहे.</div>
            </div>
        </div>`;

        if (typeof QRCode !== 'undefined') {
            new QRCode(document.getElementById('qrBox'), {
                text: `Name: ${r.nameEnglish}\nFarmer ID: ${r.farmerID}\nMobile: ${r.mobile}`,
                width: 120, height: 120,
                colorDark: '#0f5132', colorLight: '#ffffff'
            });
        }
    }

    const printBtn = document.getElementById('triggerPrint');
    if (printBtn) printBtn.addEventListener('click', () => window.print());

    // Auto-trigger the browser's print dialog directly (used by the
    // "Generate & Print" flow from new-farmer.html). A short delay lets
    // the photo/signature/QR images finish rendering before printing.
    if (auto) {
        setTimeout(() => window.print(), 600);
    }
}

// Injects a print-only stylesheet that overrides the page size to A4
// and centers the card(s) on it. This is added dynamically (and only
// when size=a4 is requested) so the default 4in x 6in print flow used
// elsewhere (history/view card "Print Card" links) is left untouched.
function injectA4PrintStyle() {
    if (document.getElementById('a4PrintStyle')) return; // avoid duplicates
    const style = document.createElement('style');
    style.id = 'a4PrintStyle';
    style.textContent = `
        @media print {
            .print-sheet.a4-mode { page: a4page; }
        }
        @page a4page {
            size: A4;
            margin: 0;
        }
        @media print {
            .print-sheet.a4-mode .card-stage{
                display:flex !important;
                flex-direction:column;
                align-items:center;
                justify-content:center;
                gap:0.4in;
                width:8.27in;
                height:11.69in;
                position:absolute;
                top:0;left:0;
            }
            .print-sheet.a4-mode .print-scale-wrap{
                width:6.2in;
                height:4.4in;
                box-sizing:border-box;
                background:#fff;
                border:none;
                overflow:visible;
                display:flex;
                align-items:center;
                justify-content:center;
            }
            .print-sheet.a4-mode .id-card{
                width:6in;height:4in;
                margin:0 auto;
                box-shadow:none;
                transform:none;
            }
        }
    `;
    document.head.appendChild(style);
}

// ============================================================
// AUTO-INIT based on current page
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
    const page = window.location.pathname.split('/').pop() || 'index.html';

    if (page === 'index.html' || page === '')       initLoginPage();
    else if (page === 'dashboard.html')             initDashboardPage();
    else if (page === 'new-farmer.html')            initNewFarmerPage();
    else if (page === 'history.html')               initHistoryPage();
    else if (page === 'view-card.html')             initViewCardPage();
    else if (page === 'edit-card.html')             initEditCardPage();
    else if (page === 'print-card.html')            initPrintCardPage();
});
