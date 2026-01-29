import { useState, useEffect } from "react";
import "../styles/weather.css";
import Forecast from "./Forecast";
import AirQuality from "./AirQuality";
import HourlyChart from "./HourlyChart";

// It's highly recommended to move this to a .env file for security!
// Create a file named .env in the root of your project and add:
// VITE_WEATHER_API_KEY=77cfc69f1ffcf76dfaec23a9e62ba3ff
const API_KEY = "77cfc69f1ffcf76dfaec23a9e62ba3ff"; // As requested, but see comment above.

// Helper function to format time based on timezone offset
const formatTime = (unixTimestamp, timezoneOffset) => {
  // Create a date object in UTC and add the offset
  const date = new Date((unixTimestamp + timezoneOffset) * 1000);

  // Get UTC hours and minutes which now represent the local time
  let hours = date.getUTCHours();
  const minutes = date.getUTCMinutes();

  // Format to 12-hour clock with AM/PM
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12; // The hour '0' should be '12'
  return `${hours}:${minutes < 10 ? '0' + minutes : minutes} ${ampm}`;
};

export default function Weather() {
  const [city, setCity] = useState("");
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [hourlyForecast, setHourlyForecast] = useState(null);
  const [airQuality, setAirQuality] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchWeatherByCoords = async (lat, lon, explicitName = null) => {
    setLoading(true);
    setError("");
    setAlerts([]);
    try {
      const [weatherRes, forecastRes, geoRes, airPollutionRes, alertsRes] = await Promise.all([
        fetch(
          `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`
        ),
        fetch(
          `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`
        ),
        fetch(
          `https://api.openweathermap.org/geo/1.0/reverse?lat=${lat}&lon=${lon}&limit=1&appid=${API_KEY}`
        ),
        fetch(
          `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${API_KEY}`
        ),
        fetch(
          `https://api.openweathermap.org/data/2.5/onecall?lat=${lat}&lon=${lon}&exclude=current,minutely,hourly,daily&appid=${API_KEY}`
        ),
      ]);

      const weatherData = await weatherRes.json();
      const forecastData = await forecastRes.json();
      const geoData = await geoRes.json();
      const airPollutionData = await airPollutionRes.json();

      if (weatherData.cod !== 200) {
        setError(weatherData.message || "City not found ❌");
        setLoading(false);
        return;
      }
      if (forecastData.cod !== "200") {
        setError(forecastData.message || "Could not fetch forecast.");
        setLoading(false);
        return;
      }

      // Prioritize the name from the direct city search.
      // If not available (e.g., from 'Use My Location'), use the reverse geocoded name.
      if (explicitName) {
        weatherData.name = explicitName;
      } else if (geoData && geoData.length > 0) {
        weatherData.name = geoData[0].name;
      }

      setWeather(weatherData);
      const { dailyData, hourlyData } = processForecast(forecastData);
      setForecast(dailyData);
      setHourlyForecast(hourlyData);

      if (airPollutionData && airPollutionData.list && airPollutionData.list.length > 0) {
        setAirQuality(airPollutionData.list[0]);
      }

      if (alertsRes.ok) {
        const alertsData = await alertsRes.json();
        if (alertsData.alerts) {
          setAlerts(alertsData.alerts);
        }
      }
    } catch (err) {
      setError("Something went wrong fetching the weather.");
    } finally {
      setLoading(false);
    }
  };

  const fetchWeatherByCity = async () => {
    if (!city) return;
    setLoading(true);
    setError("");

    try {
      // Use Geocoding API to find coordinates for the city name for better accuracy
      const geoRes = await fetch(
        `https://api.openweathermap.org/geo/1.0/direct?q=${city},IN&limit=1&appid=${API_KEY}`
      );
      const geoData = await geoRes.json();

      if (!geoData || geoData.length === 0) {
        setError(`City "${city}" not found ❌`);
        setLoading(false);
        return;
      }

      const { lat, lon, name } = geoData[0];
      // Use coords to fetch all weather data for consistency, and pass the found name
      await fetchWeatherByCoords(lat, lon, name);
      setCity(""); // Clear input after search
    } catch (err) {
      setError("Something went wrong during search.");
      setLoading(false);
    }
  };

  // Function to process raw forecast data into a daily summary
  const processForecast = (forecastData) => {
    const dailyData = [];
    const hourlyData = forecastData.list.slice(0, 8); // Get the next 24 hours (8 * 3-hour intervals)
    const seenDays = new Set();

    for (const item of forecastData.list) {
      const date = new Date(item.dt * 1000).toLocaleDateString();
      if (!seenDays.has(date) && dailyData.length < 5) {
        dailyData.push({
          date: new Date(item.dt * 1000),
          temp: item.main.temp,
          description: item.weather[0].description,
          icon: item.weather[0].icon,
        });
        seenDays.add(date);
      }
    }
    return { dailyData, hourlyData };
  };

  // Fetch weather for user's location on initial load
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          fetchWeatherByCoords(latitude, longitude);
        },
        () => {
          setError("Geolocation denied. Please search for a city.");
        }
      );
    }
  }, []);

  // Effect to update the document title
  useEffect(() => {
    if (loading) {
      document.title = "Fetching Weather...";
    } else if (weather) {
      document.title = `${Math.round(weather.main.temp)}°C in ${weather.name} | Smart Weather`;
    } else {
      document.title = "Smart Weather Dashboard";
    }
  }, [weather, loading]);

  const handleLocationClick = () => {
    if (navigator.geolocation) {
      setLoading(true);
      setError("");
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          fetchWeatherByCoords(latitude, longitude);
        },
        () => {
          setError("Geolocation denied. Please enable location services or search for a city.");
          setLoading(false);
        }
      );
    } else {
      setError("Geolocation is not supported by your browser.");
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      fetchWeatherByCity();
    }
  };

  const getBackgroundClass = () => {
    if (!weather) return "default";
    const weatherMain = weather.weather[0].main.toLowerCase();
    // You can add more cases here for different weather conditions
    switch (weatherMain) {
      case "clear":
        return "clear";
      case "clouds":
        return "clouds";
      case "rain":
      case "drizzle":
      case "thunderstorm":
        return "rain";
      case "snow":
        return "snow";
      case "mist":
      case "smoke":
      case "haze":
      case "dust":
      case "fog":
      case "sand":
      case "ash":
      case "squall":
      case "tornado":
        return "mist";
      default:
        return "default";
    }
  };

  return (
    <div className={`weather-app ${getBackgroundClass()}`}>
      <div className="weather-card">
        <h2>🌦️ Smart Weather Dashboard</h2>

        <div className="search-bar">
          <input
            type="text"
            placeholder="Enter city name"
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              setError(""); // Clear error when user starts typing
            }}
            onKeyPress={handleKeyPress}
          />
          <button onClick={fetchWeatherByCity}>Search</button>
          <button onClick={handleLocationClick} className="location-btn" title="Use My Location">
            📍
          </button>
        </div>

        {loading && <p className="loading">Loading...</p>}
        {error && <p className="error">{error}</p>}

        {weather && (
          <div className="weather-info">
            <h3>{weather.name}, {weather.sys.country}</h3>
            <div className="current-weather">
              <img 
                src={`http://openweathermap.org/img/wn/${weather.weather[0].icon}@2x.png`} 
                alt={weather.weather[0].description}
              />
              <p className="temperature">{Math.round(weather.main.temp)}°C</p>
            </div>
            <p className="condition">{weather.weather[0].description}</p>
            <div className="details">
              <p>💧 Humidity: {weather.main.humidity}%</p>
              <p>
                💨 Wind: {weather.wind.speed} m/s
                <span 
                  className="wind-direction" 
                  style={{ transform: `rotate(${weather.wind.deg}deg)` }} 
                  title={`Direction: ${weather.wind.deg}°`}
                >⬆</span>
              </p>
              <p>🌡️ Feels like: {Math.round(weather.main.feels_like)}°C</p>
              <p>🌅 Sunrise: {formatTime(weather.sys.sunrise, weather.timezone)}</p>
              <p>🌇 Sunset: {formatTime(weather.sys.sunset, weather.timezone)}</p>
            </div>
          </div>
        )}

        {alerts.length > 0 && (
          <div className="alerts-container">
            {alerts.map((alert, index) => (
              <div key={index} className="alert-item">
                <h4>⚠️ {alert.event}</h4>
                <p>{alert.description}</p>
                {alert.sender_name && <small>Source: {alert.sender_name}</small>}
              </div>
            ))}
          </div>
        )}

        {hourlyForecast && <HourlyChart data={hourlyForecast} />}

        {airQuality && <AirQuality data={airQuality} />}

        {forecast && <Forecast forecastData={forecast} />}
      </div>
    </div>
  );
}
