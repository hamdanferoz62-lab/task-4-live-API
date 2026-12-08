const STORAGE_KEY = "task4_last_3_searches";

const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const recentSearchesEl = document.getElementById("recent-searches");
const loadingSpinner = document.getElementById("loading-spinner");
const errorMessageEl = document.getElementById("error-message");
const weatherCard = document.getElementById("weather-card");

const cityOutput = document.getElementById("city-output");
const conditionOutput = document.getElementById("condition-output");
const tempOutput = document.getElementById("temp-output");
const humidityOutput = document.getElementById("humidity-output");
const windOutput = document.getElementById("wind-output");

function getConditionText(code) {
  if (code === 0) return "Clear sky";
  if ([1, 2, 3].includes(code)) return "Partly cloudy";
  if ([45, 48].includes(code)) return "Fog";
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return "Rain";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "Snow";
  if ([95, 96, 99].includes(code)) return "Thunderstorm";
  return "Weather update";
}

function getLastThreeSearches() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed.slice(0, 3) : [];
  } catch {
    return [];
  }
}

function saveToLocalStorage(city) {
  const cleanCity = city.trim();
  if (!cleanCity) return;

  const filtered = getLastThreeSearches().filter(
    (item) => item.toLowerCase() !== cleanCity.toLowerCase()
  );
  const updated = [cleanCity, ...filtered].slice(0, 3);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  renderRecentSearches();
}

function renderRecentSearches() {
  const searches = getLastThreeSearches();
  recentSearchesEl.innerHTML = "";

  if (searches.length === 0) {
    recentSearchesEl.textContent = "Last 3 searches: None";
    return;
  }

  const label = document.createElement("span");
  label.textContent = "Last 3:";
  recentSearchesEl.appendChild(label);

  searches.forEach((city) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "recent-btn";
    btn.textContent = city;
    btn.addEventListener("click", () => {
      cityInput.value = city;
      getWeatherData(city);
    });
    recentSearchesEl.appendChild(btn);
  });
}

function showSpinner(show) {
  loadingSpinner.classList.toggle("show", show);
}

function showError(msg) {
  errorMessageEl.textContent = msg;
  errorMessageEl.classList.add("show");
  weatherCard.classList.remove("show");
}

function hideError() {
  errorMessageEl.textContent = "";
  errorMessageEl.classList.remove("show");
}

async function getWeatherData(city) {
  const query = city.trim();
  if (!query) {
    showError("Please enter a city name.");
    return;
  }

  hideError();
  weatherCard.classList.remove("show");
  showSpinner(true);

  try {
    const geoResponse = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1`
    );
    if (!geoResponse.ok) {
      throw new Error("Failed to fetch location data.");
    }

    const geoData = await geoResponse.json();
    if (!geoData.results || geoData.results.length === 0) {
      throw new Error("City not found");
    }

    const { latitude, longitude, name, country } = geoData.results[0];

    const weatherResponse = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code`
    );
    if (!weatherResponse.ok) {
      throw new Error("Failed to fetch weather data.");
    }

    const weatherData = await weatherResponse.json();
    const current = weatherData.current;

    if (!current) {
      throw new Error("No weather data available.");
    }

    cityOutput.textContent = country ? `${name}, ${country}` : name;
    conditionOutput.textContent = getConditionText(current.weather_code);
    tempOutput.textContent = `${current.temperature_2m}°C`;
    humidityOutput.textContent = `${current.relative_humidity_2m}%`;
    windOutput.textContent = `${current.wind_speed_10m} km/h`;

    void weatherCard.offsetWidth;
    weatherCard.classList.add("show");

    saveToLocalStorage(name);
  } catch (error) {
    showError(error.message || "Request failed. Please try again.");
  } finally {
    showSpinner(false);
  }
}

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  getWeatherData(cityInput.value);
});

renderRecentSearches();