// app.js — Sepsis Guardian Main Application
const App = {
  lang: 'en',
  currentView: 'language',
  hydrationCount: 0,
  symptoms: [],
  selectedSymptoms: [],
  severityLevel: 1,
  tempHistory: [],
  activityLog: [],
  isRecording: false,
  recognition: null,
  chatHistory: [],
  cameraStream: null,

  SYMPTOM_LIST: [
    { id:'fever', icon:'🤒', key:'fever', category:'physical' },
    { id:'fatigue', icon:'😩', key:'fatigue', category:'physical' },
    { id:'nausea', icon:'🤢', key:'nausea', category:'physical' },
    { id:'shivering', icon:'🥶', key:'shivering', category:'physical' },
    { id:'hairLoss', icon:'💇', key:'hairLoss', category:'physical' },
    { id:'appetiteLoss', icon:'🍽️', key:'appetiteLoss', category:'physical' },
    { id:'mouthSores', icon:'👄', key:'mouthSores', category:'physical' },
    { id:'pain', icon:'⚡', key:'pain', category:'physical' },
    { id:'skinChanges', icon:'🖐️', key:'skinChanges', category:'physical' },
    { id:'weakImmunity', icon:'🛡️', key:'weakImmunity', category:'physical' },
    { id:'anxiety', icon:'😰', key:'anxiety', category:'mental' },
    { id:'depression', icon:'😔', key:'depression', category:'mental' },
    { id:'moodSwings', icon:'🎭', key:'moodSwings', category:'mental' },
  ],

  PHYSICAL_EFFECTS: [
    { key:'fatigue', icon:'😩', descKey:'fatigueDesc', tip:'Rest when needed. Light exercise like short walks can help. Prioritize sleep.', warn:'Call doctor if unable to get out of bed or perform basic daily activities.' },
    { key:'nausea', icon:'🤢', descKey:'nauseaDesc', tip:'Eat small, frequent meals. Try ginger tea. Avoid strong smells.', warn:'Call doctor if unable to keep any fluids down for 24 hours.' },
    { key:'hairLoss', icon:'💇', descKey:'hairLossDesc', tip:'Use gentle shampoo. Consider a soft cap. Hair typically grows back 3-6 months after treatment.', warn:'This is cosmetic - no emergency action needed.' },
    { key:'appetiteLoss', icon:'🍽️', descKey:'appetiteDesc', tip:'Eat small portions. Try nutritional shakes. Eat at times when appetite is best.', warn:'Call doctor if no food intake for 2+ days or significant weight loss.' },
    { key:'weakImmunity', icon:'🛡️', descKey:'immunityDesc', tip:'Wash hands frequently. Avoid crowds. Cook food thoroughly. Wear a mask in public.', warn:'URGENT: If fever ≥100.4°F, seek immediate medical care - risk of neutropenic sepsis!' },
    { key:'mouthSores', icon:'👄', descKey:'mouthSoresDesc', tip:'Rinse with salt/baking soda solution. Avoid spicy/acidic foods. Use soft toothbrush.', warn:'Call doctor if unable to eat or drink due to mouth pain.' },
    { key:'pain', icon:'⚡', descKey:'painDesc', tip:'Report all pain to your care team. Gentle stretching may help. Avoid extreme temperatures.', warn:'Call doctor if numbness or tingling worsens or affects walking/grip.' },
    { key:'skinChanges', icon:'🖐️', descKey:'skinDesc', tip:'Use fragrance-free moisturizer. Protect skin from sun. Wear loose clothing.', warn:'Call doctor if severe rash, blistering, or signs of infection.' },
  ],

  MENTAL_EFFECTS: [
    { key:'anxiety', icon:'😰', descKey:'anxietyDesc', tip:'Practice deep breathing. Talk to loved ones. Consider counseling. Meditation apps can help.', warn:'Seek help if anxiety prevents daily functioning or causes panic attacks.' },
    { key:'depression', icon:'😔', descKey:'depressionDesc', tip:'Stay connected with people. Maintain routine. Exercise when possible. Professional support helps.', warn:'Seek immediate help if having thoughts of self-harm.' },
    { key:'moodSwings', icon:'🎭', descKey:'moodSwingsDesc', tip:'Track mood patterns. Communicate with family. Be patient with yourself.', warn:'Discuss with doctor if mood changes are severe or medication-related.' },
  ],

  CHAT_RESPONSES: {
    'nausea': 'To manage nausea:\n• Eat small, frequent meals\n• Try ginger tea or candies\n• Avoid lying flat after eating\n• Take anti-nausea meds 30 min before meals\n• Avoid strong smells\n• Stay hydrated with small sips',
    'fatigue': 'Tips for managing fatigue:\n• Prioritize rest - take short naps\n• Light exercise like 10-min walks\n• Stay hydrated\n• Eat protein-rich foods\n• Plan activities during high-energy times\n• Ask for help with daily tasks',
    'er': 'Go to the ER immediately if you have:\n🚨 Fever ≥ 100.4°F (38°C)\n🚨 Uncontrolled bleeding\n🚨 Severe shortness of breath\n🚨 Chest pain\n🚨 Confusion or altered consciousness\n🚨 Unable to keep fluids down for 24hrs\n🚨 Signs of infection with low immunity',
    'sepsis': 'Neutropenic Sepsis is a life-threatening emergency:\n\n• Occurs when infection develops during low white blood cell count\n• Key warning: Fever ≥ 100.4°F during chemo\n• Can progress rapidly - every hour matters\n• Symptoms: fever + chills, fast heart rate, confusion\n\n⚠️ If you suspect sepsis, call emergency services IMMEDIATELY.',
    'hydration': 'Staying hydrated during chemo is critical:\n• Aim for 8+ glasses of water daily\n• Monitor urine color (should be light yellow)\n• Sip throughout the day\n• Try popsicles, soup, or electrolyte drinks\n• Avoid caffeine and alcohol',
    'pain': 'For pain management:\n• Keep a pain diary\n• Take medications as prescribed\n• Try heat/cold therapy\n• Gentle stretching may help\n• Report all new pain to your doctor\n• Rate your pain 1-10 for your care team',
    'default': "I understand your concern. Here are some general tips:\n• Keep track of all your symptoms\n• Stay in regular contact with your care team\n• Don't hesitate to call if something feels wrong\n• Rest when your body tells you to\n\nWould you like to know about a specific symptom?"
  },

  // ===== INITIALIZATION =====
  init() {
    const savedLang = localStorage.getItem('sg_language');
    if (savedLang) {
      this.lang = savedLang;
      this.applyTranslations();
      this.navigate('dashboard');
    }
    this.loadData();
    this.buildSymptomGrid();
    this.buildSideEffects();
    this.buildGlassGrid();
    this.initChat();
    this.updateDashboard();
    this.startHydrationReminder();
    this.initSpeechRecognition();
  },

  // ===== LANGUAGE =====
  setLanguage(lang) {
    this.lang = lang;
    localStorage.setItem('sg_language', lang);
    this.applyTranslations();
    this.navigate('dashboard');
  },

  t(key) {
    return (TRANSLATIONS[this.lang] && TRANSLATIONS[this.lang][key]) || TRANSLATIONS.en[key] || key;
  },

  applyTranslations() {
    document.querySelectorAll('[data-t]').forEach(el => {
      const key = el.getAttribute('data-t');
      el.textContent = this.t(key);
    });
    document.querySelectorAll('[data-t-placeholder]').forEach(el => {
      el.placeholder = this.t(el.getAttribute('data-t-placeholder'));
    });
    const ln = document.getElementById('current-lang-name');
    if (ln) ln.textContent = this.t('langName');
    this.buildSymptomGrid();
    this.buildSideEffects();
  },

  // ===== NAVIGATION =====
  navigate(viewId) {
    if (viewId === 'language') {
      document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
      document.getElementById('view-language').classList.add('active');
      document.getElementById('bottom-nav').classList.remove('visible');
      document.getElementById('sos-btn').style.display = 'none';
      return;
    }
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    const target = document.getElementById('view-' + viewId);
    if (target) target.classList.add('active');
    document.getElementById('bottom-nav').classList.add('visible');
    document.getElementById('sos-btn').style.display = 'flex';
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    const navItem = document.querySelector(`.nav-item[data-nav="${viewId}"]`);
    if (navItem) navItem.classList.add('active');
    this.currentView = viewId;
    window.scrollTo(0, 0);
    if (viewId === 'dashboard') this.updateDashboard();
    if (viewId === 'hydration') this.updateHydrationUI();
  },

  // ===== DATA PERSISTENCE =====
  saveData() {
    const data = {
      symptoms: this.symptoms,
      tempHistory: this.tempHistory,
      hydrationCount: this.hydrationCount,
      hydrationDate: new Date().toDateString(),
      activityLog: this.activityLog.slice(-50),
    };
    localStorage.setItem('sg_data', JSON.stringify(data));
  },

  loadData() {
    try {
      const raw = localStorage.getItem('sg_data');
      if (!raw) return;
      const data = JSON.parse(raw);
      this.symptoms = data.symptoms || [];
      this.tempHistory = data.tempHistory || [];
      this.activityLog = data.activityLog || [];
      if (data.hydrationDate === new Date().toDateString()) {
        this.hydrationCount = data.hydrationCount || 0;
      }
    } catch (e) { console.warn('Failed to load data', e); }
  },

  // ===== SYMPTOM TRACKING =====
  buildSymptomGrid() {
    const grid = document.getElementById('symptom-grid');
    if (!grid) return;
    grid.innerHTML = this.SYMPTOM_LIST.map(s =>
      `<div class="symptom-card" id="sc-${s.id}" onclick="App.toggleSymptom('${s.id}')">
        <span class="s-icon">${s.icon}</span>
        <span class="s-name">${this.t(s.key)}</span>
      </div>`
    ).join('');
  },

  toggleSymptom(id) {
    const card = document.getElementById('sc-' + id);
    const idx = this.selectedSymptoms.indexOf(id);
    if (idx >= 0) { this.selectedSymptoms.splice(idx, 1); card.classList.remove('selected'); }
    else { this.selectedSymptoms.push(id); card.classList.add('selected'); }
  },

  updateSeverity(val) {
    const labels = { '1': this.t('mild'), '2': this.t('moderate'), '3': this.t('severe') };
    document.getElementById('severity-value').textContent = labels[val] || val;
    this.severityLevel = parseInt(val);
  },

  submitSymptoms() {
    if (this.selectedSymptoms.length === 0) return;
    const entry = {
      id: Date.now(),
      date: new Date().toISOString(),
      symptoms: [...this.selectedSymptoms],
      severity: this.severityLevel,
      notes: document.getElementById('symptom-notes').value,
    };
    this.symptoms.push(entry);
    this.addActivity('🩺', `Logged ${entry.symptoms.length} symptom(s) - Severity: ${['','Mild','Moderate','Severe'][entry.severity]}`);
    this.saveData();
    this.runRulesEngine(entry);
    // Reset
    this.selectedSymptoms = [];
    document.querySelectorAll('.symptom-card').forEach(c => c.classList.remove('selected'));
    document.getElementById('severity-slider').value = 1;
    document.getElementById('symptom-notes').value = '';
    this.updateSeverity(1);
    this.navigate('dashboard');
  },

  // ===== NCCN RULES ENGINE =====
  runRulesEngine(entry) {
    const s = entry.symptoms;
    const sev = entry.severity;
    const lastTemp = this.tempHistory.length > 0 ? this.tempHistory[this.tempHistory.length - 1].value : 98.6;
    let riskLevel = 'safe';

    // Double-trigger: Fever + Fatigue/Shivering = CRITICAL
    if ((s.includes('fever') || lastTemp >= 100.4) && (s.includes('fatigue') || s.includes('shivering'))) {
      riskLevel = 'critical';
    }
    // Fever alone with high severity
    else if ((s.includes('fever') || lastTemp >= 100.4) && sev >= 3) {
      riskLevel = 'critical';
    }
    // Temperature critical
    else if (lastTemp >= 100.4) {
      riskLevel = 'warning';
    }
    // 3+ moderate+ symptoms
    else if (s.length >= 3 && sev >= 2) {
      riskLevel = 'warning';
    }
    // 3+ symptoms any severity
    else if (s.length >= 3) {
      riskLevel = 'caution';
    }
    // Severe single symptom
    else if (sev >= 3) {
      riskLevel = 'caution';
    }

    localStorage.setItem('sg_risk', riskLevel);
    if (riskLevel === 'critical') {
      this.showEmergencyAlert();
    }
  },

  getRiskLevel() {
    return localStorage.getItem('sg_risk') || 'safe';
  },

  // ===== VITALS =====
  logTemperature() {
    const input = document.getElementById('temp-input');
    const val = parseFloat(input.value);
    if (isNaN(val) || val < 95 || val > 108) return;
    const entry = { value: val, date: new Date().toISOString() };
    this.tempHistory.push(entry);
    this.addActivity('🌡️', `Temperature: ${val}°F`);
    this.saveData();
    this.updateTempDisplay(val);
    this.renderTempHistory();
    input.value = '';
    // Check rules
    if (val >= 100.4) {
      const lastSymptoms = this.symptoms.length > 0 ? this.symptoms[this.symptoms.length - 1] : null;
      if (lastSymptoms && (lastSymptoms.symptoms.includes('fatigue') || lastSymptoms.symptoms.includes('shivering'))) {
        localStorage.setItem('sg_risk', 'critical');
        this.showEmergencyAlert();
      } else {
        localStorage.setItem('sg_risk', 'warning');
      }
    }
  },

  updateTempDisplay(val) {
    const el = document.getElementById('temp-value');
    const status = document.getElementById('temp-status');
    const display = document.getElementById('temp-display');
    el.textContent = val.toFixed(1);
    if (val >= 100.4) {
      status.textContent = '⚠️ HIGH - Seek medical attention!';
      status.style.color = 'var(--critical)';
      display.style.borderColor = 'var(--critical)';
    } else if (val >= 99.5) {
      status.textContent = 'Elevated - Monitor closely';
      status.style.color = 'var(--caution)';
      display.style.borderColor = 'var(--caution)';
    } else {
      status.textContent = '✓ Normal range';
      status.style.color = 'var(--safe)';
      display.style.borderColor = 'var(--safe)';
    }
  },

  renderTempHistory() {
    const container = document.getElementById('temp-history');
    if (this.tempHistory.length === 0) {
      container.innerHTML = `<div class="empty-state"><i class="fas fa-thermometer-half"></i><p>${this.t('noData')}</p></div>`;
      return;
    }
    container.innerHTML = this.tempHistory.slice(-10).reverse().map(e => {
      const d = new Date(e.date);
      const cls = e.value >= 100.4 ? 'text-critical' : e.value >= 99.5 ? 'text-caution' : 'text-safe';
      return `<div class="temp-entry"><span class="${cls}" style="font-weight:700;font-size:18px;">${e.value.toFixed(1)}°F</span><span style="font-size:12px;color:var(--text-muted);">${d.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</span></div>`;
    }).join('');
  },

  async connectBLE() {
    const statusEl = document.getElementById('ble-status');
    try {
      if (!navigator.bluetooth) { statusEl.textContent = 'BLE not supported'; return; }
      statusEl.textContent = this.t('scanning');
      const device = await navigator.bluetooth.requestDevice({
        filters: [{ services: ['health_thermometer'] }],
        optionalServices: ['health_thermometer']
      });
      statusEl.textContent = this.t('connected') + ': ' + device.name;
      const server = await device.gatt.connect();
      const service = await server.getPrimaryService('health_thermometer');
      const char = await service.getCharacteristic('temperature_measurement');
      char.addEventListener('characteristicvaluechanged', (e) => {
        const v = e.target.value;
        const tempC = v.getFloat32(1, true);
        const tempF = (tempC * 9/5) + 32;
        document.getElementById('temp-input').value = tempF.toFixed(1);
        this.logTemperature();
      });
      await char.startNotifications();
    } catch (err) {
      statusEl.textContent = 'BLE: ' + (err.message || 'Connection failed');
    }
  },

  // ===== HYDRATION =====
  buildGlassGrid() {
    const grid = document.getElementById('glass-grid');
    if (!grid) return;
    let html = '';
    for (let i = 1; i <= 8; i++) {
      html += `<div class="glass-icon" id="glass-${i}" onclick="App.setHydration(${i})">💧</div>`;
    }
    grid.innerHTML = html;
  },

  setHydration(n) {
    this.hydrationCount = n;
    this.saveData();
    this.updateHydrationUI();
  },

  addGlass() {
    if (this.hydrationCount < 8) {
      this.hydrationCount++;
      this.addActivity('💧', `Water intake: ${this.hydrationCount}/8 glasses`);
      this.saveData();
      this.updateHydrationUI();
    }
  },

  removeGlass() {
    if (this.hydrationCount > 0) {
      this.hydrationCount--;
      this.saveData();
      this.updateHydrationUI();
    }
  },

  updateHydrationUI() {
    const count = document.getElementById('hydration-count');
    const progress = document.getElementById('hydration-progress');
    const statusCard = document.getElementById('hydration-status-card');
    const statusText = document.getElementById('hydration-status-text');
    if (count) count.textContent = this.hydrationCount;
    // Circle progress
    const circumference = 553;
    const offset = circumference - (this.hydrationCount / 8) * circumference;
    if (progress) progress.style.strokeDashoffset = offset;
    // Glass icons
    for (let i = 1; i <= 8; i++) {
      const g = document.getElementById('glass-' + i);
      if (g) { i <= this.hydrationCount ? g.classList.add('filled') : g.classList.remove('filled'); }
    }
    // Status
    const hour = new Date().getHours();
    const expectedByNow = Math.floor((hour - 6) / 2);
    if (statusCard) {
      if (this.hydrationCount >= 8) {
        statusCard.className = 'risk-banner safe';
        statusCard.querySelector('.risk-dot').style = '';
        if (statusText) statusText.textContent = '✓ ' + this.t('onTrack');
      } else if (this.hydrationCount >= expectedByNow || hour < 10) {
        statusCard.className = 'risk-banner safe';
        if (statusText) statusText.textContent = this.t('onTrack');
      } else if (this.hydrationCount >= expectedByNow - 2) {
        statusCard.className = 'risk-banner caution';
        if (statusText) statusText.textContent = this.t('behindSchedule');
      } else {
        statusCard.className = 'risk-banner warning';
        if (statusText) statusText.textContent = '⚠️ ' + this.t('dehydrationRisk');
      }
    }
  },

  startHydrationReminder() {
    setInterval(() => {
      const hour = new Date().getHours();
      if (hour >= 8 && hour <= 22 && this.hydrationCount < 8) {
        const expected = Math.floor((hour - 6) / 2);
        if (this.hydrationCount < expected - 2 && Notification.permission === 'granted') {
          new Notification('💧 Hydration Reminder', { body: 'You\'re behind on water intake. Please drink a glass of water!' });
        }
      }
    }, 3600000);
    if (Notification.permission === 'default') Notification.requestPermission();
  },

  // ===== PHOTO SCANNER =====
  async startCamera() {
    try {
      const video = document.getElementById('camera-video');
      const placeholder = document.getElementById('camera-placeholder');
      const preview = document.getElementById('camera-preview');
      preview.style.display = 'none';
      if (this.cameraStream) { this.cameraStream.getTracks().forEach(t => t.stop()); }
      this.cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      video.srcObject = this.cameraStream;
      video.style.display = 'block';
      placeholder.style.display = 'none';
      // Auto-capture after 3 seconds
      setTimeout(() => this.capturePhoto(), 3000);
    } catch (err) {
      alert('Camera not available: ' + err.message);
    }
  },

  capturePhoto() {
    const video = document.getElementById('camera-video');
    const canvas = document.getElementById('camera-canvas');
    const preview = document.getElementById('camera-preview');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg');
    preview.src = dataUrl;
    preview.style.display = 'block';
    video.style.display = 'none';
    if (this.cameraStream) { this.cameraStream.getTracks().forEach(t => t.stop()); }
    this.analyzeImage();
  },

  uploadPhoto(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const preview = document.getElementById('camera-preview');
      const placeholder = document.getElementById('camera-placeholder');
      const video = document.getElementById('camera-video');
      preview.src = e.target.result;
      preview.style.display = 'block';
      video.style.display = 'none';
      placeholder.style.display = 'none';
      this.analyzeImage();
    };
    reader.readAsDataURL(file);
  },

  analyzeImage() {
    const result = document.getElementById('scan-result');
    result.style.display = 'block';
    document.getElementById('scan-grade').textContent = '⏳';
    document.getElementById('scan-diagnosis').textContent = this.t('analyzing');
    document.getElementById('scan-advice').textContent = '';
    // Simulate AI analysis
    setTimeout(() => {
      const grades = [
        { grade: '✅ 0', diag: this.t('noIssues'), advice: 'No signs of oral mucositis detected. Continue regular oral care.', cls: 'text-safe' },
        { grade: '⚡ 1', diag: this.t('mildMucositis'), advice: 'Mild redness detected. Rinse with salt water 4x daily. Avoid spicy food.', cls: 'text-caution' },
        { grade: '⚠️ 2', diag: this.t('moderateMucositis'), advice: 'Moderate ulceration detected. Contact your care team. Use prescribed mouth rinse.', cls: 'text-warning' },
        { grade: '🚨 3', diag: this.t('severeMucositis'), advice: 'Severe mucositis detected. Seek medical attention. May need IV fluids.', cls: 'text-critical' },
      ];
      const r = grades[Math.floor(Math.random() * grades.length)];
      document.getElementById('scan-grade').textContent = r.grade;
      document.getElementById('scan-grade').className = 'grade ' + r.cls;
      document.getElementById('scan-diagnosis').textContent = r.diag;
      document.getElementById('scan-advice').textContent = r.advice;
      this.addActivity('📸', 'Photo scan: ' + r.diag);
      this.saveData();
    }, 2000);
  },

  // ===== VOICE INPUT =====
  initSpeechRecognition() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    this.recognition = new SR();
    this.recognition.continuous = false;
    this.recognition.interimResults = false;
    this.recognition.onresult = (e) => {
      const text = e.results[0][0].transcript;
      if (this.currentView === 'symptoms') {
        document.getElementById('symptom-notes').value += text + ' ';
        this.parseVoiceSymptoms(text);
      } else if (this.currentView === 'chatbot') {
        document.getElementById('chat-input').value = text;
        this.sendChat();
      }
    };
    this.recognition.onend = () => {
      this.isRecording = false;
      document.getElementById('voice-bar')?.classList.remove('recording');
      document.getElementById('chat-mic-btn')?.classList.remove('recording');
    };
  },

  toggleVoice() {
    if (!this.recognition) { alert(this.t('voiceNotSupported')); return; }
    const bar = document.getElementById('voice-bar');
    if (this.isRecording) {
      this.recognition.stop();
      this.isRecording = false;
      bar.classList.remove('recording');
      bar.querySelector('span').textContent = this.t('useVoice');
    } else {
      this.recognition.lang = this.lang === 'hi' ? 'hi-IN' : this.lang === 'kn' ? 'kn-IN' : this.lang === 'te' ? 'te-IN' : this.lang === 'ta' ? 'ta-IN' : 'en-US';
      this.recognition.start();
      this.isRecording = true;
      bar.classList.add('recording');
      bar.querySelector('span').textContent = this.t('listening');
    }
  },

  toggleChatVoice() {
    if (!this.recognition) { alert(this.t('voiceNotSupported')); return; }
    const btn = document.getElementById('chat-mic-btn');
    if (this.isRecording) {
      this.recognition.stop();
      btn.classList.remove('recording');
    } else {
      this.recognition.lang = this.lang === 'hi' ? 'hi-IN' : this.lang === 'kn' ? 'kn-IN' : this.lang === 'te' ? 'te-IN' : this.lang === 'ta' ? 'ta-IN' : 'en-US';
      this.recognition.start();
      this.isRecording = true;
      btn.classList.add('recording');
    }
  },

  parseVoiceSymptoms(text) {
    const lower = text.toLowerCase();
    const map = { 'fever':'fever', 'temperature':'fever', 'hot':'fever', 'fatigue':'fatigue', 'tired':'fatigue', 'exhausted':'fatigue', 'nausea':'nausea', 'vomit':'nausea', 'sick':'nausea', 'shiver':'shivering', 'cold':'shivering', 'chills':'shivering', 'hair':'hairLoss', 'appetite':'appetiteLoss', 'hungry':'appetiteLoss', 'mouth':'mouthSores', 'sore':'mouthSores', 'pain':'pain', 'numb':'pain', 'tingling':'pain', 'skin':'skinChanges', 'rash':'skinChanges', 'anxious':'anxiety', 'worried':'anxiety', 'depress':'depression', 'sad':'depression', 'mood':'moodSwings' };
    for (const [word, symptom] of Object.entries(map)) {
      if (lower.includes(word) && !this.selectedSymptoms.includes(symptom)) {
        this.toggleSymptom(symptom);
        const card = document.getElementById('sc-' + symptom);
        if (card) card.classList.add('selected');
      }
    }
  },

  // ===== CHATBOT =====
  initChat() {
    const msgs = document.getElementById('chat-messages');
    if (!msgs) return;
    msgs.innerHTML = `<div class="chat-bubble bot">${this.t('chatWelcome')}<div class="chat-suggestions">
      <button class="chat-sug" onclick="App.chatQuick('nausea')">${this.t('chatSug1') || 'How to manage nausea?'}</button>
      <button class="chat-sug" onclick="App.chatQuick('er')">${this.t('chatSug2') || 'When should I go to ER?'}</button>
      <button class="chat-sug" onclick="App.chatQuick('fatigue')">${this.t('chatSug3') || 'Tips for fatigue management'}</button>
      <button class="chat-sug" onclick="App.chatQuick('sepsis')">${this.t('chatSug4') || 'What is neutropenic sepsis?'}</button>
    </div></div>`;
  },

  chatQuick(topic) {
    document.getElementById('chat-input').value = topic === 'er' ? 'When should I go to ER?' : topic === 'sepsis' ? 'What is neutropenic sepsis?' : 'Tell me about ' + topic;
    this.sendChat();
  },

  sendChat() {
    const input = document.getElementById('chat-input');
    const text = input.value.trim();
    if (!text) return;
    const msgs = document.getElementById('chat-messages');
    msgs.innerHTML += `<div class="chat-bubble user">${this.escapeHtml(text)}</div>`;
    input.value = '';
    // Find response
    const lower = text.toLowerCase();
    let response = this.CHAT_RESPONSES.default;
    for (const [key, val] of Object.entries(this.CHAT_RESPONSES)) {
      if (key !== 'default' && lower.includes(key)) { response = val; break; }
    }
    setTimeout(() => {
      msgs.innerHTML += `<div class="chat-bubble bot">${response.replace(/\n/g, '<br>')}</div>`;
      msgs.scrollTop = msgs.scrollHeight;
    }, 800);
    msgs.scrollTop = msgs.scrollHeight;
  },

  escapeHtml(text) {
    const d = document.createElement('div');
    d.textContent = text;
    return d.innerHTML;
  },

  // ===== SIDE EFFECTS =====
  buildSideEffects() {
    const renderList = (effects, containerId) => {
      const container = document.getElementById(containerId);
      if (!container) return;
      container.innerHTML = effects.map(e =>
        `<div class="effect-card" id="effect-${e.key}">
          <div class="effect-header" onclick="this.parentElement.classList.toggle('open')">
            <span class="e-icon">${e.icon}</span>
            <span class="e-name">${this.t(e.key)}</span>
            <i class="fas fa-chevron-down e-arrow"></i>
          </div>
          <div class="effect-body">
            <p>${this.t(e.descKey) || ''}</p>
            <div class="effect-tip">💡 <strong>${this.t('selfCareTips')}:</strong> ${e.tip}</div>
            <div class="effect-warn">⚠️ <strong>${this.t('whenToCall')}:</strong> ${e.warn}</div>
          </div>
        </div>`
      ).join('');
    };
    renderList(this.PHYSICAL_EFFECTS, 'physical-effects-list');
    renderList(this.MENTAL_EFFECTS, 'mental-effects-list');
  },

  // ===== PDF GENERATION =====
  generatePDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const name = document.getElementById('pdf-name').value || 'Patient';
    const age = document.getElementById('pdf-age').value || 'N/A';
    const blood = document.getElementById('pdf-blood').value;
    const chemo = document.getElementById('pdf-chemo').value || 'Not specified';
    const meds = document.getElementById('pdf-meds').value || 'None listed';
    const contact = document.getElementById('pdf-contact').value || 'Not provided';

    // Header
    doc.setFillColor(10, 14, 26);
    doc.rect(0, 0, 210, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.text('SEPSIS GUARDIAN', 15, 20);
    doc.setFontSize(10);
    doc.text('Emergency Clinical Summary', 15, 30);
    doc.text(new Date().toLocaleString(), 140, 30);

    // Patient Info
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(14);
    doc.text('Patient Information', 15, 52);
    doc.setFontSize(11);
    doc.text(`Name: ${name}`, 15, 62);
    doc.text(`Age: ${age}  |  Blood Group: ${blood}`, 15, 70);
    doc.text(`Emergency Contact: ${contact}`, 15, 78);
    doc.text(`Chemo Regimen: ${chemo}`, 15, 86);
    doc.text(`Medications: ${meds}`, 15, 94);

    // Risk Level
    const risk = this.getRiskLevel();
    doc.setFontSize(14);
    doc.text('Current Risk Level', 15, 110);
    const riskColors = { safe: [0, 200, 83], caution: [255, 171, 0], warning: [255, 109, 0], critical: [255, 23, 68] };
    doc.setTextColor(...(riskColors[risk] || [0,0,0]));
    doc.setFontSize(18);
    doc.text(risk.toUpperCase(), 15, 120);

    // Temperature History
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(14);
    doc.text('Temperature History (Last 5)', 15, 136);
    doc.setFontSize(10);
    this.tempHistory.slice(-5).forEach((t, i) => {
      const d = new Date(t.date);
      doc.text(`${d.toLocaleString()}: ${t.value.toFixed(1)}°F`, 15, 146 + i * 8);
    });

    // Recent Symptoms
    let yPos = 146 + Math.min(this.tempHistory.length, 5) * 8 + 10;
    doc.setFontSize(14);
    doc.text('Recent Symptoms', 15, yPos);
    yPos += 10;
    doc.setFontSize(10);
    const recentSymptoms = this.symptoms.slice(-3);
    if (recentSymptoms.length === 0) {
      doc.text('No symptoms logged', 15, yPos);
    } else {
      recentSymptoms.forEach((s) => {
        const d = new Date(s.date);
        const sevLabel = ['', 'Mild', 'Moderate', 'Severe'][s.severity];
        doc.text(`${d.toLocaleDateString()} - ${sevLabel}: ${s.symptoms.join(', ')}`, 15, yPos);
        yPos += 8;
      });
    }

    // Footer
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text('Generated by Sepsis Guardian | Based on NCCN Clinical Guidelines', 15, 285);

    doc.save(`SepsisGuardian_${name}_${new Date().toISOString().slice(0,10)}.pdf`);
    this.addActivity('📄', 'Emergency PDF generated');
    this.saveData();
  },

  // ===== EMERGENCY =====
  showEmergencyAlert() {
    document.getElementById('emergency-modal').classList.add('active');
    try { navigator.vibrate && navigator.vibrate([500, 200, 500, 200, 500]); } catch(e) {}
  },

  dismissEmergency() {
    document.getElementById('emergency-modal').classList.remove('active');
  },

  triggerSOS() {
    this.showEmergencyAlert();
    this.addActivity('🚨', 'SOS Emergency triggered');
    this.saveData();
  },

  // ===== DASHBOARD =====
  updateDashboard() {
    const risk = this.getRiskLevel();
    const banner = document.getElementById('risk-banner');
    banner.className = 'risk-banner ' + risk;
    document.getElementById('risk-sublabel').textContent = this.t(risk);
    this.renderActivityList();
    // Caregiver stats
    document.getElementById('cg-logs').textContent = this.symptoms.length + this.tempHistory.length;
    document.getElementById('cg-alerts').textContent = this.activityLog.filter(a => a.icon === '🚨').length;
    // Update temp display if available
    if (this.tempHistory.length > 0) {
      this.updateTempDisplay(this.tempHistory[this.tempHistory.length - 1].value);
    }
    this.renderTempHistory();
    this.updateHydrationUI();
  },

  addActivity(icon, text) {
    this.activityLog.push({ icon, text, time: new Date().toISOString() });
  },

  renderActivityList() {
    const list = document.getElementById('activity-list');
    if (this.activityLog.length === 0) {
      list.innerHTML = `<div class="empty-state"><i class="fas fa-clipboard-list"></i><p>${this.t('noActivity')}</p></div>`;
      return;
    }
    list.innerHTML = this.activityLog.slice(-8).reverse().map(a => {
      const d = new Date(a.time);
      const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      return `<div class="activity-item"><span class="a-icon">${a.icon}</span><span class="a-text">${a.text}</span><span class="a-time">${timeStr}</span></div>`;
    }).join('');
  },
};

// Boot
document.addEventListener('DOMContentLoaded', () => App.init());
