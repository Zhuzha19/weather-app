// Функция для преобразования кодов погоды Open-Meteo в описание и иконку
function mapWeather(code) {
    const weatherMap = {
        0: ["Ясное небо", "☀️"],
        1: ["Преимущественно ясно", "🌤️"],
        2: ["Переменная облачность", "⛅"],
        3: ["Пасмурно", "☁️"],
        45: ["Туман", "🌫️"],
        48: ["Туман с изморозью", "🌫️"],
        51: ["Легкая морось", "🌧️"],
        53: ["Умеренная морось", "🌧️"],
        55: ["Сильная морось", "🌧️"],
        56: ["Легкая ледяная морось", "🌨️"],
        57: ["Сильная ледяная морось", "🌨️"],
        61: ["Небольшой дождь", "🌧️"],
        63: ["Умеренный дождь", "🌧️"],
        65: ["Сильный дождь", "🌧️"],
        66: ["Легкий ледяной дождь", "🌨️"],
        67: ["Сильный ледяной дождь", "🌨️"],
        71: ["Небольшой снег", "❄️"],
        73: ["Умеренный снег", "❄️"],
        75: ["Сильный снег", "❄️"],
        77: ["Снежные зерна", "❄️"],
        80: ["Небольшие ливни", "🌦️"],
        81: ["Умеренные ливни", "🌦️"],
        82: ["Сильные ливни", "⛈️"],
        85: ["Небольшой снегопад", "🌨️"],
        86: ["Сильный снегопад", "🌨️"],
        95: ["Гроза", "⛈️"],
        96: ["Гроза с небольшим градом", "⛈️"],
        99: ["Гроза с сильным градом", "⛈️"]
    };
    return weatherMap[code] || ["Неизвестно", "❓"];
}

// Функция отображения статуса
function setStatus(message) {
    const statusEl = document.getElementById("status");
    if (statusEl) statusEl.textContent = message;
}

// Функция показа/скрытия контента
function showContent(show) {
    const weatherContent = document.getElementById("weatherContent");
    if (weatherContent) weatherContent.style.display = show ? "block" : "none";
}

// Вспомогательная функция для получения элемента по ID
function el(id) {
    return document.getElementById(id);
}

// Геокодирование города
async function geocodeCity(name) {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=ru&format=json`;
    const r = await fetch(url);
    const data = await r.json();
    if (!data.results) throw new Error("Город не найден");
    const c = data.results[0];
    return { lat: c.latitude, lon: c.longitude, label: `${c.name}, ${c.country}` };
}

// Получение погоды
async function fetchWeather(lat, lon) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m,cloud_cover&hourly=temperature_2m,weather_code,wind_speed_10m,precipitation_probability&timezone=auto`;
    const r = await fetch(url);
    return await r.json();
}

// Отображение почасового прогноза
function renderHourly(weather) {
    const h = weather.hourly;
    const hourlyListEl = document.getElementById("hourlyList");
    if (!hourlyListEl) return;
    
    hourlyListEl.innerHTML = "";
    for (let i = 0; i < 24; i++) {
        const time = h.time[i].split("T")[1].slice(0, 5);
        const temp = Math.round(h.temperature_2m[i]);
        const code = h.weather_code[i];
        const wind = h.wind_speed_10m[i];
        const pop = h.precipitation_probability[i];
        const [, icon] = mapWeather(code);

        hourlyListEl.innerHTML += `
            <div class="hourCard">
                <div>${time}</div>
                <div style="font-size: 24px;">${icon}</div>
                <div class="hourTemp">${temp}°</div>
                <div>💨 ${wind}</div>
                <div>☔ ${pop}%</div>
            </div>
        `;
    }
}

// Основная функция отображения
function render(label, weather) {
    const c = weather.current;
    const [desc, icon] = mapWeather(c.weather_code);
    
    el("temp").textContent = Math.round(c.temperature_2m);
    el("feels").textContent = Math.round(c.apparent_temperature);
    el("wind").textContent = c.wind_speed_10m;
    el("hum").textContent = c.relative_humidity_2m;
    el("cloud").textContent = c.cloud_cover;
    el("place").textContent = label;
    el("desc").textContent = desc;
    el("icon").textContent = icon;
    el("updated").textContent = "Обновлено: " + c.time.replace("T", " ");
    
    renderHourly(weather);
    
    showContent(true);
    setStatus("Готово ✅");
}

// Загрузка погоды по названию города
async function loadCity(name) {
    if (!name.trim()) {
        setStatus("Введите название города");
        return;
    }
    
    try {
        setStatus("Загрузка... 🔄");
        const geo = await geocodeCity(name);
        const w = await fetchWeather(geo.lat, geo.lon);
        lastCoords = { lat: geo.lat, lon: geo.lon, label: geo.label };
        render(geo.label, w);
    } catch (e) {
        console.error(e);
        setStatus("Ошибка: город не найден или проблемы с сетью ❌");
        showContent(false);
    }
}

// Переменная для хранения последних координат
let lastCoords = null;

// Инициализация при загрузке страницы
document.addEventListener("DOMContentLoaded", () => {
    // Получаем элементы управления
    const searchBtn = document.getElementById("searchBtn");
    const cityInput = document.getElementById("cityInput");
    const geoBtn = document.getElementById("geoBtn");
    const refreshBtn = document.getElementById("refreshBtn");
    
    // Проверяем наличие всех необходимых элементов
    if (!searchBtn || !cityInput || !geoBtn || !refreshBtn) {
        console.error("Не все элементы управления найдены на странице");
        return;
    }
    
    // Обработчик поиска города
    searchBtn.onclick = () => loadCity(cityInput.value);
    
    // Обработчик Enter в поле ввода
    cityInput.onkeypress = (e) => {
        if (e.key === 'Enter') {
            loadCity(cityInput.value);
        }
    };
    
    // Обработчик геолокации
    geoBtn.onclick = () => {
        if (!navigator.geolocation) {
            setStatus("Геолокация не поддерживается вашим браузером ❌");
            return;
        }
        
        setStatus("Определение местоположения... 📍");
        navigator.geolocation.getCurrentPosition(
            async (pos) => {
                try {
                    const lat = pos.coords.latitude;
                    const lon = pos.coords.longitude;
                    const w = await fetchWeather(lat, lon);
                    lastCoords = { lat, lon, label: "Моё местоположение" };
                    render("📍 Моё местоположение", w);
                } catch (e) {
                    console.error(e);
                    setStatus("Ошибка при получении погоды по геолокации ❌");
                }
            },
            (error) => {
                console.error(error);
                setStatus("Не удалось определить местоположение ❌");
            }
        );
    };
    
    // Обработчик обновления
    refreshBtn.onclick = () => {
        if (!lastCoords) {
            setStatus("Нет данных для обновления. Сначала выполните поиск ⚠️");
            return;
        }
        loadCity(lastCoords.label);
    };
    
    // Скрываем контент при старте
    showContent(false);
    setStatus("Введите город или используйте геолокацию 🌤️");
});