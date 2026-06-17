// Enhanced Public Transport Assistant Module
const Transport = {
  // Static database of Namma Metro Stations and BMTC stops in Bangalore
  stations: [
    { name: "Indiranagar Metro Station", type: "metro", line: "Purple Line", safetyScore: 95, alerts: "None" },
    { name: "Majestic Metro Interchange", type: "metro", line: "Purple & Green Line", safetyScore: 82, alerts: "High crowd congestion" },
    { name: "Banashankari Metro Station", type: "metro", line: "Green Line", safetyScore: 88, alerts: "None" },
    { name: "KR Puram Metro Station", type: "metro", line: "Purple Line Extension", safetyScore: 85, alerts: "Construction detour" },
    { name: "MG Road Metro Station", type: "metro", line: "Purple Line", safetyScore: 96, alerts: "None" },
    { name: "Silk Board Bus Station", type: "bus", line: "BMTC 500C, 365, 335E", safetyScore: 70, alerts: "Heavy traffic delays" },
    { name: "Hebbal Bus Stop", type: "bus", line: "BMTC 500A, 280", safetyScore: 78, alerts: "Speed merging warning" },
    { name: "Marathahalli Bridge Stop", type: "bus", line: "BMTC 500C, 335E", safetyScore: 82, alerts: "Waterlogging caution" },
    { name: "Electronic City Toll Stop", type: "bus", line: "BMTC 360G, 378", safetyScore: 80, alerts: "Elevated road construction" },
    { name: "Domlur Bus TTMC", type: "bus", line: "BMTC 335E, 201", safetyScore: 92, alerts: "None" }
  ],

  // Specific BMTC / Metro Route pairs database for Bangalore
  routeDatabase: {
    "majestic-silk-board": {
      sourceStop: "KSR Majestic TTMC",
      destStop: "Central Silk Board",
      isRemote: false,
      buses: [
        { no: "365", route: "Majestic - Dairy Circle - Silk Board", firstBus: "05:00", lastBus: "23:15", freq: "10 mins", stops: 18, time: 42, cost: 25, safety: 80, trafficAlert: "Slow traffic near Dairy Circle flyover", crimeAlert: "Crowded pockets at late nights" },
        { no: "365E", route: "Majestic - Express Highway - Silk Board", firstBus: "06:15", lastBus: "21:30", freq: "20 mins", stops: 12, time: 35, cost: 30, safety: 86, trafficAlert: "None", crimeAlert: "None" }
      ],
      metro: {
        route: "Green Line Metro (Majestic to Banashankari) + BMTC Bus 500C to Silk Board",
        time: 30,
        cost: 45,
        safety: 94,
        stops: 8,
        trafficAlert: "None",
        crimeAlert: "None"
      },
      emergency: { police: "Madiwala Police Station (Ph: 080-22942548)", hospital: "St. John's Medical College Hospital" }
    },
    "indiranagar-electronic-city": {
      sourceStop: "Indiranagar Metro Station",
      destStop: "Electronic City Phase 1",
      isRemote: false,
      buses: [
        { no: "500C / 360G", route: "Indiranagar - Silk Board - E-City (Change at Silk Board)", firstBus: "05:30", lastBus: "22:00", freq: "15 mins", stops: 26, time: 65, cost: 40, safety: 78, trafficAlert: "Heavy delays at Silk Board flyover", crimeAlert: "Isolated road patches near HSR layout" },
        { no: "360G Direct", route: "Domlur - Elevated Tollway - E-City Toll Gate", firstBus: "06:45", lastBus: "20:30", freq: "30 mins", stops: 14, time: 48, cost: 35, safety: 87, trafficAlert: "Minor toll queue blockages", crimeAlert: "None" }
      ],
      metro: {
        route: "Purple Line Metro (Indiranagar to Majestic) -> Green Line (to Silk Board) -> BMTC Bus 378",
        time: 75,
        cost: 65,
        safety: 92,
        stops: 15,
        trafficAlert: "High transfer times at Majestic",
        crimeAlert: "None"
      },
      emergency: { police: "Electronic City Police Station (Ph: 080-22943467)", hospital: "Narayana Health City Hospital" }
    },
    "hebbal-silk-board": {
      sourceStop: "Hebbal Outer Ring Road Stop",
      destStop: "Central Silk Board",
      isRemote: false,
      buses: [
        { no: "500A", route: "Hebbal - Marathahalli - Silk Board (ORR Express)", firstBus: "05:00", lastBus: "22:45", freq: "8 mins", stops: 22, time: 50, cost: 35, safety: 82, trafficAlert: "Traffic bottleneck at Marathahalli bridge", crimeAlert: "Dark patches under ORR underpasses" },
        { no: "500QA AC", route: "Hebbal - Silk Board Direct Volvo Coach", firstBus: "06:30", lastBus: "21:00", freq: "15 mins", stops: 18, time: 45, cost: 80, safety: 93, trafficAlert: "None", crimeAlert: "None" }
      ],
      metro: null, // No direct metro connectivity yet
      emergency: { police: "Hebbal Police Station (Ph: 080-22942261)", hospital: "Columbia Asia Hospital Hebbal" }
    }
  },

  filters: { metro: true, bus: true },

  init: function () {
    this.renderStations();
    
    // Bind autocomplete for source and destination in Transit tab
    this.setupTransitGeocoding();
  },

  // Setup Nominatim autocomplete directly in Transit Search inputs
  setupTransitGeocoding: function () {
    const transitDestInput = document.getElementById("transit-dest-input");
    const container = document.getElementById("transit-dest-suggestions");
    if (!transitDestInput || !container) return;

    let searchTimeout = null;
    transitDestInput.oninput = (e) => {
      const query = e.target.value.trim();
      if (searchTimeout) clearTimeout(searchTimeout);

      if (query.length < 2) {
        container.classList.add("d-none");
        container.innerHTML = "";
        return;
      }

      searchTimeout = setTimeout(() => {
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&viewbox=77.35,12.75,77.85,13.15&bounded=1&limit=5&addressdetails=1`;
        fetch(url, { headers: { 'User-Agent': 'SafeRouteBangaloreApp/1.0' } })
          .then(res => res.json())
          .then(data => {
            container.innerHTML = "";
            if (data && data.length > 0) {
              container.classList.remove("d-none");
              data.forEach(item => {
                const displayNameParts = item.display_name.split(",");
                const placeName = displayNameParts[0];
                const area = item.address.suburb || item.address.neighbourhood || displayNameParts[1] || "";
                
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "list-group-item list-group-item-action bg-transparent text-white border-0 border-bottom border-secondary text-start py-2 px-3 small";
                btn.innerHTML = `<span class="text-info font-weight-bold d-block">${placeName}</span><small class="text-muted">${area}</small>`;
                
                btn.onclick = () => {
                  transitDestInput.value = placeName;
                  container.classList.add("d-none");
                  // Trigger calculation
                  Transport.runTransitQuery(placeName, parseFloat(item.lat), parseFloat(item.lon));
                };
                container.appendChild(btn);
              });
            } else {
              container.innerHTML = `<div class="p-2 text-muted text-center small">No landmarks found.</div>`;
              container.classList.remove("d-none");
            }
          });
      }, 400);
    };

    // Click outside handler
    document.addEventListener("click", (e) => {
      if (container && !container.contains(e.target) && e.target !== transitDestInput) {
        container.classList.add("d-none");
      }
    });
  },

  // Toggle station types
  toggleFilter: function (type) {
    this.filters[type] = !this.filters[type];
    const btn = document.getElementById(`btn-filter-${type}`);
    if (btn) {
      btn.classList.toggle("active", this.filters[type]);
    }
    this.renderStations(document.getElementById("transit-search").value);
  },

  // Render stations table
  renderStations: function (searchQuery = "") {
    const tableBody = document.getElementById("transit-stations-table");
    if (!tableBody) return;

    tableBody.innerHTML = "";
    const filtered = this.stations.filter(station => {
      if (station.type === "metro" && !this.filters.metro) return false;
      if (station.type === "bus" && !this.filters.bus) return false;
      if (searchQuery) {
        return station.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
               station.line.toLowerCase().includes(searchQuery.toLowerCase());
      }
      return true;
    });

    if (filtered.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="4" class="text-center text-muted py-4">No stations found.</td></tr>`;
      return;
    }

    filtered.forEach(station => {
      const typeBadge = station.type === "metro" 
        ? `<span class="badge bg-info-glow text-info border border-info"><i class="bi bi-train-lightrail-front"></i> Metro</span>`
        : `<span class="badge bg-warning-glow text-warning border border-warning"><i class="bi bi-bus-front"></i> BMTC</span>`;
      
      const scoreBadgeColor = station.safetyScore >= 90 ? "success" : (station.safetyScore >= 80 ? "info" : "warning");
      
      const rowHtml = `
        <tr class="border-secondary">
          <td class="fw-semibold text-white">${station.name} <small class="text-muted d-block">${station.line}</small></td>
          <td>${typeBadge}</td>
          <td><span class="badge bg-${scoreBadgeColor}">${station.safetyScore}% Safe</span></td>
          <td class="small ${station.alerts === 'None' ? 'text-secondary' : 'text-warning'}">${station.alerts}</td>
        </tr>
      `;
      tableBody.insertAdjacentHTML("beforeend", rowHtml);
    });
  },

  // Suggest transit routes when called from route planner
  suggestTransitRoute: function (destCode) {
    if (!destCode) return;
    
    // Autofill transit search dest input and run query
    const input = document.getElementById("transit-dest-input");
    if (input) {
      let destLabel = destCode.replace("-", " ").toUpperCase();
      input.value = destLabel;
    }

    // Lookup preset coordinates
    let lat = 12.9716, lng = 77.5946;
    switch(destCode) {
      case "silk-board": lat = 12.9176; lng = 77.6244; break;
      case "kr-puram": lat = 13.0006; lng = 77.6749; break;
      case "hebbal": lat = 13.0358; lng = 77.5978; break;
      case "marathahalli": lat = 12.9520; lng = 77.6974; break;
      case "electronic-city": lat = 12.8488; lng = 77.6601; break;
      case "indiranagar": lat = 12.9712; lng = 77.6412; break;
      case "majestic": lat = 12.9779; lng = 77.5729; break;
    }
    
    // run query
    this.runTransitQuery(destCode, lat, lng);
  },

  // Main controller for Transit Assistant Recommendation calculations
  runTransitQuery: function(destName, destLat, destLon) {
    const outputContainer = document.getElementById("transit-analysis-dashboard");
    if (!outputContainer) return;

    outputContainer.classList.remove("d-none");

    const timePref = document.getElementById("transit-time-pref").value;
    const isNight = timePref === "night";

    // 1. Detect Remote / Outskirts zone
    // Coordinates representing outer boundaries of Bengaluru (e.g. lat > 13.04 or lat < 12.86 or lng > 77.72 or lng < 77.50)
    const isRemote = destLat > 13.05 || destLat < 12.86 || destLon > 77.72 || destLon < 77.50;

    // Classification key
    const routeKey = this.classifyRoute(destName);
    
    // Retrieve route details or dynamically simulate
    let routeInfo = this.routeDatabase[routeKey];
    if (!routeInfo) {
      routeInfo = this.simulateRouteDetails(destName, destLat, destLon, isRemote);
    }

    // Render 1. Recommendation Engine (Fastest, Cheapest, Safest, Best Overall)
    this.renderRecommendations(routeInfo, isNight, isRemote);

    // Render 2. Bus route details timing, frequency, and night warnings
    this.renderTransitSchedules(routeInfo, isNight, isRemote);
  },

  // Classify route string to preset DB keys
  classifyRoute: function (destName) {
    const name = destName.toLowerCase();
    if (name.includes("silk") || name.includes("board")) return "majestic-silk-board";
    if (name.includes("electronic") || name.includes("ecity")) return "indiranagar-electronic-city";
    if (name.includes("hebbal")) return "hebbal-silk-board";
    return "";
  },

  // Simulates transit details dynamically for any coordinates outside standard database
  simulateRouteDetails: function(destName, destLat, destLon, isRemote) {
    // calculate distance from default source
    const dist = SafetyAnalyzer.getDistanceKm(12.9756, 77.6067, destLat, destLon);
    const timeMinutes = Math.round(dist * 3.5);
    const stopsCount = Math.round(dist * 1.6);
    
    // Generate route number
    const busNo = isRemote ? "365F Outskirts" : `500-A${Math.floor(Math.random() * 9) + 1}`;
    
    // Safety scores based on distance and remote state
    let safetyScore = isRemote ? 62 : 84;
    
    return {
      sourceStop: "KSR Majestic TTMC / MG Road",
      destStop: destName.toUpperCase(),
      isRemote: isRemote,
      buses: [
        { 
          no: busNo, 
          route: `MG Road - Central Bengaluru Corridor - ${destName}`, 
          firstBus: "06:00", 
          lastBus: isRemote ? "19:30" : "22:15", 
          freq: isRemote ? "50 mins" : "15 mins", 
          stops: stopsCount, 
          time: timeMinutes, 
          cost: Math.round(dist * 1.8) + 10, 
          safety: safetyScore,
          trafficAlert: isRemote ? "None" : "Standard outer corridor delays",
          crimeAlert: isRemote ? "Poor pedestrian lighting reported near destination" : "None"
        },
        { 
          no: `KBS-${Math.floor(Math.random() * 80) + 10}`, 
          route: `Majestic Loop - Ring Road - ${destName}`, 
          firstBus: "06:30", 
          lastBus: "21:00", 
          freq: "25 mins", 
          stops: stopsCount + 4, 
          time: Math.round(timeMinutes * 1.15), 
          cost: Math.round(dist * 1.5) + 8, 
          safety: safetyScore - 5,
          trafficAlert: "None",
          crimeAlert: "None"
        }
      ],
      metro: dist > 8 ? {
        route: `Namma Metro (Purple Line) to nearest junction + local feeder Bus`,
        time: Math.round(timeMinutes * 0.8),
        cost: Math.round(dist * 3),
        safety: 93,
        stops: Math.round(stopsCount / 2),
        trafficAlert: "None",
        crimeAlert: "None"
      } : null,
      emergency: { 
        police: `${destName.split(" ")[0]} Area Police Station (Call: 112)`, 
        hospital: `${destName.split(" ")[0]} Referral Clinic / General Hospital` 
      }
    };
  },

  // Renders the 4 core recommendations (Fastest, Cheapest, Safest, Best Overall)
  renderRecommendations: function (routeInfo, isNight, isRemote) {
    const container = document.getElementById("transit-recommendations-list");
    if (!container) return;

    // Calculate options
    const b1 = routeInfo.buses[0];
    const b2 = routeInfo.buses[1] || b1;
    const metro = routeInfo.metro;

    // 1. Cheapest Option (usually Bus 1 or 2)
    const cheapest = b1.cost <= b2.cost ? b1 : b2;
    
    // 2. Fastest Option
    let fastest = b1;
    if (b2.time < b1.time) fastest = b2;
    if (metro && metro.time < fastest.time) fastest = { ...metro, no: "Metro Connect", type: "metro" };

    // 3. Safest Option
    let safest = b1.safety >= b2.safety ? b1 : b2;
    if (metro && metro.safety > safest.safety) safest = { ...metro, no: "Metro Connect", type: "metro" };

    // 4. Best Overall
    let best = safest; // Safest gets primary weight in safety system
    if (isNight && metro) best = { ...metro, no: "Metro Connect", type: "metro" };

    const options = [
      { key: "Best Overall", item: best, badge: "bg-primary text-white", icon: "bi-star-fill", why: isNight ? "Optimized with maximum lighting coverage and active transit guards for late-night safety." : "Best balance of safety, time, and convenience." },
      { key: "Safest Route", item: safest, badge: "bg-success text-white", icon: "bi-shield-fill-check", why: "Uses metro segments or well-patrolled arterial road corridors." },
      { key: "Fastest Option", item: fastest, badge: "bg-info text-white", icon: "bi-lightning-charge-fill", why: "Bypasses ground bottlenecks via direct highway flyovers or metro lines." },
      { key: "Cheapest Option", item: cheapest, badge: "bg-warning text-dark", icon: "bi-cash-coin", why: "Provides maximum transit affordability utilizing standard BMTC bus fares." }
    ];

    container.innerHTML = "";
    
    options.forEach(opt => {
      const isMetro = opt.item.no ? opt.item.no.includes("Metro") : true;
      const title = opt.item.no ? `BMTC Bus ${opt.item.no}` : "Namma Metro Link";
      const displayScore = opt.item.safety;
      
      // Safety Score Highlights: green for high safety, red/orange for risk
      const safetyColor = displayScore >= 90 ? "text-success border-success" : (displayScore >= 80 ? "text-info border-info" : "text-danger border-danger");
      
      const cardHtml = `
        <div class="col-md-6">
          <div class="glass-card h-100 p-3" style="border: 1px solid var(--glass-border);">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="badge ${opt.badge}"><i class="${opt.icon} me-1"></i>${opt.key}</span>
              <span class="badge bg-transparent border ${safetyColor}" style="font-size:0.8rem;">${displayScore}% Safe</span>
            </div>
            <h6 class="text-white fw-bold mb-1">${isMetro ? '<i class="bi bi-train-lightrail-front text-info me-1"></i>' : '<i class="bi bi-bus-front text-warning me-1"></i>'}${title}</h6>
            <p class="text-muted small mb-2" style="font-size:0.75rem;">${opt.item.route || opt.item.route}</p>
            <div class="row text-center border-top border-secondary pt-2 g-0 small text-secondary">
              <div class="col-4 border-end border-secondary"><b>${opt.item.time} mins</b><br>Time</div>
              <div class="col-4 border-end border-secondary"><b>₹${opt.item.cost}</b><br>Fare</div>
              <div class="col-4"><b>${opt.item.stops}</b><br>Stops</div>
            </div>
            <p class="text-secondary small mt-2 mb-0" style="font-size: 0.72rem; line-height: 1.3;">
              <i class="bi bi-info-circle text-info me-1"></i>${opt.why}
            </p>
          </div>
        </div>
      `;
      container.insertAdjacentHTML("beforeend", cardHtml);
    });
  },

  // Renders timings, night warnings, and hospital/police alerts
  renderTransitSchedules: function (routeInfo, isNight, isRemote) {
    const container = document.getElementById("transit-schedule-details");
    if (!container) return;

    const b1 = routeInfo.buses[0];
    const b2 = routeInfo.buses[1] || b1;

    // Detect if buses are running at current time
    const currentHour = new Date().getHours();
    let busesRunning = "Active Now";
    let runningBadge = "bg-success";
    
    // Remote areas shut down earlier
    const lastHour = parseInt(b1.lastBus.split(":")[0]);
    const firstHour = parseInt(b1.firstBus.split(":")[0]);

    if (currentHour >= lastHour || currentHour < firstHour) {
      busesRunning = "Suspended (Closed)";
      runningBadge = "bg-danger";
    }

    let warningHtml = "";
    
    // 1. Remote Area warning
    if (isRemote) {
      warningHtml += `
        <div class="alert alert-warning border border-warning bg-warning-glow text-warning p-2 mb-3 small d-flex align-items-center gap-2">
          <i class="bi bi-exclamation-triangle-fill fs-5"></i>
          <div>
            <strong>Limited Bus Service Available:</strong> Destination is located in a low-connectivity outskirts zone. Expect high intervals (frequency: ${b1.freq}).
          </div>
        </div>
      `;
    }

    // 2. Night Travel warning (after 8 PM)
    if (isNight || currentHour >= 20) {
      warningHtml += `
        <div class="alert alert-danger border border-danger bg-danger-glow text-danger p-3 mb-3 small">
          <h6 class="fw-bold mb-1"><i class="bi bi-moon-stars-fill me-1"></i> Night Travel Warning (After 8:00 PM)</h6>
          <p class="mb-2" style="font-size:0.75rem; line-height:1.4;">BMTC services run on reduced schedules. Dark patches reported at bus shelters. We recommend Namma Metro or pre-booked verified cabs for safety.</p>
          <div class="row pt-2 border-top border-danger g-2 text-white">
            <div class="col-sm-6 small">
              <i class="bi bi-shield-fill-check text-info me-1"></i><strong>Nearest Police:</strong><br>
              <span class="text-secondary" style="font-size:0.7rem;">${routeInfo.emergency.police}</span>
            </div>
            <div class="col-sm-6 small">
              <i class="bi bi-heart-pulse-fill text-danger me-1"></i><strong>Nearest Hospital:</strong><br>
              <span class="text-secondary" style="font-size:0.7rem;">${routeInfo.emergency.hospital}</span>
            </div>
          </div>
        </div>
      `;
    }

    let bmtcAlertsHtml = "";
    if (b1.trafficAlert !== "None" || b1.crimeAlert !== "None") {
      bmtcAlertsHtml = `
        <div class="mt-3 border-top border-secondary pt-2">
          <div class="fw-semibold text-white small mb-1"><i class="bi bi-bell-fill text-warning me-1"></i>Route Hazards:</div>
          ${b1.trafficAlert !== "None" ? `<div class="text-warning small" style="font-size:0.7rem;"><i class="bi bi-cone-striped me-1"></i>Traffic: ${b1.trafficAlert}</div>` : ""}
          ${b1.crimeAlert !== "None" ? `<div class="text-danger small" style="font-size:0.7rem;"><i class="bi bi-shield-slash me-1"></i>Safety: ${b1.crimeAlert}</div>` : ""}
        </div>
      `;
    }

    container.innerHTML = `
      ${warningHtml}
      
      <div class="row g-3">
        <div class="col-md-6">
          <div class="glass-card p-3 h-100" style="border:1px solid var(--glass-border);">
            <h6 class="text-info border-bottom border-secondary pb-2 mb-2"><i class="bi bi-bus-front-fill me-1"></i>Bus Route 1 Schedule</h6>
            <div class="small text-secondary mb-1">Bus Number: <strong class="text-white">${b1.no}</strong></div>
            <div class="small text-secondary mb-1">Route: <span class="text-white">${b1.route}</span></div>
            <div class="small text-secondary mb-1">First Bus: <span class="text-white">${b1.firstBus}</span></div>
            <div class="small text-secondary mb-1">Last Bus: <span class="text-white">${b1.lastBus}</span></div>
            <div class="small text-secondary mb-1">Frequency: <span class="text-white">${b1.freq}</span></div>
            <div class="small text-secondary mb-1">Status: <span class="badge ${runningBadge}">${busesRunning}</span></div>
            
            ${bmtcAlertsHtml}
          </div>
        </div>
        
        <div class="col-md-6">
          <div class="glass-card p-3 h-100" style="border:1px solid var(--glass-border);">
            <h6 class="text-info border-bottom border-secondary pb-2 mb-2"><i class="bi bi-bus-front-fill me-1"></i>Bus Route 2 Schedule</h6>
            <div class="small text-secondary mb-1">Bus Number: <strong class="text-white">${b2.no}</strong></div>
            <div class="small text-secondary mb-1">Route: <span class="text-white">${b2.route}</span></div>
            <div class="small text-secondary mb-1">First Bus: <span class="text-white">${b2.firstBus}</span></div>
            <div class="small text-secondary mb-1">Last Bus: <span class="text-white">${b2.lastBus}</span></div>
            <div class="small text-secondary mb-1">Frequency: <span class="text-white">${b2.freq}</span></div>
            <div class="small text-secondary mb-1">Status: <span class="badge ${runningBadge}">${busesRunning}</span></div>
          </div>
        </div>
      </div>
    `;
  }
};
window.Transport = Transport;
