fetch('/api/green-data')
    .then(res => res.json())
    .then(data => {
        const container = document.getElementById('green-data');
        container.innerHTML = '';
        data.forEach(item => {
            const p = document.createElement('p');
            p.innerText = `${item.country} (${item.date}): ${item.value} kt`;
            container.appendChild(p);
        });
    })
    .catch(err => {
        document.getElementById('green-data').innerText = "Error fetching green data.";
    });
