const EARTH_RADIUS = 6371
const canvas = document.getElementById('tspCanvas');
const ctx = canvas.getContext('2d');
const nodeRadius = 5;
const cities = [];

function toRad(degrees) {
    return degrees * (Math.PI / 180);
}

function haversineDistance(p1, p2) {
    const lat1 = toRad(p1.lat);
    const lon1 = toRad(p1.lon);
    const lat2 = toRad(p2.lat);
    const lon2 = toRad(p2.lon);

    const dLat = lat2 - lat1;
    const dLon = lon2 - lon1;

    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1) * Math.cos(lat2) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    
    return EARTH_RADIUS * c;
}

function mapToCanvas(lat, lon) {
    const x = ((lon + 180) / 360) * canvas.width;
    const y = ((90 - lat) / 180) * canvas.height;
    
    return { x, y };
}

function getTourNames(tour) {
    return tour.map(index => cities[index].name).join(' → ');
}

function addCity() {
    const name = document.getElementById('cityName').value.trim();
    const lat = parseFloat(document.getElementById('coordLat').value);
    const lon = parseFloat(document.getElementById('coordLon').value);

    if (name && !isNaN(lat) && !isNaN(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
        
        const { x, y } = mapToCanvas(lat, lon);

        cities.push({ name, lat, lon, x: x, y: y, id: cities.length });
        
        document.getElementById('cityList').innerHTML += `<li>${name} (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)</li>`;
        document.getElementById('cityName').value = '';
        document.getElementById('coordLat').value = '';
        document.getElementById('coordLon').value = '';
        
        drawCities();
        
        if (cities.length >= 3) {
            runTSP();
        }

    } else {
        alert("Please enter a valid name and coordinates (Lat: -90 to +90, Lon: -180 to +180).");
    }
}

function clearCities() {
    cities.length = 0;
    document.getElementById('cityList').innerHTML = '';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    document.getElementById('nnDistance').textContent = '--';
    
    document.getElementById('nnSequence')?.remove();
}

function calculateTourDistance(tour) {
    let distance = 0;
    for (let i = 0; i < tour.length - 1; i++) {
        distance += haversineDistance(cities[tour[i]], cities[tour[i + 1]]); 
    }
    return distance;
}

function nearestNeighbor(startIndex = 0) {
    if (cities.length < 2) return { tour: [], distance: 0 };
    
    let tour = [];
    let visited = new Array(cities.length).fill(false);
    let currentCityIndex = startIndex;
    let totalDistance = 0;

    tour.push(currentCityIndex);
    visited[currentCityIndex] = true;

    while (tour.length < cities.length) {
        let nearestIndex = -1;
        let minDistance = Infinity;

        for (let nextIndex = 0; nextIndex < cities.length; nextIndex++) {
            if (!visited[nextIndex]) {
                const distance = haversineDistance(cities[currentCityIndex], cities[nextIndex]); 
                if (distance < minDistance) {
                    minDistance = distance;
                    nearestIndex = nextIndex;
                }
            }
        }

        if (nearestIndex !== -1) {
            tour.push(nearestIndex);
            visited[nearestIndex] = true;
            totalDistance += minDistance;
            currentCityIndex = nearestIndex;
        }
    }

    totalDistance += haversineDistance(cities[tour[tour.length - 1]], cities[0]);
    tour.push(tour[0]);
    
    return { tour, distance: totalDistance };
}

function drawArrow(ctx, x1, y1, x2, y2, color) {
    const headLen = 8;
    const angle = Math.atan2(y2 - y1, x2 - x1);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2; 

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function drawCities() {
    ctx.fillStyle = '#333';
    cities.forEach(city => {
        ctx.beginPath();
        ctx.arc(city.x, city.y, nodeRadius, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillText(city.name, city.x + 8, city.y + 3);
    });
}

function drawTour(tour, color) {
    
    ctx.save(); 
    ctx.setLineDash([]); 

    for (let i = 0; i < tour.length - 1; i++) {
        const p1 = cities[tour[i]];
        const p2 = cities[tour[i + 1]];
        
        drawArrow(ctx, p1.x, p1.y, p2.x, p2.y, color);
    }

    ctx.restore(); 
}

function runTSP() {
    if (cities.length < 3) return;

    const nnResult = nearestNeighbor(0);
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawTour(nnResult.tour, '#007bff'); 
    
    drawCities(); 

    const nnTourSequence = getTourNames(nnResult.tour);

    document.getElementById('nnDistance').textContent = `${nnResult.distance.toFixed(2)} km`;
    
    let resultsPanel = document.getElementById('results-panel');
    
    document.getElementById('nnSequence')?.remove();

    let nnP = document.createElement('p');
    nnP.id = 'nnSequence';
    nnP.style.marginTop = '15px'; 
    nnP.innerHTML = `<span style="color:#007bff; font-weight:bold;">Route Sequence:</span> ${nnTourSequence}`;
    resultsPanel.appendChild(nnP);
}

drawCities();
