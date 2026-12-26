// Main RBPSSK Portal Backend API Base URL
const API_BASE = 'https://rbpssk.in';

const DICT = {
  mr: {
    name: 'नाव <span class="req">*</span>',
    namePh: 'आपले पूर्ण नाव टाका',
    phone: 'मोबाईल क्रमांक <span class="req">*</span>',
    phonePh: '१० अंकी मोबाईल क्रमांक',
    rating: 'आपल्या अनुभवाला १ ते ५ स्टार द्या <span class="req">*</span>',
    note: 'आपला अभिप्राय (ऐच्छिक)',
    notePh: 'आपला अनुभव किंवा सूचना येथे लिहा...',
    submit: 'अभिप्राय पाठवा',
    submitting: 'पाठवत आहे...',
    btn: 'मराठी | EN',
    errName: 'कृपया आपले नाव टाका (किमान २ अक्षरे).',
    errPhone: 'कृपया वैध १० अंकी भारतीय मोबाईल क्रमांक टाका.',
    errRating: 'कृपया १ ते ५ स्टार रेटिंग निवडा.',
    rTexts: { 1: 'खूप वाईट', 2: 'साधारण', 3: 'चांगले', 4: 'खूप चांगले', 5: 'उत्कृष्ट!' }
  },
  en: {
    name: 'Name <span class="req">*</span>',
    namePh: 'Enter your full name',
    phone: 'Mobile Number <span class="req">*</span>',
    phonePh: '10-digit mobile number',
    rating: 'Rate Your Experience (1 to 5 Stars) <span class="req">*</span>',
    note: 'Your Feedback (Optional)',
    notePh: 'Write your experience or suggestions here...',
    submit: 'Submit Feedback',
    submitting: 'Submitting...',
    btn: 'EN | मराठी',
    errName: 'Please enter your name (at least 2 characters).',
    errPhone: 'Please enter a valid 10-digit Indian mobile number.',
    errRating: 'Please select a star rating between 1 and 5.',
    rTexts: { 1: 'Poor', 2: 'Fair', 3: 'Good', 4: 'Very Good', 5: 'Excellent!' }
  }
};

let lang = 'mr';
let rating = 0;

const rawSearch = window.location.search.replace(/^\?/, '').trim();
const hexToken = rawSearch.includes('=')
  ? (new URLSearchParams(window.location.search).get('token') || rawSearch.split('=')[1])
  : rawSearch;

function applyLang() {
  const t = DICT[lang];
  document.getElementById('langBtn').textContent = t.btn;
  document.getElementById('lblName').innerHTML = t.name;
  document.getElementById('inpName').placeholder = t.namePh;
  document.getElementById('lblPhone').innerHTML = t.phone;
  document.getElementById('inpPhone').placeholder = t.phonePh;
  document.getElementById('lblRating').innerHTML = t.rating;
  document.getElementById('lblNote').textContent = t.note;
  document.getElementById('inpNote').placeholder = t.notePh;
  document.getElementById('submitBtn').textContent = t.submit;
  updateStars();
}

function updateStars() {
  document.querySelectorAll('.star-btn').forEach((btn) => {
    const val = Number(btn.getAttribute('data-star'));
    btn.classList.toggle('active', val <= rating);
  });
  const rLbl = document.getElementById('ratingText');
  rLbl.textContent = rating ? DICT[lang].rTexts[rating] : '';
  rLbl.style.color = rating >= 4 ? '#16a34a' : (rating <= 2 && rating > 0 ? '#e11d48' : '#d97706');
}

document.getElementById('langBtn').addEventListener('click', () => {
  lang = lang === 'mr' ? 'en' : 'mr';
  applyLang();
});

document.getElementById('inpPhone').addEventListener('input', (e) => {
  e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
});

document.querySelectorAll('.star-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    rating = Number(btn.getAttribute('data-star'));
    updateStars();
  });
});

async function init() {
  if (!hexToken || !/^[a-f0-9]{8,64}$/i.test(hexToken)) {
    document.getElementById('loadingView').classList.add('hidden');
    document.getElementById('invalidView').classList.remove('hidden');
    return;
  }
  try {
    const res = await fetch(`${API_BASE}/api/public/feedback/${encodeURIComponent(hexToken.toLowerCase())}`);
    if (!res.ok) throw new Error('Invalid');
    const data = await res.json();
    document.getElementById('formTitle').textContent = data.title || '';
    if (data.organizationName) document.getElementById('orgName').textContent = data.organizationName;
    if (data.logoUrl) {
      const img = document.getElementById('orgLogo');
      img.src = data.logoUrl.startsWith('http') ? data.logoUrl : `${API_BASE}${data.logoUrl}`;
      img.classList.remove('hidden');
    }
    if (data.defaultLanguage === 'en' || data.defaultLanguage === 'mr') lang = data.defaultLanguage;
    applyLang();
    document.getElementById('loadingView').classList.add('hidden');
    document.getElementById('feedbackForm').classList.remove('hidden');
  } catch {
    document.getElementById('loadingView').classList.add('hidden');
    document.getElementById('invalidView').classList.remove('hidden');
  }
}

document.getElementById('feedbackForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const errBox = document.getElementById('errBox');
  errBox.style.display = 'none';
  const t = DICT[lang];
  const name = document.getElementById('inpName').value.trim();
  const phone = document.getElementById('inpPhone').value.replace(/\D/g, '');
  const note = document.getElementById('inpNote').value.trim();

  if (name.length < 2) { errBox.textContent = t.errName; errBox.style.display = 'block'; return; }
  if (!/^[6-9]\d{9}$/.test(phone)) { errBox.textContent = t.errPhone; errBox.style.display = 'block'; return; }
  if (rating < 1 || rating > 5) { errBox.textContent = t.errRating; errBox.style.display = 'block'; return; }

  const btn = document.getElementById('submitBtn');
  btn.disabled = true;
  btn.textContent = t.submitting;

  try {
    const res = await fetch(`${API_BASE}/api/public/feedback/${encodeURIComponent(hexToken.toLowerCase())}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customerName: name, phoneNumber: phone, rating, note: note || null, language: lang })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Submission failed');
    document.getElementById('feedbackForm').classList.add('hidden');
    document.getElementById('successView').classList.remove('hidden');
  } catch (err) {
    errBox.textContent = err.message || 'Submission failed';
    errBox.style.display = 'block';
    btn.disabled = false;
    btn.textContent = t.submit;
  }
});

init();
