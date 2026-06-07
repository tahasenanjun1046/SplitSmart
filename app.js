// ── State ──────────────────────────────────────────
let groups = [];
let activeGroupId = null;
let selectedCategory = '🍔';

const AVATAR_COLORS = ['#7c5cfc','#fc5c7d','#00d4b4','#ffb347','#56ccf2','#a8e6cf','#ff8b94'];

function activeGroup() {
  return groups.find(g => g.id === activeGroupId) || null;
}

// ── LocalStorage ───────────────────────────────────
function saveData() {
  localStorage.setItem('splitsmart_groups', JSON.stringify(groups));
  localStorage.setItem('splitsmart_activeId', activeGroupId);
}

function loadData() {
  groups = JSON.parse(localStorage.getItem('splitsmart_groups') || '[]');
  activeGroupId = localStorage.getItem('splitsmart_activeId') || null;
}

// ── Toast ──────────────────────────────────────────
function showToast(msg, type = 'default') {
  const old = document.getElementById('toast');
  if (old) old.remove();
  const t = document.createElement('div');
  t.id = 'toast';
  const colors = { success: '#00d4b4', error: '#ff6b6b', default: '#323558' };
  t.style.cssText = `
    position:fixed;bottom:90px;left:50%;transform:translateX(-50%) translateY(12px);
    background:${colors[type]||colors.default};color:${type==='default'?'#f0f0ff':'#0a0f1e'};
    padding:12px 24px;border-radius:50px;font-family:'Plus Jakarta Sans',sans-serif;
    font-size:14px;font-weight:700;box-shadow:0 8px 30px rgba(0,0,0,0.4);
    z-index:9998;white-space:nowrap;opacity:0;pointer-events:none;
    transition:all 0.3s cubic-bezier(0.4,0,0.2,1);
  `;
  t.textContent = msg;
  document.body.appendChild(t);
  requestAnimationFrame(() => {
    t.style.opacity = '1';
    t.style.transform = 'translateX(-50%) translateY(0)';
  });
  setTimeout(() => {
    t.style.opacity = '0';
    t.style.transform = 'translateX(-50%) translateY(12px)';
    setTimeout(() => t.remove(), 300);
  }, 2500);
}

// ── Screen nav ─────────────────────────────────────
function showScreen(name) {
  ['groups','detail'].forEach(s => {
    document.getElementById('screen-'+s).classList.toggle('hidden', s !== name);
  });
}

function goBack() {
  showScreen('groups');
  renderGroupCards();
  renderAllRecent();
}

// ── Tab switching ──────────────────────────────────
function showTab(name, btn) {
  document.querySelectorAll('.tab-pane').forEach(p => p.classList.add('hidden'));
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('tab-'+name).classList.remove('hidden');
  btn.classList.add('active');
  if (name === 'expenses') { renderExpenseForm(); renderExpenseList(); }
  if (name === 'balances') renderBalances();
  if (name === 'settle') renderSettle();
}

// ── Category ───────────────────────────────────────
function selectCat(btn) {
  document.querySelectorAll('.cat-pill').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  selectedCategory = btn.dataset.cat;
}

// ── Groups ─────────────────────────────────────────
function createGroup() {
  const input = document.getElementById('group-name-input');
  const name = input.value.trim();
  if (!name) { showToast('Enter a group name first'); return; }

  const group = {
    id: 'g_' + Date.now(),
    name,
    createdAt: new Date().toLocaleDateString('en-IN'),
    members: [],
    expenses: [],
    settlements: []
  };
  groups.push(group);
  activeGroupId = group.id;
  saveData();
  input.value = '';
  openGroup(group.id);
}

function deleteGroup(id, e) {
  e.stopPropagation();
  const g = groups.find(x => x.id === id);
  if (!g) return;
  if (!confirm('Delete "' + g.name + '"?')) return;
  groups = groups.filter(x => x.id !== id);
  if (activeGroupId === id) activeGroupId = groups[0]?.id || null;
  saveData();
  renderGroupCards();
  renderAllRecent();
}

