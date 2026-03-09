// --- 1. DATA INITIALIZATION ---
let chores = JSON.parse(localStorage.getItem('myChores')) || [];
let dailyGoal = localStorage.getItem('dailyGoal') || 2;
let dailySessions = JSON.parse(localStorage.getItem('dailySessions')) || {};
let focusTimeData = JSON.parse(localStorage.getItem('focusTimeData')) || { total: 0, daily: {} };
let goalReachedToday = localStorage.getItem('lastCelebrationDate') === new Date().toDateString();

let timerInterval;
let timerSeconds = 25 * 60;
let isRunning = false;

const today = new Date();
today.setHours(0,0,0,0);
const dStr = today.toDateString();

const dates = [];
for (let i = -6; i <= 0; i++) {
    let d = new Date(); d.setDate(today.getDate() + i); d.setHours(0,0,0,0);
    dates.push(d);
}

// --- 2. TIMER & FOCUS TRACKING ---
window.startTimer = function() {
    if (isRunning) return;
    isRunning = true;
    const startBtn = document.getElementById("startBtn");
    if(startBtn) startBtn.innerText = "Focusing...";

    timerInterval = setInterval(() => {
        timerSeconds--;
        
        // Track time every second
        focusTimeData.total += 1; 
        focusTimeData.daily[dStr] = (focusTimeData.daily[dStr] || 0) + 1;
        
        // Save to storage every minute to be efficient
        if (timerSeconds % 60 === 0) {
            saveFocusTime();
            updateTimeDisplay();
        }

        let mins = Math.floor(timerSeconds / 60);
        let secs = timerSeconds % 60;
        document.getElementById('timer').innerText = `${mins}:${secs < 10 ? '0' : ''}${secs}`;

        if (timerSeconds <= 0) {
            clearInterval(timerInterval);
            isRunning = false;
            dailySessions[dStr] = (dailySessions[dStr] || 0) + 1;
            localStorage.setItem('dailySessions', JSON.stringify(dailySessions));
            saveFocusTime();
            updateSessionDisplay();
            updateTimeDisplay();
            alert("Session complete! Great work on your study prep.");
            resetTimer();
        }
    }, 1000);
};

window.pauseTimer = function() {
    clearInterval(timerInterval);
    isRunning = false;
    saveFocusTime();
    const startBtn = document.getElementById("startBtn");
    if(startBtn) startBtn.innerText = "Resume";
};

window.resetTimer = function() {
    clearInterval(timerInterval);
    isRunning = false;
    timerSeconds = 25 * 60;
    document.getElementById('timer').innerText = "25:00";
    const startBtn = document.getElementById("startBtn");
    if(startBtn) startBtn.innerText = "Start Focus";
};

function saveFocusTime() {
    localStorage.setItem('focusTimeData', JSON.stringify(focusTimeData));
}

function updateTimeDisplay() {
    const dailyMins = Math.floor((focusTimeData.daily[dStr] || 0) / 60);
    const totalMins = Math.floor(focusTimeData.total / 60);
    document.getElementById('dailyTime').innerText = dailyMins;
    document.getElementById('totalTime').innerText = totalMins;
}

function updateSessionDisplay() {
    const count = dailySessions[dStr] || 0;
    document.getElementById('sessionCount').innerText = count;
}

// --- 3. TASK & DATA MANAGEMENT ---
function addChore() {
    const input = document.getElementById('choreInput');
    if (!input.value.trim()) return;
    chores.push({ name: input.value, type: 'subject', history: {} });
    saveRefresh(input);
}
function addHabit() {
    const input = document.getElementById('habitInput');
    if (!input.value.trim()) return;
    chores.push({ name: input.value, type: 'habit', history: {} });
    saveRefresh(input);
}
function saveRefresh(el) {
    localStorage.setItem('myChores', JSON.stringify(chores));
    el.value = "";
    renderTable();
}
function saveGoal() {
    dailyGoal = document.getElementById('goalInput').value;
    localStorage.setItem('dailyGoal', dailyGoal);
    renderTable();
}
function deleteItem(idx) {
    if(confirm("Remove this item?")) {
        chores.splice(idx, 1);
        localStorage.setItem('myChores', JSON.stringify(chores));
        renderTable();
    }
}

