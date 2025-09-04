import { api } from "encore.dev/api";
import { secret } from "encore.dev/config";
import { threatDB } from "../threat/db";

const openWeatherAPIKey = secret("OpenWeatherAPIKey");

export interface WeatherDataRequest {
  latitude: number;
  longitude: number;
}

export interface WeatherData {
  temperature: number;
  humidity: number;
  pressure: number;
  wind_speed: number;
  wind_direction: number;
  wave_height: number;
  visibility: number;
  weather_condition: string;
  recorded_at: Date;
}

// Fetch real-time weather data from OpenWeatherMap API
export const fetchWeatherData = api<WeatherDataRequest, WeatherData>(
  { expose: true, method: "GET", path: "/weather/current" },
  async ({ latitude, longitude }) => {
    try {
      const apiKey = openWeatherAPIKey();
      
      // Fetch current weather data
      const weatherResponse = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${apiKey}&units=metric`
      );

      if (!weatherResponse.ok) {
        throw new Error(`Weather API error: ${weatherResponse.status}`);
      }

      const weatherData = await weatherResponse.json();

      // Fetch marine data (if available)
      let waveHeight = 0;
      try {
        const marineResponse = await fetch(
          `https://api.openweathermap.org/data/2.5/onecall?lat=${latitude}&lon=${longitude}&appid=${apiKey}&units=metric`
        );
        
        if (marineResponse.ok) {
          const marineData = await marineResponse.json();
          waveHeight = marineData.current?.waves?.significant_height || 0;
        }
      } catch (marineError) {
        console.warn('Marine data not available:', marineError);
      }

      const weatherResult: WeatherData = {
        temperature: weatherData.main.temp,
        humidity: weatherData.main.humidity,
        pressure: weatherData.main.pressure,
        wind_speed: weatherData.wind?.speed || 0,
        wind_direction: weatherData.wind?.deg || 0,
        wave_height: waveHeight,
        visibility: weatherData.visibility / 1000, // Convert to km
        weather_condition: weatherData.weather[0].main,
        recorded_at: new Date()
      };

      // Store weather data in database
      await threatDB.exec`
        INSERT INTO weather_data (
          latitude, longitude, temperature, humidity, pressure,
          wind_speed, wind_direction, wave_height, visibility, weather_condition
        ) VALUES (
          ${latitude}, ${longitude}, ${weatherResult.temperature},
          ${weatherResult.humidity}, ${weatherResult.pressure},
          ${weatherResult.wind_speed}, ${weatherResult.wind_direction},
          ${weatherResult.wave_height}, ${weatherResult.visibility},
          ${weatherResult.weather_condition}
        )
      `;

      return weatherResult;

    } catch (error) {
      console.error('Weather data fetch failed:', error);
      throw new Error('Failed to fetch weather data');
    }
  }
);

// Get historical weather data
export const getWeatherHistory = api<WeatherDataRequest & { hours?: number }, { weather_data: WeatherData[] }>(
  { expose: true, method: "GET", path: "/weather/history" },
  async ({ latitude, longitude, hours = 24 }) => {
    const weatherData = await threatDB.queryAll`
      SELECT * FROM weather_data
      WHERE latitude BETWEEN ${latitude - 0.1} AND ${latitude + 0.1}
      AND longitude BETWEEN ${longitude - 0.1} AND ${longitude + 0.1}
      AND recorded_at > NOW() - INTERVAL '${hours} hours'
      ORDER BY recorded_at DESC
      LIMIT 100
    `;

    return {
      weather_data: weatherData.map((row: any) => ({
        temperature: row.temperature,
        humidity: row.humidity,
        pressure: row.pressure,
        wind_speed: row.wind_speed,
        wind_direction: row.wind_direction,
        wave_height: row.wave_height,
        visibility: row.visibility,
        weather_condition: row.weather_condition,
        recorded_at: row.recorded_at
      }))
    };
  }
);

// Sync weather data for all sensor locations
export const syncAllWeatherData = api<void, { updated_locations: number }>(
  { expose: true, method: "POST", path: "/weather/sync" },
  async () => {
    const sensors = await threatDB.queryAll`
      SELECT DISTINCT latitude, longitude FROM sensors
      WHERE status = 'active'
    `;

    let updatedCount = 0;

    for (const sensor of sensors) {
      try {
        await fetchWeatherData({
          latitude: sensor.latitude,
          longitude: sensor.longitude
        });
        updatedCount++;
      } catch (error) {
        console.error(`Failed to sync weather for ${sensor.latitude}, ${sensor.longitude}:`, error);
      }
    }

    return { updated_locations: updatedCount };
  }
);
