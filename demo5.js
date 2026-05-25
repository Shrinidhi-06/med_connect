// Centralized Data System Map Matrix
const stateMatrix = {
    peak: {
        aqi: 445, status: 'Severe Hazardous', pointerPos: '88%', color: '#ef4444',
        chartData: [390, 480, 240, 110, 6.8, 195], temp: '36.8 °C',
        alert: 'ACTIVE DISPATCH', gas: 'PM 2.5 & PM 10',
        particleCount: 220, particleSpeed: 3.5, particleSize: 4.5,
        heat: [
            [15.1533, 76.7808, 1.0], [15.1545, 76.7820, 0.95],
            [15.1515, 76.7790, 0.9], [15.1560, 76.7765, 0.95]
        ]
    },
    moderate: {
        aqi: 142, status: 'Moderate Warning', pointerPos: '44%', color: '#f59e0b',
        chartData: [75, 125, 60, 35, 1.9, 85], temp: '30.2 °C',
        alert: 'STANDBY POOL', gas: 'Ozone (O3)',
        particleCount: 70, particleSpeed: 1.2, particleSize: 3.0,
        heat: [
            [15.1533, 76.7808, 0.55], [15.1545, 76.7820, 0.45]
        ]
    },
    safe: {
        aqi: 28, status: 'Optimal Air / Safe', pointerPos: '10%', color: '#10b981',
        chartData: [10, 18, 12, 5, 0.2, 18], temp: '25.4 °C',
        alert: 'INACTIVE', gas: 'None Detected',
        particleCount: 15, particleSpeed: 0.4, particleSize: 2.0,
        heat: [
            [15.1533, 76.7808, 0.2]
        ]
    }
};

// --- CHART SETUP ---
const ctx = document.getElementById('histogramChart').getContext('2d');
const histogramChart = new Chart(ctx, {
    type: 'bar',
    data: {
        labels: ['PM2.5', 'PM10', 'NO2', 'SO2', 'CO', 'O3'],
        datasets: [{
            label: 'Index Density Metric',
            data: stateMatrix.peak.chartData, 
            backgroundColor: stateMatrix.peak.color,
            borderRadius: 6
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
            y: { beginAtZero: true, grid: { color: '#334155' }, ticks: { color: '#94a3b8' } },
            x: { grid: { display: false }, ticks: { color: '#94a3b8' } }
        }
    }
});

// --- LEAFLET GEO-MAP SETUP ---
const map = L.map('map-canvas', { center: [15.1533, 76.7808], zoom: 14, zoomControl: false });
L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}').addTo(map);

let heatLayer = L.heatLayer(stateMatrix.peak.heat, {
    radius: 40, blur: 25, maxZoom: 15,
    gradient: { 0.2: 'blue', 0.5: 'orange', 1.0: 'red' }
}).addTo(map);

const mapMarker = L.marker([15.1533, 76.7808], {
    icon: L.divIcon({
        className: 'lbl-anchor',
        html: `<div class="map-badge-label" id="dynamic-map-label">Haraginadoni Cluster Zone</div>`,
        iconSize: [120, 24], iconAnchor: [60, 12]
    })
}).addTo(map);

// --- PARTICLES ENGINE SETUP ---
const canvas = document.getElementById('simulation-canvas');
const canvasCtx = canvas.getContext('2d');
let particles = [];
let simulationState = 'peak';

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

class Particle {
    constructor() { this.reset(); }
    reset() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height + canvas.height;
        const config = stateMatrix[simulationState];
        this.size = Math.random() * config.particleSize + 1;
        this.speedY = -(Math.random() * config.particleSpeed + 0.2);
        this.speedX = (Math.random() - 0.5) * (config.particleSpeed * 0.5);
        this.alpha = Math.random() * 0.5 + 0.1;
    }
    update() {
        this.y += this.speedY;
        this.x += this.speedX;
        if (this.y < -10 || this.x < -10 || this.x > canvas.width + 10) {
            this.reset();
        }
    }
    draw() {
        canvasCtx.save();
        canvasCtx.globalAlpha = this.alpha;
        canvasCtx.fillStyle = stateMatrix[simulationState].color;
        canvasCtx.beginPath();
        canvasCtx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        canvasCtx.fill();
        canvasCtx.restore();
    }
}

function syncParticleCount() {
    const targetedCount = stateMatrix[simulationState].particleCount;
    if (particles.length < targetedCount) {
        while(particles.length < targetedCount) particles.push(new Particle());
    } else if (particles.length > targetedCount) {
        particles.splice(targetedCount);
    }
}

function animateSimulation() {
    canvasCtx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
        p.update();
        p.draw();
    });
    requestAnimationFrame(animateSimulation);
}

// Initializing Engine 
syncParticleCount();
animateSimulation();

// --- CONTROLLER ACTIONS ---
const buttons = document.querySelectorAll('.scenario-btn');

buttons.forEach(btn => {
    btn.addEventListener('click', () => {
        buttons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const targetState = btn.getAttribute('data-target');
        simulationState = targetState;
        const dataset = stateMatrix[targetState];

        // Synchronize global layout state flag directly onto root DOM node
        document.body.setAttribute('data-state', targetState);

        // Sync Particle Configuration Engine
        syncParticleCount();
        particles.forEach(p => {
            const currentConfig = stateMatrix[simulationState];
            p.speedY = -(Math.random() * currentConfig.particleSpeed + 0.2);
            p.size = Math.random() * currentConfig.particleSize + 1;
        });

        // Update UI Text metrics
        document.getElementById('aqi-value').innerText = dataset.aqi;
        document.getElementById('aqi-value').style.color = dataset.color;
        document.getElementById('aqi-status').innerText = dataset.status;
        document.getElementById('aqi-status').style.color = dataset.color;
        document.getElementById('aqi-pointer').style.left = dataset.pointerPos;

        document.getElementById('feat-temp').innerText = dataset.temp;
        document.getElementById('feat-alert').innerText = dataset.alert;
        document.getElementById('feat-alert').style.color = dataset.color;
        document.getElementById('feat-gas').innerText = dataset.gas;

        document.documentElement.style.setProperty('--status-color', dataset.color);
        document.getElementById('dynamic-map-label').style.borderColor = dataset.color;

        // Sync Visual Graph Canvas
        histogramChart.data.datasets[0].data = dataset.chartData;
        histogramChart.data.datasets[0].backgroundColor = dataset.color;
        histogramChart.update();

        // Re-render and plot Map Plume
        map.removeLayer(heatLayer);
        heatLayer = L.heatLayer(dataset.heat, {
            radius: 40, blur: 25, maxZoom: 15,
            gradient: { 0.2: 'blue', 0.5: 'orange', 1.0: dataset.color }
        }).addTo(map);

        // Forces recalculation of Leaflet bounds as sizes change dynamically
        setTimeout(() => map.invalidateSize(), 100);
    });
});