// --- 4. TABLE RENDERING ---
function renderTable() {
    const header = document.getElementById('dateHeader');
    const tbody = document.getElementById('taskBody');
    header.innerHTML = '<th>Activity</th>';
    dates.forEach(d => {
        const th = document.createElement('th');
        th.innerText = d.toLocaleDateString(undefined, {weekday:'short', day:'numeric'});
        if(d.getTime() === today.getTime()) th.style.color = "#6e8efb";
        header.appendChild(th);
    });
    tbody.innerHTML = "";
    const sorted = [...chores].sort((a,b) => (a.type === 'subject' ? -1 : 1));
    sorted.forEach((item) => {
        const oIdx = chores.indexOf(item);
        const tr = document.createElement('tr');
        tr.className = item.type === 'subject' ? "subject-row" : "habit-row";
        tr.innerHTML = `<td><div style="display:flex;justify-content:space-between;align-items:center;">
            <span>${item.type === 'habit' ? '🧠 ' : '📚 '}${item.name}</span>
            <button onclick="deleteItem(${oIdx})" style="background:none;border:none;color:#cbd5e1;cursor:pointer;">✖</button>
        </div></td>`;
        dates.forEach(date => {
            const dateStr = date.toDateString();
            const isDone = item.history[dateStr];
            const td = document.createElement('td');
            td.className = isDone ? "cell tick" : "cell";
            td.innerHTML = isDone ? "✔" : "";
            if (date.getTime() === today.getTime()) {
                td.onclick = () => {
                    item.history[dateStr] = !item.history[dateStr];
                    localStorage.setItem('myChores', JSON.stringify(chores));
                    renderTable();
                };
            }
            tr.appendChild(td);
        });
        tbody.appendChild(tr);
    });
    updateProgress();
}

// --- 5. SCORING & CELEBRATION ---
function updateProgress() {
    let totalPoss = 0, totalEarned = 0, weeklySum = 0, todayStudy = 0, streak = 0;
    dates.forEach(date => {
        const dStr = date.toDateString();
        const subDone = chores.filter(c => c.type === 'subject' && c.history[dStr]).length;
        const habDone = chores.filter(c => c.type === 'habit' && c.history[dStr]).length;
        let studyScore = Math.min((subDone / dailyGoal) * 100, 100);
        let habitBonus = (habDone >= 3) ? 5 : 0; 
        totalPoss += 100;
        totalEarned += (studyScore + habitBonus);
        weeklySum += studyScore;
        if (date.getTime() === today.getTime()) {
            todayStudy = Math.round(studyScore);
            if (todayStudy >= 100 && !goalReachedToday) {
                triggerVictory();
                goalReachedToday = true;
                localStorage.setItem('lastCelebrationDate', new Date().toDateString());
            } else if (todayStudy < 100) {
                goalReachedToday = false;
                localStorage.removeItem('lastCelebrationDate');
            }
        }
        if (studyScore >= 100) streak++; else if (date < today) streak = 0;
    });
    document.getElementById('dailyScore').innerText = todayStudy;
    document.getElementById('weeklyScore').innerText = Math.round(weeklySum / (totalPoss/100)) || 0;
    let final = Math.round(totalEarned / (totalPoss/100));
    document.getElementById('finalScore').innerText = final > 100 ? 100 : final;
    document.getElementById('streakCount').innerText = streak;
    let r = streak >= 365 ? "NEW GADGET! 📱" : (streak >= 7 ? "PIZZA TIME! 🍕" : `${7-streak} days to Pizza`);
    document.getElementById('rewardText').innerText = r;
}

function triggerVictory() {
    const end = Date.now() + 3000;
    (function frame() {
        confetti({ particleCount: 3, angle: 60, spread: 55, origin: { x: 0 }, colors: ['#43e97b', '#7c3aed'] });
        confetti({ particleCount: 3, angle: 120, spread: 55, origin: { x: 1 }, colors: ['#43e97b', '#7c3aed'] });
        if (Date.now() < end) requestAnimationFrame(frame);
    }());
}

function updateCountdowns() {
    const hsc = new Date("July 20, 2026").getTime();
    const adm = new Date("September 5, 2026").getTime();
    const now = new Date().getTime();
    document.getElementById('hscDays').innerText = Math.max(0, Math.floor((hsc - now) / 86400000));
    document.getElementById('admDays').innerText = Math.max(0, Math.floor((adm - now) / 86400000));
}

window.onload = () => {
    if(document.getElementById('goalInput')) document.getElementById('goalInput').value = dailyGoal;
    updateCountdowns();
    updateSessionDisplay();
    updateTimeDisplay();
    renderTable();
};