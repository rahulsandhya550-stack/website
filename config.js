// App Configuration Settings
window.APP_CONFIG = {
  // Toggle this to true to use LocalStorage + Mock Data instead of Firebase
  // Highly useful for instant deployment/demonstration without Firebase setup
  USE_MOCK_DATABASE: true,

  // Firebase Configuration - Replace with your live project keys
  FIREBASE_CONFIG: {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT_ID.appspot.com",
    messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
    appId: "YOUR_APP_ID",
    measurementId: "YOUR_MEASUREMENT_ID"
  },

  // OpenWeatherMap API Key (optional) - leave empty for mock weather data
  WEATHER_API_KEY: "",

  // Bangalore map coordinates defaults
  BANGALORE_CENTER: {
    lat: 12.971598,
    lng: 77.594566,
    zoom: 12
  }
};
