document.addEventListener('DOMContentLoaded', function() {
    fetchMarketData();
    // Update every 30 seconds
    setInterval(fetchMarketData, 30000);
});

function fetchMarketData() {
    fetch('/api/market-data')
        .then(response => response.json())
        .then(data => {
            updateStockCards(data);
            updateMarketOverview(data);
        })
        .catch(error => console.error('Error:', error));
}

function updateStockCards(data) {
    data.forEach(stock => {
        if (stock.error) return;
        
        const card = document.getElementById(`${stock.symbol.toLowerCase()}Card`);
        if (!card) return;

        const priceChange = stock.price - stock.prev_close;
        const changePercent = (priceChange / stock.prev_close * 100).toFixed(2);
        const isPositive = priceChange >= 0;

        const price = card.querySelector('.stock-price');
        const change = card.querySelector('.change');
        const range = card.querySelector('.range');
        const prev = card.querySelector('.prev');

        price.textContent = `$${stock.price.toFixed(2)}`;
        price.className = `stock-price ${isPositive ? 'positive' : 'negative'}`;

        change.textContent = `Change: ${isPositive ? '+' : ''}${priceChange.toFixed(2)} (${isPositive ? '+' : ''}${changePercent}%)`;
        change.className = `change ${isPositive ? 'positive' : 'negative'}`;

        range.textContent = `High: ${stock.high.toFixed(2)} | Low: ${stock.low.toFixed(2)}`;
        prev.textContent = `Prev: ${stock.prev_close.toFixed(2)}`;
    });
}

function updateMarketOverview(data) {
    const changes = data
        .filter(stock => !stock.error)
        .map(stock => ((stock.price - stock.prev_close) / stock.prev_close * 100));
    
    const avgChange = changes.reduce((a, b) => a + b, 0) / changes.length;
    const marketStatus = document.getElementById('market-overview');
    
    marketStatus.textContent = `Market is ${avgChange >= 0 ? 'bullish' : 'bearish'} with average ${avgChange.toFixed(2)}% ${avgChange >= 0 ? 'gain' : 'decline'}.`;
}

function createChart(ctx, label, color) {
    return new Chart(ctx, {
        type: "line",
        data: { 
            labels: [], 
            datasets: [{ 
                label, 
                data: [], 
                borderColor: color, 
                backgroundColor: color+'33', 
                fill: true, 
                tension: 0.3 
            }] 
        },
        options: { 
            responsive: true, 
            animation: false,
            plugins: {
                legend: {
                    labels: {
                        color: '#fff'
                    }
                }
            },
            scales: {
                x: {
                    ticks: { color: '#ccc' }
                }, 
                y: {
                    ticks: { color: '#ccc' }
                }
            }
        }
    });
}

// Load historical candles
async function preloadData(symbol, chart) {
    const now = Math.floor(Date.now()/1000);
    const from = now - 600; // last 10 minutes
    const url = `https://finnhub.io/api/v1/stock/candle?symbol=${symbol}&resolution=1&from=${from}&to=${now}&token=${API_KEY}`;
    try {
        const res = await fetch(url);
        if (!res.ok) {
            console.error(`Finnhub API error for ${symbol} historical data: Status ${res.status} - ${res.statusText}`);
            throw new Error(`Finnhub API error for ${symbol} historical data: Status ${res.status} - ${res.statusText}`);
        }
        const json = await res.json();
        if (json.s === "ok") {
            chart.data.labels = json.t.map(t => new Date(t*1000).toLocaleTimeString());
            chart.data.datasets[0].data = json.c;
            chart.update("none");
        } else {
            console.warn(`No historical data for ${symbol}: ${json.er || 'Unknown error. Check API key and rate limits.'}`);
        }
    } catch (error) {
        console.error(`Error preloading data for ${symbol}:`, error);
    }
}

// Fetch single stock info
async function fetchStockData(symbol) {
    try {
        const res = await fetch(`https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${API_KEY}`);
        if (!res.ok) {
            console.error(`Finnhub API error for ${symbol} quote: Status ${res.status} - ${res.statusText}`);
            throw new Error(`Finnhub API error for ${symbol} quote: Status ${res.status} - ${res.statusText}`);
        }
        return await res.json();
    } catch (error) {
        console.error(`Error fetching stock data for ${symbol}:`, error);
        return null;
    }
}

