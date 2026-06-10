const API_KEY = "d24b0m9r01qmb591f49gd24b0m9r01qmb591f4a0";
const symbols = ["TSLA", "NEE", "ENPH", "ICLN"];

// Create charts for each symbol
const charts = {
    TSLA: createChart(document.getElementById("tslaChart"), "TSLA", "lime"),
    NEE: createChart(document.getElementById("neeChart"), "NEE", "yellow"),
    ENPH: createChart(document.getElementById("enphChart"), "ENPH", "aqua"),
    ICLN: createChart(document.getElementById("iclnChart"), "ICLN", "orange")
};

document.addEventListener('DOMContentLoaded', function() {
    // Animate cards
    document.querySelectorAll(".card").forEach((card, i) => 
        setTimeout(() => card.classList.add("visible"), i * 300)
    );

    // Load initial data
    symbols.forEach(symbol => {
        if (charts[symbol]) {
            preloadData(symbol, charts[symbol]);
        }
    });
    
    // Start data fetching
    fetchMarketData();
    setInterval(fetchMarketData, 5000);
    
    // Initialize WebSocket
    initializeWebSocket();
});

function createChart(ctx, label, color) {
    return new Chart(ctx, {
        type: "line",
        data: {
            labels: [],
            datasets: [{
                label,
                data: [],
                borderColor: color,
                backgroundColor: color + '33',
                fill: true,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            animation: false,
            scales: {
                y: {
                    ticks: { color: '#120808ff' }
                },
                x: {
                    ticks: { color: '#060404ff' }
                }
            },
            plugins: {
                legend: {
                    labels: { color: '#070505ff' }
                }
            }
        }
    });
}

async function preloadData(symbol, chart) {
    const now = Math.floor(Date.now() / 1000);
    const from = now - 600; // last 10 minutes
    const url = `https://finnhub.io/api/v1/stock/candle?symbol=${symbol}&resolution=1&from=${from}&to=${now}&token=${API_KEY}`;
    try {
        const res = await fetch(url);
        const json = await res.json();
        if (json.s === "ok") {
            chart.data.labels = json.t.map(t => new Date(t * 1000).toLocaleTimeString());
            chart.data.datasets[0].data = json.c;
            chart.update("none");
        }
    } catch (error) {
        console.error(`Error loading data for ${symbol}:`, error);
    }
}

function fetchMarketData() {
    fetch('/api/market-data')
        .then(res => res.json())
        .then(updateUI)
        .catch(error => console.error('Error fetching market data:', error));
}

function pushChart(chart, price) {
    const time = new Date().toLocaleTimeString();
    chart.data.labels.push(time);
    chart.data.datasets[0].data.push(price);
    if (chart.data.labels.length > 20) {
        chart.data.labels.shift();
        chart.data.datasets[0].data.shift();
    }
    chart.update("none");
}

function initializeWebSocket() {
    const socket = new WebSocket(`wss://ws.finnhub.io?token=${API_KEY}`);

    socket.addEventListener("open", () => {
        symbols.forEach(sym => socket.send(JSON.stringify({
            type: "subscribe",
            symbol: sym
        })));
    });

    socket.addEventListener("message", (event) => {
        const data = JSON.parse(event.data);
        if (data.type === "trade") {
            data.data.forEach(trade => {
                const chart = charts[trade.s];
                if (chart) {
                    pushChart(chart, trade.p);
                }
            });
        }
    });

    socket.addEventListener("error", (error) => {
        console.error("WebSocket error:", error);
    });

    return socket;
}

function updateUI(marketData) {
    let totalChangePercent = 0;
    let validStocks = 0;

    marketData.forEach(stock => {
        if (!stock.error) {
            const symbol = stock.symbol;
            const infoEl = document.getElementById(symbol.toLowerCase() + "Info");
            if (!infoEl) return;

            const priceChange = stock.price - stock.prev_close;
            const changePercent = (priceChange / stock.prev_close) * 100;
            
            totalChangePercent += changePercent;
            validStocks++;

            const priceEl = infoEl.querySelector(".price");
            priceEl.textContent = `$${stock.price.toFixed(2)}`;
            infoEl.querySelector("p").innerHTML = `Change: ${priceChange.toFixed(2)} (${changePercent.toFixed(2)}%)<br>
                High: ${stock.high} | Low: ${stock.low}`;
            priceEl.className = "price " + (changePercent >= 0 ? "profit" : "loss");

            // Update chart
            if (charts[symbol]) {
                pushChart(charts[symbol], stock.price);
            }
        }
    });

    // Update market summary
    if (validStocks > 0) {
        const avgChange = totalChangePercent / validStocks;
        document.getElementById("marketSummary").textContent =
            avgChange >= 0 ?
            `Market is bullish with average ${avgChange.toFixed(2)}% growth.` :
            `Market is bearish with average ${Math.abs(avgChange).toFixed(2)}% decline.`;
    }
}
function updateMarketDisplay(data) {
    const marketOverview = document.getElementById('market-overview');
    const marketDetails = document.getElementById('market-details');
    const greenBonds = document.getElementById('green-bonds');
    const bondDetails = document.getElementById('bond-details');
    
    // Update market overview
    marketOverview.innerHTML = `
        <div class="market-stat">
            <p>Green Bond Index: <span class="${data.indexChange >= 0 ? 'up' : 'down'}">${data.indexChange}%</span></p>
            <p>Total Market Cap: $${data.marketCap}B</p>
            <p>24h Volume: $${data.volume}B</p>
        </div>
    `;
    
    // Update other sections with actual data
    greenBonds.innerHTML = data.activeGreenBonds.map(bond => `
        <div class="bond-list">
            <p>${bond.name} <span class="${bond.change >= 0 ? 'up' : 'down'}">${bond.change}%</span></p>
            <p>Yield: ${bond.yield}%</p>
        </div>
    `).join('');
}

function fetchGreenBondNews() {
    fetch('/api/green-bond-news')
        .then(res => res.json())
        .then(data => {
            const newsFeed = document.getElementById('news-feed');
            const newsAnalysis = document.getElementById('news-analysis');
            
            newsFeed.innerHTML = data.news.map(item => `
                <div class="news-item">
                    <div class="timestamp">${new Date(item.timestamp).toLocaleTimeString()}</div>
                    <div class="title">${item.title}</div>
                    <div class="impact">${item.impact}</div>
                </div>
            `).join('');
            
            newsAnalysis.innerHTML = `
                <div class="analysis-content">
                    <p>Market Sentiment: ${data.sentiment}</p>
                    <p>Trend Direction: ${data.trend}</p>
                    <p>Key Factors:</p>
                    <ul>
                        ${data.factors.map(factor => `<li>${factor}</li>`).join('')}
                    </ul>
                </div>
            `;
        })
        .catch(err => {
            console.error('Error loading news:', err);
            document.getElementById('news-feed').innerHTML = "Error loading news data.";
        });
}

function initializeChart(data) {
    const ctx = document.getElementById('market-chart').getContext('2d');
    
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.timeline.labels,
            datasets: [{
                label: 'Green Bond Market Index',
                data: data.timeline.values,
                borderColor: '#23a75c',
                backgroundColor: 'rgba(35, 167, 92, 0.1)',
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    labels: {
                        color: '#0d0b0bff'
                    }
                }
            },
            scales: {
                y: {
                    ticks: { color: '#010101ff' },
                    grid: { color: 'rgba(255, 255, 255, 0.1)' }
                },
                x: {
                    ticks: { color: '#080303ff' },
                    grid: { color: 'rgba(255, 255, 255, 0.1)' }
                }
            }
        }
    });
}

// Initialize WebSocket for real-time updates
let ws;

function initializeWebSocket() {
    try {
        ws = new WebSocket('wss://your-websocket-server/green-bonds');
        
        ws.onmessage = function(event) {
            const data = JSON.parse(event.data);
            updateMarketDisplay(data);
        };
        
        ws.onerror = function(error) {
            console.error('WebSocket error:', error);
        };

        ws.onclose = function() {
            setTimeout(initializeWebSocket, 5000); // Reconnect after 5 seconds
        };
    } catch (error) {
        console.error('WebSocket initialization failed:', error);
        setTimeout(initializeWebSocket, 5000);
    }
}
