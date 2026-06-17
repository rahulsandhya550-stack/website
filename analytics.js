// Chart.js Visualization and Stats Counter Module
const Analytics = {
  routeChart: null,
  safetyChart: null,

  // Initialize Charts
  init: function () {
    this.initRouteTypeChart();
    this.initHourlySafetyChart();
    this.updateStatsCounters();
  },

  // Chart 1: Route preferences distribution
  initRouteTypeChart: function () {
    const ctx = document.getElementById("chart-route-types");
    if (!ctx) return;

    // Fetch past route selections from DB
    let routes = [];
    if (window.APP_CONFIG.USE_MOCK_DATABASE) {
      routes = JSON.parse(localStorage.getItem("mock_routes")) || [];
    }

    let safestCount = routes.filter(r => r.selectedRouteType === "safest").length || 3;
    let fastestCount = routes.filter(r => r.selectedRouteType === "fastest").length || 2;
    let balancedCount = routes.filter(r => r.selectedRouteType === "balanced").length || 4;

    this.routeChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Safest Route', 'Fastest Route', 'Balanced Route'],
        datasets: [{
          data: [safestCount, fastestCount, balancedCount],
          backgroundColor: ['#10B981', '#F59E0B', '#3B82F6'],
          borderColor: 'rgba(255, 255, 255, 0.08)',
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: '#9CA3AF',
              font: { family: 'Inter' }
            }
          }
        }
      }
    });
  },

  // Chart 2: Travel safety index across different hours
  initHourlySafetyChart: function () {
    const ctx = document.getElementById("chart-hourly-safety");
    if (!ctx) return;

    const hours = ['12 AM', '4 AM', '8 AM', '12 PM', '4 PM', '8 PM', '10 PM'];
    // Elevated crime at night (12 AM, 4 AM, 10 PM), elevated traffic at morning/evening peaks (8 AM, 4 PM, 8 PM)
    const safetyIndex = [55, 48, 72, 88, 70, 64, 58];

    this.safetyChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: hours,
        datasets: [{
          label: 'Safety Quotient (%)',
          data: safetyIndex,
          fill: true,
          backgroundColor: 'rgba(6, 182, 212, 0.15)',
          borderColor: '#06B6D4',
          borderWidth: 2,
          tension: 0.4,
          pointBackgroundColor: '#06B6D4'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            min: 0,
            max: 100,
            grid: { color: 'rgba(255, 255, 255, 0.05)' },
            ticks: { color: '#9CA3AF' }
          },
          x: {
            grid: { display: false },
            ticks: { color: '#9CA3AF' }
          }
        },
        plugins: {
          legend: { display: false }
        }
      }
    });
  },

  // Refresh Charts with new data
  refreshData: function () {
    if (!this.routeChart) return;

    let routes = [];
    if (window.APP_CONFIG.USE_MOCK_DATABASE) {
      routes = JSON.parse(localStorage.getItem("mock_routes")) || [];
    }

    let safestCount = routes.filter(r => r.selectedRouteType === "safest").length;
    let fastestCount = routes.filter(r => r.selectedRouteType === "fastest").length;
    let balancedCount = routes.filter(r => r.selectedRouteType === "balanced").length;

    this.routeChart.data.datasets[0].data = [safestCount, fastestCount, balancedCount];
    this.routeChart.update();
    
    this.updateStatsCounters();
  },

  // Count animations for dashboard counters
  updateStatsCounters: function () {
    let routes = [];
    let users = [];
    let alerts = [];

    if (window.APP_CONFIG.USE_MOCK_DATABASE) {
      routes = JSON.parse(localStorage.getItem("mock_routes")) || [];
      users = JSON.parse(localStorage.getItem("mock_users")) || [];
      alerts = JSON.parse(localStorage.getItem("mock_sos_alerts")) || [];
    }

    const totalSearches = routes.length;
    const totalUsers = users.length + 123; // base demo count + registered
    const totalSOS = alerts.length + 6; // base demo count + alerts

    // Update Text Elements with basic count animation
    this.animateCounter("counter-searches", totalSearches);
    this.animateCounter("analytics-routes-count", totalSearches);
    this.animateCounter("analytics-users-count", totalUsers);
    this.animateCounter("analytics-sos-count", totalSOS);
  },

  // Simple number increment animation
  animateCounter: function (elementId, targetValue) {
    const el = document.getElementById(elementId);
    if (!el) return;

    let currentValue = parseInt(el.textContent) || 0;
    if (currentValue === targetValue) return;

    const duration = 1000; // 1s
    const stepTime = Math.abs(Math.floor(duration / (targetValue - currentValue || 1)));
    const increment = targetValue > currentValue ? 1 : -1;
    
    // cap step time for smoother feel
    const delay = Math.max(10, Math.min(stepTime, 50));

    const timer = setInterval(() => {
      currentValue += increment;
      el.textContent = currentValue;
      if (currentValue === targetValue) {
        clearInterval(timer);
      }
    }, delay);
  }
};
window.Analytics = Analytics;
