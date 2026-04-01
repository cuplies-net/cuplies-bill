// public/js/dashboard.js

// Jangan pakai 'let' atau 'const' di sini agar tidak bentrok kalau script ke-load ulang
if (typeof trafficChart === 'undefined') {
    var trafficChart = null;
}
if (typeof trafficInterval === 'undefined') {
    var trafficInterval = null;
}

function initChart() {
    const canvas = document.getElementById('trafficChart');
    if (!canvas || typeof Chart === 'undefined') return;

    const ctx = canvas.getContext('2d');
    if (trafficChart) trafficChart.destroy();

    trafficChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: Array(20).fill(''),
            datasets: [
                { label: 'RX', borderColor: '#38bdf8', data: Array(20).fill(0), fill: true, tension: 0.4, pointRadius: 0 },
                { label: 'TX', borderColor: '#a855f7', data: Array(20).fill(0), fill: true, tension: 0.4, pointRadius: 0 }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { beginAtZero: true }, x: { display: false } },
            plugins: { legend: { display: false } },
            animation: false
        }
    });
}

async function updateTraffic(interfaceName) {
    if (!interfaceName) return;
    try {
        const response = await fetch(`/admin/api/traffic/${interfaceName}`);
        const result = await response.json();
        if (result.success) {
            document.getElementById('rx-val').innerText = `RX: ${result.rx} Mbps`;
            document.getElementById('tx-val').innerText = `TX: ${result.tx} Mbps`;
            if (trafficChart) {
                trafficChart.data.datasets[0].data.shift();
                trafficChart.data.datasets[1].data.shift();
                trafficChart.data.datasets[0].data.push(parseFloat(result.rx));
                trafficChart.data.datasets[1].data.push(parseFloat(result.tx));
                trafficChart.update();
            }
        }
    } catch (e) { console.error(e); }
}

async function loadInterfaces() {
    const select = document.getElementById('interface-select');
    if (!select) return;
    try {
        const response = await fetch('/admin/api/interfaces');
        const res = await response.json();
        if (res.success) {
            select.innerHTML = '';
            res.data.forEach(iface => {
                const opt = document.createElement('option');
                opt.value = iface.name;
                opt.textContent = iface.name;
                select.appendChild(opt);
            });
            if (res.data.length > 0) {
                if (trafficInterval) clearInterval(trafficInterval);
                updateTraffic(select.value);
                trafficInterval = setInterval(() => updateTraffic(select.value), 2000);
            }
            select.onchange = (e) => {
                if (trafficInterval) clearInterval(trafficInterval);
                trafficInterval = setInterval(() => updateTraffic(e.target.value), 2000);
            };
        }
    } catch (e) { console.error(e); }
}

document.addEventListener('DOMContentLoaded', () => {
    initChart();
    loadInterfaces();
});