// Update stock cards
async function updateStockInfo() {
    let totalChangePercent = 0;
    let fetchedCount = 0;
    for (const symbol of symbols) {
        const data = await fetchStockData(symbol);
        if (data && data.c !== undefined) {
            const infoEl = document.getElementById(symbol.toLowerCase() + "Info");
            if (infoEl) {
                const changePercent = data.dp || 0;
                totalChangePercent += changePercent;
                fetchedCount++;
                const priceEl = infoEl.querySelector(".price");
                priceEl.textContent = `$${data.c}`;
                infoEl.querySelector("p").innerHTML = `Change: ${data.d.toFixed(2)} (${changePercent.toFixed(2)}%)<br>
                                        High: ${data.h} | Low: ${data.l} | Prev: ${data.pc}`;
                priceEl.className = "price " + (changePercent >= 0 ? "profit" : "loss");
            }
        }
    }
    const marketSummaryEl = document.getElementById("marketSummary");
    if (fetchedCount > 0) {
        const avgChange = totalChangePercent / fetchedCount;
        marketSummaryEl.textContent = avgChange >= 0 ?
            `Market is bullish with average ${avgChange.toFixed(2)}% growth.` :
            `Market is bearish with average ${avgChange.toFixed(2)}% decline.`;
    } else {
        marketSummaryEl.textContent = "Market data currently unavailable.";
    }
}

// Realtime WebSocket
const socket = new WebSocket(`wss://ws.finnhub.io?token=${API_KEY}`);
socket.addEventListener("open", () => symbols.forEach(sym => socket.send(JSON.stringify({type:"subscribe", symbol: sym}))));
socket.addEventListener("message", (event) => {
    const data = JSON.parse(event.data);
    if (data.type === "trade") {
        data.data.forEach(trade => {
            switch(trade.s) {
                case "TSLA": pushChart(tslaChart, trade.p); break;
                case "NEE": pushChart(neeChart, trade.p); break;
                case "ENPH": pushChart(enphChart, trade.p); break;
                case "FSLR": pushChart(fslrChart, trade.p); break; 
                case "BEP": pushChart(bepChart, trade.p); break;   
            }
        });
    }
});
socket.addEventListener("error", (error) => {
    console.error("WebSocket error:", error);
    addChatMessage("Bot", "Live stock price updates might be interrupted due to a WebSocket error.");
});
socket.addEventListener("close", (event) => {
    console.warn("WebSocket closed:", event);
    addChatMessage("Bot", "Live stock price updates have stopped. Please refresh the page if this persists.");
});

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

// Initialize on page load
window.addEventListener("load", () => {
    document.querySelectorAll(".stock-summary .card").forEach((card, i) => 
        setTimeout(() => card.classList.add("visible"), i*150)
    ); 
    
    // Preload data for all symbols
    preloadData("TSLA", tslaChart);
    preloadData("NEE", neeChart);
    preloadData("ENPH", enphChart);
    preloadData("FSLR", fslrChart); 
    preloadData("BEP", bepChart);   
    
    updateStockInfo();
});

setInterval(updateStockInfo, 5000);

// ---------- Chatbot ----------
const chatMessagesContainer = document.getElementById("chatMessages");
const chatInput = document.getElementById("chatInput");
const loadingIndicator = document.getElementById("loadingIndicator");
const chatContainer = document.getElementById("chatContainer");

function addChatMessage(sender, text, className = "") {
    const div = document.createElement("div");
    div.className = className;
    div.innerHTML = `<b>${sender}:</b> ${text}`;
    chatMessagesContainer.appendChild(div);
    chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
}

function handleKeyPress(event) {
    if (event.key === 'Enter') {
        sendMessage();
    }
}

function toggleChat() {
    chatContainer.classList.toggle('chat-open');
    if (chatContainer.classList.contains('chat-open')) {
        chatInput.focus();
    }
}

async function sendMessage() {
    const userMessage = chatInput.value.trim();
    if(!userMessage) return;

    addChatMessage("You", userMessage, "user-message");
    chatInput.value = "";
    loadingIndicator.style.display = "block";

    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                message: userMessage
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        addChatMessage("Bot", data.reply, "bot-message");
    } catch (error) {
        console.error("Chat error:", error);
        addChatMessage("Bot", "Sorry, I couldn't get a response. Please try again later.", "bot-message");
    } finally {
        loadingIndicator.style.display = "none";
    }
}