function openGroup(id) {
  activeGroupId = id;
  saveData();
  const g = activeGroup();
  if (!g) return;

  document.getElementById('active-group-name').textContent = g.name;
  document.getElementById('active-group-meta').textContent =
    g.members.length + ' members · ' + g.expenses.filter(e=>!e.isSettlement).length + ' expenses';

  // reset to members tab
  document.querySelectorAll('.tab-btn').forEach((b,i) => b.classList.toggle('active', i===0));
  document.querySelectorAll('.tab-pane').forEach((p,i) => p.classList.toggle('hidden', i!==0));

  renderMembers();
  renderExpenseForm();
  renderExpenseList();
  showScreen('detail');
}

function renderGroupCards() {
  const c = document.getElementById('group-cards-container');
  if (!c) return;

  if (groups.length === 0) {
    c.innerHTML = `
      <div class="empty-groups-screen" style="min-width:100%;padding:32px 0">
        <div class="eg-icon">👥</div>
        <p>No groups yet.<br/>Create one above!</p>
      </div>`;
    return;
  }

  c.innerHTML = '';
  groups.forEach((g, idx) => {
    const bgClass = 'group-card-bg-' + (idx % 5);
    const totalSpent = g.expenses.filter(e=>!e.isSettlement).reduce((s,e)=>s+e.amount,0);

    // stacked avatars (up to 3)
    const shown = g.members.slice(0,3);
    const extra = g.members.length - 3;
    let avatarsHTML = shown.map(m => {
      const init = m.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
      return `<div class="savatarsingle">${init}</div>`;
    }).join('');
    if (extra > 0) avatarsHTML += `<div class="savatar-more">+${extra}</div>`;

    const card = document.createElement('div');
    card.className = 'group-card ' + bgClass;
    card.onclick = () => openGroup(g.id);
    card.innerHTML = `
      <div class="group-card-icon">👥</div>
      <button class="group-card-delete" onclick="deleteGroup('${g.id}',event)">✕</button>
      <div class="group-card-info">
        <div class="group-stacked-avatars">${avatarsHTML}</div>
        <div class="group-card-members">Members: ${g.members.length}</div>
        <div class="group-card-name">${g.name}</div>
        <div class="group-card-total">₹${totalSpent.toLocaleString('en-IN')} spent</div>
      </div>`;
    c.appendChild(card);
  });
}

function renderAllRecent() {
  const list = document.getElementById('all-recent-list');
  if (!list) return;

  const allExp = [];
  groups.forEach(g => {
    g.expenses.filter(e=>!e.isSettlement).forEach(e => {
      allExp.push({ ...e, groupName: g.name });
    });
  });

  if (allExp.length === 0) {
    list.innerHTML = '<div class="empty-state"><div class="empty-icon">📋</div><p>No expenses yet.<br/>Open a group to add some.</p></div>';
    return;
  }

  allExp.sort((a,b) => new Date(b.dateTime||0) - new Date(a.dateTime||0));
  const recent = allExp.slice(0, 15);

  const byDate = {};
  recent.forEach(e => {
    const k = e.date || 'Today';
    if (!byDate[k]) byDate[k] = [];
    byDate[k].push(e);
  });

  list.innerHTML = '';
  Object.entries(byDate).forEach(([date, exps]) => {
    const dh = document.createElement('div');
    dh.className = 'recent-date-header';
    dh.textContent = date;
    list.appendChild(dh);

    exps.forEach(exp => {
      const row = document.createElement('div');
      row.className = 'recent-expense-row';
      row.innerHTML = `
        <div class="exp-category-icon">${exp.category||'💸'}</div>
        <div class="exp-row-info">
          <div class="exp-row-name">${exp.description}</div>
          <div class="exp-row-meta">Paid: <strong>${exp.paidBy}</strong> · ${exp.groupName}</div>
        </div>
        <div class="exp-row-amount">₹${exp.amount.toLocaleString('en-IN')}</div>`;
      list.appendChild(row);
    });
  });
}

// ── Members ────────────────────────────────────────
function addMember() {
  const input = document.getElementById('member-input');
  const name = input.value.trim();
  if (!name) return;
  const g = activeGroup();
  if (!g) return;
  if (g.members.includes(name)) { showToast(name + ' already in group', 'error'); return; }
  g.members.push(name);
  saveData();
  renderMembers();
  renderExpenseForm();
  input.value = '';
  showToast('👤 ' + name + ' added!', 'success');
}

