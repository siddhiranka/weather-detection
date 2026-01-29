import React from 'react';
import '../styles/weather.css';

const Forecast = ({ forecastData }) => {
  const getDayOfWeek = (date) => {
    return date.toLocaleDateString('en-US', { weekday: 'short' });
  };

  return (
    <div className="forecast-container">
      <h4>🌈 5-Day Forecast</h4>
      <div className="forecast-items">
        {forecastData.map((day, index) => (
          <div className="forecast-item" key={index}>
            <p className="forecast-day">{getDayOfWeek(day.date)}</p>
            <img
              src={`http://openweathermap.org/img/wn/${day.icon}.png`}
              alt={day.description}
            />
            <p className="forecast-temp">{Math.round(day.temp)}°C</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Forecast;