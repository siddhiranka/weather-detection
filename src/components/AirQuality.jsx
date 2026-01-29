import React from 'react';
import '../styles/weather.css';

const AirQuality = ({ data }) => {
  const getAqiInfo = (aqi) => {
    switch (aqi) {
      case 1: return { level: 'Good', color: '#89E589' };
      case 2: return { level: 'Fair', color: '#F9E076' };
      case 3: return { level: 'Moderate', color: '#F9B368' };
      case 4: return { level: 'Poor', color: '#F96868' };
      case 5: return { level: 'Very Poor', color: '#A97CF9', textColor: '#FFFFFF' }; // Use purple for glow, white for text
      default: return { level: 'Unknown', color: '#fff' };
    }
  };

  if (!data) return null;

  const { level, color, textColor } = getAqiInfo(data.main.aqi);

  return (
    <div className="aqi-container">
      <h4>💨 Air Quality Index</h4>
      <div className="aqi-info">
        <p className="aqi-level" style={{ color: textColor || color, textShadow: `0 0 8px ${color}` }}>
          {level}
        </p>
        <p className="aqi-index">PM2.5: {data.components.pm2_5.toFixed(2)} µg/m³</p>
      </div>
    </div>
  );
};

export default AirQuality;