function deleteMember(name) {
  const g = activeGroup();
  if (!g) return;
  const involved = g.expenses.some(e => e.paidBy === name || e.splitAmong.includes(name));
  if (involved) { showToast('Delete their expenses first', 'error'); return; }
  if (!confirm('Remove ' + name + '?')) return;
  g.members = g.members.filter(m => m !== name);
  saveData();
  renderMembers();
  renderExpenseForm();
}

function renderMembers() {
  const list = document.getElementById('member-list');
  if (!list) return;
  list.innerHTML = '';
  const g = activeGroup();
  if (!g || g.members.length === 0) {
    list.innerHTML = '<div class="empty-state"><div class="empty-icon">👥</div><p>No members yet.<br/>Add people above.</p></div>';
    return;
  }
  g.members.forEach((name, idx) => {
    const init = name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
    const color = AVATAR_COLORS[idx % AVATAR_COLORS.length];
    const li = document.createElement('li');
    li.className = 'member-item';
    li.innerHTML = `
      <div class="member-avatar-circle" style="background:${color}">${init}</div>
      <span class="member-name">${name}</span>
      <button class="member-delete" onclick="deleteMember('${name}')">✕</button>`;
    list.appendChild(li);
  });
}

// ── Expense form ───────────────────────────────────
function renderExpenseForm() {
  const paidBy = document.getElementById('exp-paidby');
  const splitDiv = document.getElementById('exp-split-checkboxes');
  if (!paidBy || !splitDiv) return;
  const g = activeGroup();
  const members = g ? g.members : [];

  paidBy.innerHTML = members.length === 0
    ? '<option>Add members first</option>'
    : members.map(m => `<option value="${m}">${m}</option>`).join('');

  splitDiv.innerHTML = '';
  members.forEach((name, idx) => {
    const color = AVATAR_COLORS[idx % AVATAR_COLORS.length];
    const init = name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
    const label = document.createElement('label');
    label.className = 'split-chip';
    label.innerHTML = `
      <input type="checkbox" value="${name}" checked/>
      <div class="split-chip-dot"></div>
      <div style="width:20px;height:20px;border-radius:50%;background:${color};display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;color:white;flex-shrink:0">${init}</div>
      ${name}`;
    splitDiv.appendChild(label);
  });
}

function addExpense() {
  const g = activeGroup();
  if (!g) return;
  if (g.members.length === 0) { showToast('Add members first', 'error'); return; }

  const desc = document.getElementById('exp-description').value.trim();
  const amt = parseFloat(document.getElementById('exp-amount').value);
  const paidBy = document.getElementById('exp-paidby').value;
  const dt = document.getElementById('exp-datetime').value;
  const splitAmong = Array.from(
    document.querySelectorAll('#exp-split-checkboxes input:checked')
  ).map(cb => cb.value);

  if (!desc) { showToast('Enter a description', 'error'); return; }
  if (!amt || amt <= 0) { showToast('Enter a valid amount', 'error'); return; }
  if (splitAmong.length === 0) { showToast('Select at least one person', 'error'); return; }

  const now = new Date();
  const expDate = dt ? new Date(dt) : now;

  const expense = {
    id: Date.now().toString(),
    description: desc, amount: amt, paidBy,
    splitAmong, category: selectedCategory,
    dateTime: expDate.toISOString(),
    date: expDate.toLocaleDateString('en-IN', {day:'numeric',month:'short',year:'numeric'}),
    time: expDate.toLocaleTimeString('en-IN', {hour:'2-digit', minute:'2-digit'})
  };

  g.expenses.push(expense);
  g.expenses.sort((a,b) => new Date(b.dateTime) - new Date(a.dateTime));
  saveData();
  renderExpenseList();

  document.getElementById('exp-description').value = '';
  document.getElementById('exp-amount').value = '';
  document.getElementById('exp-datetime').value = '';
  showToast('💸 Expense added!', 'success');
}

