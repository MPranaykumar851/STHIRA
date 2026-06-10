document.addEventListener('DOMContentLoaded', function() {
    fetchNews();
    initializeImpactChart();
});

function fetchNews() {
    fetch('/api/news')
        .then(response => response.json())
        .then(data => {
            if (data && data.length > 0) {
                // Update featured news
                const featuredNews = document.getElementById('featured-news');
                const featured = data[0];
                featuredNews.innerHTML = `
                    <div class="featured-article">
                        <img src="${featured.image}" alt="${featured.title}" onerror="this.src='static/default-news.jpg'">
                        <div class="featured-content">
                            <h4>${featured.title}</h4>
                            <p>${featured.description}</p>
                            <a href="${featured.url}" target="_blank" class="read-more">Read Full Story</a>
                        </div>
                    </div>
                `;

                // Update news feed with remaining articles
                const newsContainer = document.getElementById('news-container');
                const remainingNews = data.slice(1);
                newsContainer.innerHTML = remainingNews.map(article => `
                    <div class="news-item">
                        <img src="${article.image}" alt="${article.title}" onerror="this.src='static/default-news.jpg'">
                        <div class="news-content">
                            <h4>${article.title}</h4>
                            <p>${article.description}</p>
                            <a href="${article.url}" target="_blank" class="read-more">Read More</a>
                        </div>
                    </div>
                `).join('');

                // Update ESG highlights
                updateESGHighlights(data);
            }
        })
        .catch(error => {
            console.error('Error fetching news:', error);
            document.getElementById('news-container').innerHTML = 'Error loading news.';
        });
}

function updateESGHighlights(newsData) {
    const esgHighlights = document.getElementById('esg-highlights');
    const esgNews = newsData.filter(article => 
        article.title.toLowerCase().includes('esg') || 
        article.title.toLowerCase().includes('sustainable') ||
        article.title.toLowerCase().includes('green bond')
    );

    if (esgNews.length > 0) {
        esgHighlights.innerHTML = esgNews.map(article => `
            <div class="news-item">
                <h4>${article.title}</h4>
                <a href="${article.url}" target="_blank" class="read-more">Read More</a>
            </div>
        `).join('');
    } else {
        esgHighlights.innerHTML = '<p>No ESG highlights available at the moment.</p>';
    }

    // Update impact overview
    updateImpactOverview();
}

function updateImpactOverview() {
    const impactOverview = document.getElementById('impact-overview');
    impactOverview.innerHTML = `
        <div class="impact-stats">
            <div class="impact-stat">
                <span class="stat-value">+23%</span>
                <span class="stat-label">Green Bond Growth</span>
            </div>
            <div class="impact-stat">
                <span class="stat-value">$856M</span>
                <span class="stat-label">New Issuances</span>
            </div>
        </div>
    `;
}

function initializeImpactChart() {
    const ctx = document.getElementById('impactChart').getContext('2d');
    
    const data = {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        datasets: [{
            label: 'Green Bond Market Growth',
            data: [30, 45, 60, 75, 85, 100],
            borderColor: '#23a75c',
            backgroundColor: 'rgba(35, 167, 92, 0.1)',
            fill: true,
            tension: 0.4
        }]
    };

    new Chart(ctx, {
        type: 'line',
        data: data,
        options: {
            responsive: true,
            plugins: {
                legend: {
                    labels: {
                        color: '#ffffff'
                    }
                }
            },
        scales: {
            y: {
                ticks: { color: '#ffffff' },
                grid: { color: 'rgba(255, 255, 255, 0.1)' }
            },
            x: {
                ticks: { color: '#ffffff' },
                grid: { color: 'rgba(255, 255, 255, 0.1)' }
            }
        }
    }
    });
}
