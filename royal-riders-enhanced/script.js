// Bike data with ML features: [normalized_price, type_score]
const bikeFeatures = {
    'Royal Enfield': [1.5, 0.8],  // price/1000, cruiser score
    'KTM Duke': [1.8, 0.9],       // sporty
    'Yamaha R15': [1.4, 0.7]      // sporty lite
};

const BIKE_NAMES = ['Royal Enfield', 'KTM Duke', 'Yamaha R15'];
const STORAGE_KEY = 'royal_riders_bookings';

// Load bookings from localStorage
function loadBookings() {
    const bookings = localStorage.getItem(STORAGE_KEY);
    return bookings ? JSON.parse(bookings) : [];
}

// Save booking to localStorage
function saveBooking(booking) {
    const bookings = loadBookings();
    bookings.push(booking);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
    updateDashboard();
}

// Update dashboard with history and recommendations
function updateDashboard() {
    const bookings = loadBookings();
    const historyEl = document.getElementById('history');
    const recEl = document.getElementById('rec-bikes');

    // History
    if (bookings.length === 0) {
        historyEl.innerHTML = '<p>No bookings yet. Make your first booking!</p>';
    } else {
        historyEl.innerHTML = '<h4>Past Bookings:</h4>' + 
            bookings.map(b => `<p>${b.name} booked ${b.bike} on ${b.date}</p>`).join('');
    }

    // ML Recommendation: Average user vector from past bookings
    if (bookings.length > 0) {
        let userVector = [0, 0];
        bookings.forEach(b => {
            const features = bikeFeatures[b.bike] || [0,0];
            userVector[0] += features[0];
            userVector[1] += features[1];
        });
        userVector[0] /= bookings.length;
        userVector[1] /= bookings.length;

        // Cosine similarity to recommend best bike
        let bestBike = null;
        let bestSim = -1;
        BIKE_NAMES.forEach(bike => {
            const feat = bikeFeatures[bike];
            const sim = cosineSimilarity(userVector, feat);
            if (sim > bestSim) {
                bestSim = sim;
                bestBike = bike;
            }
        });

        recEl.innerHTML = `
            <div class="rec-card">
                <h4>Recommended for you: ${bestBike}</h4>
                <p>Similarity score: ${(bestSim * 100).toFixed(1)}% based on your past bookings!</p>
                <button onclick="selectBike('${bestBike}')">Book Recommended</button>
            </div>
        `;
    } else {
        recEl.innerHTML = '<p>Book a few bikes to get personalized recommendations.</p>';
    }
}

// Cosine similarity for ML recommendation
function cosineSimilarity(vecA, vecB) {
    const dot = vecA[0]*vecB[0] + vecA[1]*vecB[1];
    const magA = Math.sqrt(vecA[0]**2 + vecA[1]**2);
    const magB = Math.sqrt(vecB[0]**2 + vecB[1]**2);
    return magA > 0 && magB > 0 ? dot / (magA * magB) : 0;
}

// Select bike
function selectBike(bike) {
    document.getElementById("bike").value = bike;
    window.scrollTo({top: document.querySelector('.form-box').offsetTop - 100, behavior: 'smooth'});
    
    // Dynamic price adjustment simulation (interactive ML-like demand)
    const daysDiff = calculateDaysDiff(new Date(document.getElementById('date').value));
    const priceEls = document.querySelectorAll('.price');
    priceEls.forEach(p => {
        const basePrice = parseInt(p.dataset.price);
        const adjust = daysDiff > 7 ? 0.9 : 1.1; // Discount for long, premium short
        p.textContent = `₹${Math.round(basePrice * adjust)}/day`;
        p.dataset.adjusted = Math.round(basePrice * adjust);
    });
}

// Book bike
function bookBike(e) {
    e.preventDefault();

    const name = document.getElementById("name").value;
    const phone = document.getElementById("phone").value;
    const bike = document.getElementById("bike").value;
    const date = document.getElementById("date").value;
    const priceEl = document.querySelector(`[data-bike="${bike}"] .price`);
    const price = priceEl ? priceEl.dataset.adjusted || priceEl.dataset.price : '1500';

    document.getElementById("msg").innerHTML = `✅ Booking Confirmed for ${bike} on ${date} at ₹${price}/day`;
    document.getElementById("msg").style.color = 'green';

    const booking = { name, phone, bike, date, price };
    saveBooking(booking);

    // WhatsApp
    const whatsappMsg = `Booking Details:%0AName: ${name}%0APhone: ${phone}%0ABike: ${bike}%0ADate: ${date}%0APrice: ₹${price}/day`;
    document.getElementById('whatsapp-link').href = `https://wa.me/917095362813?text=${whatsappMsg}`;

    // Show dashboard
    toggleDashboard(true);

    // Reset form
    e.target.reset();
}

// Toggle dashboard
function toggleDashboard(show = null) {
    const dash = document.getElementById('dashboard');
    if (show !== null) {
        dash.style.display = show ? 'block' : 'none';
    } else {
        dash.style.display = dash.style.display === 'none' ? 'block' : 'none';
    }
}

// Calculate days diff for dynamic pricing (interactive feature)
function calculateDaysDiff(dateStr) {
    const date = new Date(dateStr);
    const today = new Date();
    today.setHours(0,0,0,0);
    date.setHours(0,0,0,0);
    const diffTime = date - today;
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

// Init on load
document.addEventListener('DOMContentLoaded', () => {
    updateDashboard();
    document.getElementById('date').min = new Date().toISOString().split('T')[0];
    
    // Button to show dashboard
    const dashBtn = document.createElement('button');
    dashBtn.textContent = 'View Dashboard & Recommendations';
    dashBtn.onclick = () => toggleDashboard(true);
    document.querySelector('.form-box').appendChild(dashBtn);
});