function deleteExpense(id) {
  const g = activeGroup();
  if (!g) return;
  if (!confirm('Delete this expense?')) return;
  g.expenses = g.expenses.filter(e => e.id !== id);
  saveData();
  renderExpenseList();
  showToast('Expense deleted');
}

function renderExpenseList() {
  const list = document.getElementById('expense-list');
  if (!list) return;
  list.innerHTML = '';
  const g = activeGroup();
  const exps = g ? g.expenses.filter(e => !e.isSettlement) : [];
  if (exps.length === 0) {
    list.innerHTML = '<div class="empty-state"><div class="empty-icon">📋</div><p>No expenses yet.</p></div>';
    return;
  }

  const byDate = {};
  exps.forEach(e => {
    const k = e.date || 'Today';
    if (!byDate[k]) byDate[k] = [];
    byDate[k].push(e);
  });

  Object.entries(byDate).forEach(([date, items]) => {
    const dh = document.createElement('li');
    dh.className = 'exp-date-header';
    dh.textContent = date;
    list.appendChild(dh);

    items.forEach(exp => {
      const share = (exp.amount / exp.splitAmong.length).toFixed(0);
      const li = document.createElement('li');
      li.className = 'exp-list-item';
      li.innerHTML = `
        <div class="exp-list-icon">${exp.category||'💸'}</div>
        <div class="exp-list-info">
          <div class="exp-list-name">${exp.description}</div>
          <div class="exp-list-meta">Paid by ${exp.paidBy} · ${exp.time||''}</div>
        </div>
        <div class="exp-list-right">
          <div class="exp-list-amount">₹${exp.amount.toLocaleString('en-IN')}</div>
          <div class="exp-list-share">₹${share}/person</div>
        </div>
        <button class="exp-list-delete" onclick="deleteExpense('${exp.id}')">✕</button>`;
      list.appendChild(li);
    });
  });
}

// ── Balance calculator ─────────────────────────────
function computeBalances() {
  const g = activeGroup();
  if (!g) return {};
  const bal = {};
  g.members.forEach(m => bal[m] = 0);
  g.expenses.forEach(exp => {
    const share = exp.amount / exp.splitAmong.length;
    exp.splitAmong.forEach(p => { if (bal[p]!==undefined) bal[p] -= share; });
    if (bal[exp.paidBy]!==undefined) bal[exp.paidBy] += exp.amount;
  });
  return bal;
}

function simplifyDebts(balance) {
  const cred = [], debt = [];
  for (const [p, a] of Object.entries(balance)) {
    const r = Math.round(a);
    if (r > 0) cred.push({person:p, amt:r});
    if (r < 0) debt.push({person:p, amt:-r});
  }
  const txns = [];
  let i=0, j=0;
  while (i<cred.length && j<debt.length) {
    const s = Math.min(cred[i].amt, debt[j].amt);
    txns.push({from:debt[j].person, to:cred[i].person, amount:s});
    cred[i].amt -= s; debt[j].amt -= s;
    if (cred[i].amt===0) i++;
    if (debt[j].amt===0) j++;
  }
  return txns;
}

