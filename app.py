from flask import Flask, render_template, jsonify, request
from flask_cors import CORS
import requests
import os

app = Flask(__name__, static_folder='static', template_folder='templates')
CORS(app)  # Allow requests from other origins (e.g., localhost:3000)

# --- API Keys Configuration ---
FINNHUB_API_KEY = os.environ.get('FINNHUB_API_KEY', 'd24b0m9r01qmb591f49gd24b0m9r01qmb591f4a0')
NEWSAPI_KEY = os.environ.get('NEWSAPI_KEY', '9ff7affb0a9f49c9bb804a608bafadc1')
FMP_API_KEY = os.environ.get('FMP_API_KEY', 'NGJxHQyu6fcUOJ6l9NfZaNjcU6LxJCmQ')
GEMINI_API_KEY = os.environ.get('GEMINI_API_KEY', 'YOUR_GEMINI_API_KEY')


# --- Frontend Routes ---
@app.route('/')
def index():
    return render_template('index.html')

@app.route('/markets')
def markets():
    return render_template('markets.html')

@app.route('/news')
def news():
    return render_template('news.html')

@app.route('/education')
def education():
    return render_template('education.html')
@app.route('/esg')
def esg():
    return render_template('esg.html')

@app.route('/resources')
def resources():
    return render_template('resources.html')

@app.route('/simulator')
def simulator():
    return render_template('simulator.html')

@app.route('/about')
def about():
    return render_template('about.html')


@app.route('/chat')
def chat():
    return render_template('chat.html')

@app.route('/chat', methods=['POST'])
def chat_post():
    return gemini_chat()


@app.route('/greenbond')
def greenbond():
    return render_template('greenbond.html')

@app.route('/verification')
def verification():
    return render_template('verification.html')


# --- Backend API Routes ---
@app.route('/api/market-data')
def get_market_data():
    symbols = ['TSLA', 'NEE', 'ENPH', 'ICLN']
    market_data = []
    for symbol in symbols:
        fmp_url = f"https://financialmodelingprep.com/api/v3/quote/{symbol}?apikey={FMP_API_KEY}"
        try:
            response = requests.get(fmp_url)
            response.raise_for_status()
            data = response.json()
            if data and isinstance(data, list):
                stock = data[0]
                market_data.append({
                    'symbol': stock.get('symbol'),
                    'price': stock.get('price'),
                    'open': stock.get('open'),
                    'high': stock.get('dayHigh'),
                    'low': stock.get('dayLow'),
                    'prev_close': stock.get('previousClose')
                })
            else:
                market_data.append({'symbol': symbol, 'error': 'No data'})
        except Exception as e:
            print(f"Error fetching data for {symbol}: {e}")
            market_data.append({'symbol': symbol, 'error': 'Unavailable'})
    return jsonify(market_data)

@app.route('/api/news')
def get_news():
    url = f"https://newsapi.org/v2/everything?q=green%20finance&language=en&pageSize=5&sortBy=publishedAt&apiKey={NEWSAPI_KEY}"
    try:
        response = requests.get(url)
        response.raise_for_status()
        data = response.json()
        articles = [
            {
                'title': a.get('title'),
                'url': a.get('url'),
                'image': a.get('urlToImage', 'static/default-news.jpg'),
                'description': a.get('description', '')
            }
            for a in data.get('articles', [])[:5]
        ]
        return jsonify(articles)
    except Exception as e:
        print(f"Error fetching news: {e}")
        return jsonify({'error': 'Could not fetch news'}), 500

@app.route('/api/green-data')
def get_green_data():
    url = "http://api.worldbank.org/v2/country/all/indicator/EN.ATM.CO2E.KT?format=json&date=2020&per_page=20"
    try:
        response = requests.get(url)
        response.raise_for_status()
        data = response.json()

        result = []
        if len(data) > 1:
            for item in data[1]:
                if item.get('value') is not None:
                    result.append({
                        'country': item['country']['value'],
                        'value': item['value'],
                        'year': item['date']
                    })
        return jsonify(result)
    except Exception as e:
        print(f"Error fetching World Bank data: {e}")
        return jsonify({'error': 'Could not fetch green data'}), 500

@app.route('/api/gemini-chat', methods=['POST'])
def gemini_chat():
    user_message = request.json.get('message', '')
    if not user_message:
        return jsonify({'reply': "Please enter a message."})
    try:
        url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent"
        headers = {"Content-Type": "application/json"}
        payload = {
            "contents": [{"parts": [{"text": user_message}]}]
        }
        params = {"key": GEMINI_API_KEY}
        print("Sending to Gemini:", payload)
        response = requests.post(url, headers=headers, params=params, json=payload)
        print("Gemini API status:", response.status_code)
        print("Gemini API response:", response.text)
        response.raise_for_status()
        data = response.json()
        reply = data['candidates'][0]['content']['parts'][0]['text']
        return jsonify({'reply': reply})
    except Exception as e:
        print("Gemini API error:", e)
        return jsonify({'reply': f"Sorry, I couldn't get a response. Error: {e}"}), 500


if __name__ == '__main__':
    app.run(debug=True)