// Dashboard Feed and Weather Module
const Dashboard = {
  // Preset list of mock traffic and safety alerts for Bangalore
  alerts: [
    { type: "traffic", text: "Severe gridlock reported at Central Silk Board junction due to waterlogging.", severity: "high", time: "5 mins ago" },
    { type: "safety", text: "Low visibility and wet road patches near Hebbal Flyover due to monsoon showers.", severity: "medium", time: "15 mins ago" },
    { type: "traffic", text: "Slow moving traffic at KR Puram towards Outer Ring Road due to Metro construction work.", severity: "medium", time: "30 mins ago" },
    { type: "safety", text: "Precaution advised: Poor lighting reported on side lanes near Majestic Bus Depot.", severity: "high", time: "1 hour ago" }
  ],

  // Load Feed Data
  init: function () {
    this.renderAlerts();
    this.renderHotspotsList();
    this.fetchWeather();
  },

  // Render alerts list in UI
  renderAlerts: function () {
    const container = document.getElementById("alerts-feed-container");
    if (!container) return;

    container.innerHTML = "";
    this.alerts.forEach(alert => {
      const isHigh = alert.severity === "high";
      const icon = isHigh ? "bi-exclamation-triangle-fill" : "bi-exclamation-circle-fill";
      const badgeColor = isHigh ? "danger" : "warning";
      
      const alertHtml = `
        <div class="d-flex align-items-start gap-3 mb-3 p-2 border-bottom border-secondary pb-3">
          <i class="bi ${icon} text-${badgeColor} fs-4 mt-1"></i>
          <div class="flex-1">
            <span class="badge bg-${badgeColor} mb-1" style="font-size:0.75rem;">${alert.type.toUpperCase()}</span>
            <p class="mb-0 text-white small" style="line-height: 1.4;">${alert.text}</p>
            <span class="text-muted small" style="font-size:0.75rem;">${alert.time}</span>
          </div>
        </div>
      `;
      container.insertAdjacentHTML("beforeend", alertHtml);
    });
  },

  // Render Avoidance hotspots in Dashboard Sidebar
  renderHotspotsList: function () {
    const container = document.getElementById("dashboard-hotspot-list");
    if (!container) return;

    container.innerHTML = "";
    
    // Combine traffic hotspots and crime zones for preview
    const spots = [...SafetyAnalyzer.trafficHotspots, ...SafetyAnalyzer.crimeZones].slice(0, 4);
    
    spots.forEach(spot => {
      const isCrime = spot.name.includes("Isolated") || spot.name.includes("Dark") || spot.name.includes("Boundary") || spot.name.includes("Alleys");
      const icon = isCrime ? "bi-shield-slash-fill text-danger" : "bi-cone-striped text-warning";
      
      const itemHtml = `
        <div class="list-group-item bg-transparent text-white border-secondary px-0 py-2 d-flex align-items-center justify-content-between">
          <div class="d-flex align-items-center gap-2">
            <i class="bi ${icon} fs-5"></i>
            <div>
              <span class="fw-semibold small d-block">${spot.name}</span>
              <span class="text-muted small" style="font-size:0.75rem;">Radius: ${spot.radius}m</span>
            </div>
          </div>
          <span class="badge ${isCrime ? 'bg-danger-glow text-danger border border-danger' : 'bg-warning-glow text-warning border border-warning'}" style="font-size:0.75rem;">
            Risk: ${Math.round(spot.risk * 100)}%
          </span>
        </div>
      `;
      container.insertAdjacentHTML("beforeend", itemHtml);
    });
  },

  // Fetch Live Weather or Use Fallback
  fetchWeather: function () {
    const tempElement = document.getElementById("weather-temp");
    const descElement = document.getElementById("weather-desc");
    const iconElement = document.getElementById("weather-icon-container");
    const key = window.APP_CONFIG.WEATHER_API_KEY;

    if (key) {
      // Fetch Live Weather from OpenWeatherMap
      fetch(`https://api.openweathermap.org/data/2.5/weather?q=Bangalore&units=metric&appid=${key}`)
        .then(response => response.json())
        .then(data => {
          if (data && data.main) {
            tempElement.textContent = `${Math.round(data.main.temp)}°C`;
            descElement.textContent = data.weather[0].description.toUpperCase();
            
            // Set Weather Icon
            const iconCode = data.weather[0].icon;
            iconElement.innerHTML = `<img src="https://openweathermap.org/img/wn/${iconCode}@2x.png" alt="weather" width="70">`;
          }
        })
        .catch(err => {
          console.warn("Weather API fetch failed, using fallback:", err);
          this.useMockWeather();
        });
    } else {
      this.useMockWeather();
    }
  },

  // Use Local Mock weather
  useMockWeather: function () {
    const tempElement = document.getElementById("weather-temp");
    const descElement = document.getElementById("weather-desc");
    const iconElement = document.getElementById("weather-icon-container");

    // Cycle through mock weather based on hour
    const hour = new Date().getHours();
    let temp = "26°C";
    let desc = "Scattered Clouds";
    let iconClass = "bi-cloud-sun text-warning";

    if (hour > 18 || hour < 6) {
      temp = "22°C";
      desc = "Clear Night Sky";
      iconClass = "bi-moon-stars text-info animate-float";
    } else if (hour >= 13 && hour <= 16) {
      temp = "31°C";
      desc = "Hot & Sunny";
      iconClass = "bi-sun-fill text-warning animate-spin-slow";
    } else if (hour >= 16 && hour <= 18) {
      temp = "25°C";
      desc = "Light Rain Showers";
      iconClass = "bi-cloud-lightning-rain text-info";
    }

    if (tempElement) tempElement.textContent = temp;
    if (descElement) descElement.textContent = desc;
    if (iconElement) {
      iconElement.innerHTML = `<i class="bi ${iconClass}" style="font-size: 3.5rem;"></i>`;
    }
  }
};
window.Dashboard = Dashboard;