function renderBalances() {
  const bc = document.getElementById('balances-container');
  const ic = document.getElementById('iou-container');
  if (!bc || !ic) return;

  const g = activeGroup();
  if (!g || g.members.length === 0) {
    bc.innerHTML = '<div class="empty-state"><div class="empty-icon">📊</div><p>Add members to see balances.</p></div>';
    ic.innerHTML = ''; return;
  }
  const realExps = g.expenses.filter(e=>!e.isSettlement);
  if (realExps.length === 0) {
    bc.innerHTML = '<div class="empty-state"><div class="empty-icon">📊</div><p>No expenses logged yet.</p></div>';
    ic.innerHTML = ''; return;
  }

  const bal = computeBalances();
  const total = realExps.reduce((s,e)=>s+e.amount,0);
  const avg = Math.round(total / g.members.length);

  // per-person spend
  const spent = {};
  g.members.forEach(m => spent[m]=0);
  realExps.forEach(exp => {
    const sh = exp.amount / exp.splitAmong.length;
    exp.splitAmong.forEach(p => { if(spent[p]!==undefined) spent[p]+=sh; });
  });
  const maxSpent = Math.max(...Object.values(spent), 1);

  let ppHTML = '';
  g.members.forEach((name, idx) => {
    const color = AVATAR_COLORS[idx%AVATAR_COLORS.length];
    const amt = Math.round(spent[name]||0);
    const pct = Math.round((amt/maxSpent)*100);
    const init = name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
    ppHTML += `
      <div class="pp-row">
        <div class="pp-name" style="display:flex;align-items:center;gap:8px">
          <div style="width:26px;height:26px;border-radius:50%;background:${color};display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:white;flex-shrink:0">${init}</div>
          ${name.split(' ')[0]}
        </div>
        <div class="pp-bar-track"><div class="pp-bar-fill" style="width:${pct}%"></div></div>
        <div class="pp-amt">₹${amt.toLocaleString('en-IN')}</div>
      </div>`;
  });

  bc.innerHTML = `
    <div class="summary-hero">
      <div class="summary-hero-label">Total group spend</div>
      <div class="summary-hero-amount">₹<span>${total.toLocaleString('en-IN')}</span></div>
      <div class="summary-stats">
        <div class="summary-stat-box">
          <div class="summary-stat-val">${realExps.length}</div>
          <div class="summary-stat-lbl">Expenses</div>
        </div>
        <div class="summary-stat-box">
          <div class="summary-stat-val">₹${avg.toLocaleString('en-IN')}</div>
          <div class="summary-stat-lbl">Avg / person</div>
        </div>
      </div>
      <div style="font-size:11px;font-weight:700;color:var(--text2);text-transform:uppercase;letter-spacing:1px;margin-bottom:10px">Share per person</div>
      ${ppHTML}
    </div>`;

  // Net balances
  let balHTML = '<div class="section-header">Net balances</div>';
  g.members.forEach((name, idx) => {
    const color = AVATAR_COLORS[idx%AVATAR_COLORS.length];
    const init = name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
    const r = Math.round(bal[name]||0);
    const cls = r>0?'pos':r<0?'neg':'zero';
    const lbl = r>0?'gets back':r<0?'owes':'settled';
    const prefix = r>0?'+':'';
    balHTML += `
      <div class="balance-row">
        <div class="balance-person">
          <div style="width:36px;height:36px;border-radius:50%;background:${color};display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;color:white">${init}</div>
          <div>
            <div class="balance-name-text">${name}</div>
            <div class="balance-sublabel">${lbl}</div>
          </div>
        </div>
        <div class="balance-amt ${cls}">${prefix}₹${Math.abs(r).toLocaleString('en-IN')}</div>
      </div>`;
  });
  bc.innerHTML += balHTML;

  // IOUs
  const txns = simplifyDebts(bal);
  if (txns.length === 0) {
    ic.innerHTML = '<div class="all-settled">🎉 Everyone is settled up!</div>';
    return;
  }
  let iouHTML = '<div class="section-header">Who pays whom</div>';
  txns.forEach(t => {
    iouHTML += `
      <div class="iou-card">
        <div class="iou-top">
          <div class="iou-names">👤 ${t.from} → 👤 ${t.to}</div>
        </div>
        <div class="iou-amount">₹${t.amount.toLocaleString('en-IN')}</div>
        <div class="iou-sub">${t.from} needs to pay ${t.to}</div>
      </div>`;
  });
  ic.innerHTML = iouHTML;
}

