const API_KEY = '7939eb0413d652737a32b764ef559a46';
const BASE_URL = 'http://api.weatherstack.com/current';

// DOM Elements
const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const weatherDisplay = document.getElementById('weather-display');
const welcomeMsg = document.getElementById('welcome-msg');
const errorMsg = document.getElementById('error-msg');
const loader = document.getElementById('loader');
const logoutBtn = document.getElementById('logout-btn');
const mapContainer = document.getElementById('map-container');
const mapIframe = document.getElementById('map-iframe');
const suggestionsList = document.getElementById('suggestions');
const searchStatus = document.getElementById('search-status');
const bgAudio = document.getElementById('bg-audio');
const musicToggle = document.getElementById('music-toggle');

// Music Control
if (musicToggle && bgAudio) {
    musicToggle.addEventListener('click', () => {
        if (bgAudio.paused) {
            bgAudio.play().catch(e => console.error("Audio play blocked", e));
            musicToggle.textContent = '⏸️';
            musicToggle.classList.add('playing');
        } else {
            bgAudio.pause();
            musicToggle.textContent = '🎵';
            musicToggle.classList.remove('playing');
        }
    });
}

let debounceTimer;

/**
 * Fetch city suggestions from Nominatim API (OpenStreetMap)
 * Nominatim provides free geocoding and autocomplete-like suggestions
 */
async function fetchSuggestions(query) {
    if (query.length < 2) {
        suggestionsList.style.display = 'none';
        return;
    }

    try {
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&addressdetails=1&limit=5`);
        const data = await response.json();

        if (data && data.length > 0) {
            showSuggestions(data);
        } else {
            suggestionsList.style.display = 'none';
        }
    } catch (error) {
        console.error('Autocomplete error:', error);
    }
}

function showSuggestions(results) {
    suggestionsList.innerHTML = '';
    results.forEach(result => {
        const div = document.createElement('div');
        div.className = 'suggestion-item';

        // Extract city/town name from address
        const name = result.address.city || result.address.town || result.address.village || result.display_name.split(',')[0];
        const country = result.address.country;

        div.textContent = `${name}, ${country}`;
        div.addEventListener('click', () => {
            cityInput.value = name;
            suggestionsList.style.display = 'none';
            fetchWeather(name);
        });
        suggestionsList.appendChild(div);
    });
    suggestionsList.style.display = 'block';
}

// Data Elements
const cityName = document.getElementById('city-name');
const countryName = document.getElementById('country-name');
const localTime = document.getElementById('local-time');
const tempValue = document.getElementById('temp-value');
const weatherDesc = document.getElementById('weather-desc');
const humidityValue = document.getElementById('humidity-value');
const windValue = document.getElementById('wind-value');
const feelsLikeValue = document.getElementById('feels-like-value');

/**
 * Fetch weather data from Weatherstack API
 * @param {string} city 
 */
async function fetchWeather(city) {
    if (!city.trim()) return;

    // Reset UI state
    errorMsg.style.display = 'none';
    weatherDisplay.classList.remove('active');
    mapContainer.classList.remove('active');
    welcomeMsg.style.display = 'none';
    loader.style.display = 'block';

    // Show searching name
    searchStatus.textContent = `Searching for "${city}"...`;
    searchStatus.style.display = 'block';

    try {
        const response = await fetch(`${BASE_URL}?access_key=${API_KEY}&query=${encodeURIComponent(city)}`);
        const data = await response.json();

        loader.style.display = 'none';
        searchStatus.style.display = 'none';

        if (data.error) {
            showError(data.error.info || 'City not found. Please try again.');
            return;
        }

        if (!data.current) {
            showError('Invalid response from server. Please try again.');
            return;
        }

        updateUI(data);
    } catch (error) {
        loader.style.display = 'none';
        showError('Network error. Please check your connection.');
        console.error('Fetch error:', error);
    }
}

/**
 * Update the UI with fetched weather data
 * @param {Object} data 
 */
function updateUI(data) {
    const { location, current } = data;

    cityName.textContent = location.name;
    countryName.textContent = location.country;
    localTime.textContent = location.localtime;
    tempValue.textContent = current.temperature;
    weatherDesc.textContent = current.weather_descriptions[0];
    humidityValue.textContent = `${current.humidity}%`;
    windValue.textContent = `${current.wind_speed} km/h`;
    feelsLikeValue.textContent = `${current.feelslike}°C`;

    // Update Map
    const mapUrl = `https://maps.google.com/maps?q=${encodeURIComponent(location.name + ',' + location.country)}&t=&z=13&ie=UTF8&iwloc=&output=embed`;
    mapIframe.src = mapUrl;
    mapContainer.classList.add('active');

    weatherDisplay.classList.add('active');
}

/**
 * Show error message
 * @param {string} message 
 */
function showError(message) {
    searchStatus.style.display = 'none';
    errorMsg.textContent = message;
    errorMsg.style.display = 'block';
    welcomeMsg.style.display = 'block';
}

// Event Listeners
searchBtn.addEventListener('click', () => {
    fetchWeather(cityInput.value);
});

cityInput.addEventListener('input', (e) => {
    clearTimeout(debounceTimer);
    const query = e.target.value.trim();
    debounceTimer = setTimeout(() => fetchSuggestions(query), 500);
});

cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        suggestionsList.style.display = 'none';
        fetchWeather(cityInput.value);
    }
});

// Close suggestions when clicking outside
window.addEventListener('click', (e) => {
    if (e.target !== cityInput && e.target !== suggestionsList) {
        suggestionsList.style.display = 'none';
    }
});

// Logout Listener
if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('isAuthenticated');
        window.location.href = 'login.html';
    });
}
