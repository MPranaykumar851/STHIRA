document.addEventListener('DOMContentLoaded', function() {
    initializeChart();
    animateCounters();
});

function initializeChart() {
    const ctx = document.getElementById('investmentChart').getContext('2d');
    
    const data = {
        labels: [
            'Renewable Energy',
            'Sustainable Infrastructure',
            'Clean Transportation',
            'Green Buildings',
            'Water Management'
        ],
        datasets: [{
            data: [35, 25, 20, 15, 5],
            backgroundColor: [
                '#23a75c',
                '#1d8c4d',
                '#2ecc71',
                '#27ae60',
                '#16a085'
            ],
            borderWidth: 2,
            borderColor: 'rgba(255, 255, 255, 0.1)'
        }]
    };

    new Chart(ctx, {
        type: 'pie',
        data: data,
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#ffffff',
                        padding: 20,
                        font: {
                            size: 14
                        }
                    }
                }
            },
            animation: {
                animateScale: true,
                animateRotate: true
            }
        }
    });
}

function animateCounters() {
    // Simulated data
    const totalBonds = 850;
    const treesPlanted = Math.floor(totalBonds / 100) * 100;
    const totalInvestment = 2500;
    const carbonOffsetPerTree = 0.06; // Average tons of CO2 offset per tree per year

    animateValue('bondsCounter', 0, totalBonds, 2000);
    animateValue('treesCounter', 0, treesPlanted, 2000);
    animateValue('totalInvestment', 0, totalInvestment, 2000);
    animateValue('carbonOffset', 0, Math.round(treesPlanted * carbonOffsetPerTree), 2000);
}

function animateValue(id, start, end, duration) {
    const obj = document.getElementById(id);
    if (!obj) return;

    const range = end - start;
    const minTimer = 50;
    const stepTime = Math.abs(Math.floor(duration / range));
    const startTime = new Date().getTime();
    const endTime = startTime + duration;
    let timer;

    function run() {
        const now = new Date().getTime();
        const remaining = Math.max((endTime - now) / duration, 0);
        const value = Math.round(end - (remaining * range));
        obj.innerHTML = value.toLocaleString();
        if (value === end) {
            clearInterval(timer);
        }
    }

    timer = setInterval(run, stepTime);
    run();
}