// ── Settle Up ──────────────────────────────────────
function generateQR(index) {
  const inp = document.getElementById('upi-input-'+index);
  const box = document.getElementById('qr-box-'+index);
  const upiId = inp.value.trim();
  if (!upiId) { showToast('Enter UPI ID', 'error'); return; }
  if (!upiId.includes('@')) { showToast('Invalid UPI ID (e.g. name@upi)', 'error'); return; }

  const card = document.getElementById('settle-card-'+index);
  const toName = card.dataset.to;
  const fromName = card.dataset.from;
  const amount = parseFloat(card.dataset.amount);

  const params = new URLSearchParams({
    pa: upiId, pn: toName,
    am: amount.toFixed(2), cu: 'INR',
    tn: 'Expense settlement'
  });
  const upiLink = 'upi://pay?' + params.toString();

  box.innerHTML = '';
  const qDiv = document.createElement('div');
  box.appendChild(qDiv);
  new QRCode(qDiv, {text: upiLink, width: 180, height: 180});

  const lbl = document.createElement('p');
  lbl.className = 'qr-label';
  lbl.textContent = 'Scan with PhonePe, GPay, Paytm';
  box.appendChild(lbl);

  const idlbl = document.createElement('p');
  idlbl.className = 'qr-id';
  idlbl.textContent = upiId + ' · ₹' + amount;
  box.appendChild(idlbl);

  const g = activeGroup();
  const waMsg = encodeURIComponent(
    'Hi ' + toName + '! You owe ₹' + amount + ' to ' + fromName +
    ' for "' + (g?g.name:'group expenses') + '". Please settle when you can 🙏'
  );

  const actions = document.createElement('div');
  actions.className = 'action-btn-row';
  actions.innerHTML = `
    <a class="wa-btn" href="https://wa.me/?text=${waMsg}" target="_blank">📲 Send WhatsApp Reminder</a>
    <button class="paid-btn" onclick="markAsPaid('${fromName}','${toName}',${amount},${index})">✅ Mark as Paid</button>`;
  box.appendChild(actions);
  box.style.display = 'flex';
}

function markAsPaid(from, to, amount, index) {
  const g = activeGroup();
  if (!g) return;
  if (!confirm(from + ' paid ₹' + amount + ' to ' + to + '?')) return;

  if (!g.settlements) g.settlements = [];
  g.settlements.push({
    id: Date.now().toString(),
    from, to, amount,
    date: new Date().toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}),
    time: new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})
  });

  g.expenses.push({
    id: 'settle_'+Date.now(),
    description: '✅ Settlement: '+from+' → '+to,
    amount, paidBy: from, splitAmong: [to],
    dateTime: new Date().toISOString(),
    date: new Date().toLocaleDateString('en-IN'),
    time: new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}),
    category: '✅', isSettlement: true
  });

  saveData();
  renderSettle();
  renderBalances();
  showToast('✅ ₹' + amount + ' payment recorded!', 'success');
}

function renderSettle() {
  const c = document.getElementById('settle-container');
  if (!c) return;
  const g = activeGroup();

  if (!g || g.members.length === 0 || g.expenses.filter(e=>!e.isSettlement).length === 0) {
    c.innerHTML = '<div class="empty-state"><div class="empty-icon">✅</div><p>No expenses to settle yet.</p></div>';
    return;
  }

  const bal = computeBalances();
  const txns = simplifyDebts(bal);
  const settlements = g.settlements || [];

  let html = '';

  if (txns.length === 0) {
    html += '<div class="all-settled">🎉 Everyone is settled up!</div>';
  } else {
    html += '<div class="section-header">Pending</div>';
    txns.forEach((t,i) => {
      html += `
        <div class="settle-payment-card" id="settle-card-${i}" data-to="${t.to}" data-from="${t.from}" data-amount="${t.amount}">
          <div class="settle-from-to">👤 ${t.from} pays 👤 ${t.to}</div>
          <div class="settle-big-amount"><em>₹${t.amount.toLocaleString('en-IN')}</em></div>
          <div class="upi-input-row">
            <input type="text" id="upi-input-${i}" placeholder="${t.to}'s UPI ID"/>
            <button onclick="generateQR(${i})">Get QR</button>
          </div>
          <div class="qr-reveal" id="qr-box-${i}" style="display:none"></div>
        </div>`;
    });
  }

  if (settlements.length > 0) {
    html += '<div class="section-header">History</div>';
    [...settlements].reverse().forEach(s => {
      html += `
        <div class="history-card">
          <div class="history-names">👤 ${s.from} → 👤 ${s.to}</div>
          <div class="history-amt">₹${s.amount.toLocaleString('en-IN')}</div>
          <div class="history-when">📅 ${s.date} · 🕐 ${s.time}</div>
        </div>`;
    });
  }

  c.innerHTML = html;
}

// ── Init ───────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  renderGroupCards();
  renderAllRecent();
  showScreen('groups');

  document.getElementById('group-name-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') createGroup();
  });
  document.getElementById('member-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') addMember();
  });
});