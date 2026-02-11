const apiKey = "5f472b7acba333cd8a035ea85a0d4d4c";

const cityInput = document.getElementById("cityInput");
const suggestionsBox = document.getElementById("suggestions");
const locationBtn = document.getElementById("locationBtn");
const themeToggle = document.getElementById("themeToggle");
let debounceTimer;

// Get user's location on load
locationBtn.addEventListener("click", getUserLocation);

function getUserLocation() {
    if (navigator.geolocation) {
        locationBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
        navigator.geolocation.getCurrentPosition(
            (position) => {
                getWeatherByCoords(position.coords.latitude, position.coords.longitude);
                locationBtn.innerHTML = '<i class="fas fa-location-crosshairs"></i>';
            },
            (error) => {
                document.getElementById("errorMessage").innerText = "Unable to get your location";
                locationBtn.innerHTML = '<i class="fas fa-location-crosshairs"></i>';
            }
        );
    }
}

// Theme toggle
themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("dark");
    const icon = themeToggle.querySelector("i");
    icon.classList.toggle("fa-moon");
    icon.classList.toggle("fa-sun");
});

// City input autocomplete
cityInput.addEventListener("input", (e) => {
    clearTimeout(debounceTimer);
    const query = e.target.value.trim();
    
    if(query.length < 2) {
        suggestionsBox.classList.remove("show");
        return;
    }
    
    debounceTimer = setTimeout(() => getCitySuggestions(query), 300);
});

cityInput.addEventListener("keypress", (e) => {
    if(e.key === "Enter" && cityInput.value.trim()) {
        getWeather(cityInput.value.trim());
        suggestionsBox.classList.remove("show");
    }
});

async function getCitySuggestions(query) {
    try {
        const response = await fetch(
            `https://api.openweathermap.org/geo/1.0/direct?q=${query}&limit=5&appid=${apiKey}`
        );
        const data = await response.json();
        
        if(data.length > 0) {
            displaySuggestions(data);
        } else {
            suggestionsBox.classList.remove("show");
        }
    } catch (error) {
        console.error("Error fetching suggestions:", error);
    }
}

function displaySuggestions(cities) {
    suggestionsBox.innerHTML = cities.map(city => 
        `<div class="suggestion-item" onclick="selectCity('${city.name}', ${city.lat}, ${city.lon})">
            <i class="fas fa-map-marker-alt"></i>
            ${city.name}${city.state ? ', ' + city.state : ''}, ${city.country}
        </div>`
    ).join('');
    suggestionsBox.classList.add("show");
}

function selectCity(cityName, lat, lon) {
    cityInput.value = cityName;
    suggestionsBox.classList.remove("show");
    getWeatherByCoords(lat, lon);
}

document.addEventListener("click", (e) => {
    if(!e.target.closest(".search-box") && !e.target.closest(".suggestions")) {
        suggestionsBox.classList.remove("show");
    }
});

async function getWeather(city) {
    try {
        const response = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=metric`
        );
        if (!response.ok) throw new Error("City not found");
        const data = await response.json();
        getWeatherByCoords(data.coord.lat, data.coord.lon);
    } catch (error) {
        document.getElementById("errorMessage").innerText = error.message;
    }
}

async function getWeatherByCoords(lat, lon) {
    const weatherCard = document.getElementById("weatherCard");
    weatherCard.classList.remove("show");
    
    try {
        const [currentWeather, forecast] = await Promise.all([
            fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`).then(r => r.json()),
            fetch(`https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`).then(r => r.json())
        ]);

        displayCurrentWeather(currentWeather);
        displayForecast(forecast);
        updateBackground(currentWeather.weather[0].main);
        
        document.getElementById("errorMessage").innerText = "";
        weatherCard.classList.add("show");
    } catch (error) {
        document.getElementById("errorMessage").innerText = "Unable to fetch weather data";
    }
}

function displayCurrentWeather(data) {
    const weatherIcons = {
        Clear: '<i class="fas fa-sun"></i>',
        Clouds: '<i class="fas fa-cloud"></i>',
        Rain: '<i class="fas fa-cloud-showers-heavy"></i>',
        Drizzle: '<i class="fas fa-cloud-rain"></i>',
        Thunderstorm: '<i class="fas fa-cloud-bolt"></i>',
        Snow: '<i class="fas fa-snowflake"></i>',
        Mist: '<i class="fas fa-smog"></i>',
        Smoke: '<i class="fas fa-smog"></i>',
        Haze: '<i class="fas fa-smog"></i>',
        Fog: '<i class="fas fa-smog"></i>'
    };

    document.getElementById("weatherIcon").innerHTML = weatherIcons[data.weather[0].main] || '<i class="fas fa-cloud-sun"></i>';
    document.getElementById("cityName").innerText = `${data.name}, ${data.sys.country}`;
    document.getElementById("temperature").innerText = `${Math.round(data.main.temp)}°`;
    document.getElementById("feelsLike").innerText = `Feels like ${Math.round(data.main.feels_like)}°`;
    document.getElementById("description").innerText = data.weather[0].description;
    document.getElementById("dateTime").innerText = new Date().toLocaleDateString('en-US', { 
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
    });
    
    document.getElementById("feelsLikeValue").innerText = `${Math.round(data.main.feels_like)}°C`;
    document.getElementById("humidity").innerText = `${data.main.humidity}%`;
    document.getElementById("wind").innerText = `${data.wind.speed} m/s`;
    document.getElementById("pressure").innerText = `${data.main.pressure} hPa`;
    document.getElementById("visibility").innerText = `${(data.visibility / 1000).toFixed(1)} km`;
    document.getElementById("uvIndex").innerText = "N/A";
    
    document.getElementById("sunrise").innerText = new Date(data.sys.sunrise * 1000).toLocaleTimeString('en-US', { 
        hour: '2-digit', minute: '2-digit' 
    });
    document.getElementById("sunset").innerText = new Date(data.sys.sunset * 1000).toLocaleTimeString('en-US', { 
        hour: '2-digit', minute: '2-digit' 
    });
}

function displayForecast(data) {
    const dailyData = data.list.filter((item, index) => index % 8 === 0).slice(0, 5);
    
    const weatherIcons = {
        Clear: '<i class="fas fa-sun"></i>',
        Clouds: '<i class="fas fa-cloud"></i>',
        Rain: '<i class="fas fa-cloud-showers-heavy"></i>',
        Drizzle: '<i class="fas fa-cloud-rain"></i>',
        Thunderstorm: '<i class="fas fa-cloud-bolt"></i>',
        Snow: '<i class="fas fa-snowflake"></i>',
        Mist: '<i class="fas fa-smog"></i>'
    };
    
    document.getElementById("forecast").innerHTML = dailyData.map(day => `
        <div class="forecast-card">
            <div class="forecast-day">${new Date(day.dt * 1000).toLocaleDateString('en-US', { weekday: 'short' })}</div>
            <div class="forecast-icon">${weatherIcons[day.weather[0].main] || '<i class="fas fa-cloud-sun"></i>'}</div>
            <div class="forecast-temp">${Math.round(day.main.temp)}°C</div>
        </div>
    `).join('');
}

function updateBackground(weather) {
    document.body.className = '';
    const weatherClass = weather.toLowerCase();
    if(['clear', 'clouds', 'rain', 'snow'].includes(weatherClass)) {
        document.body.classList.add(weatherClass);
    }
}
