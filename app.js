// Main Application Controller and View State Manager
document.addEventListener("DOMContentLoaded", () => {
  // Initialize AOS (Animate on Scroll)
  AOS.init({
    duration: 800,
    easing: 'ease-in-out',
    once: true
  });

  // 1. Splash Screen Timer
  setTimeout(() => {
    const splash = document.getElementById("splash-screen");
    if (splash) {
      splash.style.opacity = "0";
      setTimeout(() => {
        splash.style.visibility = "hidden";
      }, 600);
    }
  }, 2000);

  // 2. Check Auth State on Startup
  checkAuthenticationState();

  // 3. Initialize Map Engines
  setTimeout(() => {
    initMapEngine();
    Dashboard.init();
    Transport.init();
    SOS.init();
    Analytics.init();
    detectGPSLocation();
  }, 100);
});

// CHECK USER LOGGED IN
function checkAuthenticationState() {
  getCurrentUser(user => {
    const authBox = document.getElementById("auth-container");
    if (user) {
      if (authBox) authBox.classList.remove("active");
      
      // Update UI components
      document.getElementById("user-badge-name").textContent = user.name;
      document.getElementById("profile-name").value = user.name;
      document.getElementById("profile-email").value = user.email;
      document.getElementById("profile-phone").value = user.phone;
      
      // Load user login history
      loadLoginHistoryUI();
      
      // Trigger default geolocation GPS detection
      detectGPSLocation();
    } else {
      if (authBox) authBox.classList.add("active");
    }
  });
}

// SWITCH VIEW SECTIONS (SPA Logic)
function switchView(viewId) {
  // Hide all sections
  const sections = document.querySelectorAll(".view-section");
  sections.forEach(section => section.classList.remove("active"));

  // Show selected section
  const activeSection = document.getElementById(`view-${viewId}`);
  if (activeSection) {
    activeSection.classList.add("active");
    
    // Trigger animations/re-draws for complex components
    if (viewId === "route-planner" && routeMap) {
      setTimeout(() => routeMap.invalidateSize(), 200);
    }
    if (viewId === "dashboard" && dashboardMap) {
      setTimeout(() => dashboardMap.invalidateSize(), 200);
    }
    if (viewId === "analytics") {
      Analytics.refreshData();
    }
  }

  // Update nav menu active states
  const navLinks = document.querySelectorAll(".sidebar-link");
  navLinks.forEach(link => link.classList.remove("active"));
  
  const activeLink = document.getElementById(`nav-${viewId}`);
  if (activeLink) activeLink.classList.add("active");

  // Update Title Headers
  const title = document.getElementById("view-title");
  const subtitle = document.getElementById("view-subtitle");
  
  switch(viewId) {
    case "dashboard":
      title.textContent = "Bangalore Safety Dashboard";
      subtitle.textContent = "Real-time alerts, safety indexes, and local conditions";
      break;
    case "route-planner":
      title.textContent = "Smart Route Planner";
      subtitle.textContent = "AI safe routing optimization and traffic warnings";
      break;
    case "transport":
      title.textContent = "Public Transport Assistant";
      subtitle.textContent = "Metro routes, BMTC lines, and multimodal coordination";
      break;
    case "sos":
      title.textContent = "Emergency SOS System";
      subtitle.textContent = "Instant panic alerts and location dispatching";
      break;
    case "chatbot":
      title.textContent = "AI Travel Assistant";
      subtitle.textContent = "Ask our AI guide about routes, delays, and safety rules";
      break;
    case "analytics":
      title.textContent = "System Analytics Dashboard";
      subtitle.textContent = "Usage reports, safety distributions, and route trends";
      break;
    case "profile":
      title.textContent = "User Profile Manager";
      subtitle.textContent = "Manage account, phone details, and emergency logs";
      break;
  }
}

// TOGGLE SIDEBAR (Collapse/Expand)
function toggleSidebar() {
  const sidebar = document.getElementById("sidebar");
  if (sidebar) {
    sidebar.classList.toggle("collapsed");
  }
}

// SWITCH DARK/LIGHT THEME
function toggleTheme() {
  const html = document.documentElement;
  const currentTheme = html.getAttribute("data-theme") || "dark";
  const newTheme = currentTheme === "dark" ? "light" : "dark";
  
  html.setAttribute("data-theme", newTheme);
  
  const themeIcon = document.getElementById("theme-icon");
  if (themeIcon) {
    if (newTheme === "light") {
      themeIcon.className = "bi bi-sun-fill text-warning";
    } else {
      themeIcon.className = "bi bi-moon-stars-fill text-info";
    }
  }

  // Update Leaflet tile layer style dynamically if maps are loaded
  if (routeMap) {
    routeMap.eachLayer(layer => {
      if (layer instanceof L.TileLayer) {
        routeMap.removeLayer(layer);
      }
    });
    
    const tilePattern = newTheme === "light" 
      ? 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
      : 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
      
    L.tileLayer(tilePattern, {
      attribution: '&copy; OpenStreetMap'
    }).addTo(routeMap);
  }
}

// SWITCH AUTHENTICATION TABS
function switchAuthTab(tab) {
  document.getElementById("tab-login").classList.remove("active");
  document.getElementById("tab-signup").classList.remove("active");
  document.getElementById("form-login").classList.remove("active");
  document.getElementById("form-signup").classList.remove("active");

  document.getElementById(`tab-${tab}`).classList.add("active");
  document.getElementById(`form-${tab}`).classList.add("active");
}

// HANDLE AUTHENTICATION SUBMIT
function handleAuthSubmit(e, mode) {
  e.preventDefault();
  
  if (mode === "login") {
    const email = document.getElementById("login-email").value;
    const pass = document.getElementById("login-password").value;
    
    authenticateUser(email, pass, "login", "", "", (res) => {
      if (res.success) {
        checkAuthenticationState();
      } else {
        alert("Authentication failed: " + res.error);
      }
    });
  } else {
    const name = document.getElementById("signup-name").value;
    const email = document.getElementById("signup-email").value;
    const phone = document.getElementById("signup-phone").value;
    const pass = document.getElementById("signup-password").value;

    authenticateUser(email, pass, "signup", name, phone, (res) => {
      if (res.success) {
        checkAuthenticationState();
      } else {
        alert("Signup failed: " + res.error);
      }
    });
  }
}

// DEMO QUICK ACCESS
function handleDemoAccess() {
  document.getElementById("login-email").value = "demo@saferoute.in";
  document.getElementById("login-password").value = "demo123";
  
  authenticateUser("demo@saferoute.in", "demo123", "login", "", "", (res) => {
    if (res.success) {
      checkAuthenticationState();
    }
  });
}

// HANDLE LOGOUT
function handleLogout() {
  sessionStorage.removeItem("active_user_uid");
  if (window.APP_CONFIG.USE_MOCK_DATABASE === false) {
    firebase.auth().signOut().then(() => {
      window.location.reload();
    });
  } else {
    window.location.reload();
  }
}

// GEOLOCATE & RE-DETECT GPS
function detectGPSLocation() {
  detectUserLocation(coords => {
    // Center route planner map
    if (routeMap) {
      routeMap.setView([coords.lat, coords.lng], 13);
    }
  });
}

// DETECT CHANGES IN ROUTE PLANNER DESTINATION dropdown
// Autocomplete destination logic
let selectedDestCoord = null;
let autocompleteTimeout = null;

function onDestinationInput(val) {
  const container = document.getElementById("destination-suggestions");
  if (!container) return;

  if (autocompleteTimeout) {
    clearTimeout(autocompleteTimeout);
  }

  const query = val.trim();
  if (query.length < 2) {
    container.classList.add("d-none");
    container.innerHTML = "";
    return;
  }

  autocompleteTimeout = setTimeout(() => {
    fetchSuggestions(query);
  }, 400);
}

function fetchSuggestions(query) {
  const container = document.getElementById("destination-suggestions");
  if (!container) return;

  // Bounded to Bengaluru: lat 12.75 to 13.15, lng 77.35 to 77.85
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&viewbox=77.35,12.75,77.85,13.15&bounded=1&limit=6&addressdetails=1`;

  fetch(url, {
    headers: {
      'User-Agent': 'SafeRouteBangaloreApp/1.0',
      'Accept-Language': 'en'
    }
  })
  .then(res => res.json())
  .then(data => {
    container.innerHTML = "";
    
    if (data && data.length > 0) {
      container.classList.remove("d-none");
      
      data.forEach(item => {
        const addr = item.address || {};
        const displayNameParts = item.display_name.split(",");
        const placeName = displayNameParts[0] || "Location";
        const area = addr.suburb || addr.neighbourhood || addr.city_district || displayNameParts[1] || "";
        const city = addr.city || addr.town || "Bengaluru";
        
        const suggestionItem = document.createElement("button");
        suggestionItem.type = "button";
        suggestionItem.className = "list-group-item list-group-item-action bg-transparent text-white border-0 border-bottom border-secondary text-start py-2 px-3 small";
        suggestionItem.style.transition = "background-color 0.2s";
        suggestionItem.innerHTML = `
          <div class="fw-semibold text-info" style="font-size:0.9rem;"><i class="bi bi-geo-alt me-1 text-danger"></i>${placeName}</div>
          <div class="text-secondary" style="font-size:0.75rem;">${area ? area + ", " : ""}${city}</div>
        `;
        
        suggestionItem.onmouseover = () => {
          suggestionItem.style.backgroundColor = "rgba(255, 255, 255, 0.08)";
        };
        suggestionItem.onmouseout = () => {
          suggestionItem.style.backgroundColor = "transparent";
        };

        suggestionItem.onclick = () => {
          selectSuggestion(placeName, parseFloat(item.lat), parseFloat(item.lon));
        };
        
        container.appendChild(suggestionItem);
      });
    } else {
      container.innerHTML = `<div class="p-3 text-muted small text-center">No matching Bengaluru landmarks found.</div>`;
      container.classList.remove("d-none");
    }
  })
  .catch(err => {
    console.error("Suggestions fetch error:", err);
  });
}

function selectSuggestion(name, lat, lon) {
  const input = document.getElementById("route-destination");
  const container = document.getElementById("destination-suggestions");

  if (input) {
    input.value = name;
  }
  if (container) {
    container.classList.add("d-none");
    container.innerHTML = "";
  }

  selectedDestCoord = {
    lat: lat,
    lng: lon,
    name: name
  };
}

// Close suggestions dropdown when user clicks outside
document.addEventListener("click", (e) => {
  const container = document.getElementById("destination-suggestions");
  const input = document.getElementById("route-destination");
  if (container && !container.contains(e.target) && e.target !== input) {
    container.classList.add("d-none");
  }
});

function getTransitCode(destVal) {
  const val = destVal.toLowerCase();
  if (val.includes("silk board") || val.includes("silkboard")) return "silk-board";
  if (val.includes("kr puram") || val.includes("krpuram")) return "kr-puram";
  if (val.includes("hebbal")) return "hebbal";
  if (val.includes("marathahalli")) return "marathahalli";
  if (val.includes("electronic city")) return "electronic-city";
  if (val.includes("indiranagar")) return "indiranagar";
  if (val.includes("majestic") || val.includes("ksr")) return "majestic";
  return "";
}

function resolveDestinationCoords(destVal, callback) {
  // If suggestion coordinate matches current input text
  if (selectedDestCoord && selectedDestCoord.name.toLowerCase() === destVal.toLowerCase()) {
    callback({ lat: selectedDestCoord.lat, lng: selectedDestCoord.lng });
    return;
  }

  // Otherwise, geocode custom manual input
  console.log("Geocoding custom destination:", destVal);
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(destVal)}&viewbox=77.35,12.75,77.85,13.15&bounded=1&limit=1`;
  
  fetch(url, {
    headers: { 'User-Agent': 'SafeRouteBangaloreApp/1.0' }
  })
  .then(res => res.json())
  .then(data => {
    if (data && data.length > 0) {
      callback({
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon)
      });
    } else {
      // Fallback Search
      const fallbackUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(destVal + " Bangalore")}&limit=1`;
      fetch(fallbackUrl)
      .then(res => res.json())
      .then(fbData => {
        if (fbData && fbData.length > 0) {
          callback({
            lat: parseFloat(fbData[0].lat),
            lng: parseFloat(fbData[0].lon)
          });
        } else {
          // Fallback static preset check
          const code = getTransitCode(destVal);
          if (code) {
            let coords = { lat: 12.9716, lng: 77.5946 };
            switch(code) {
              case "silk-board": coords = { lat: 12.9176, lng: 77.6244 }; break;
              case "kr-puram": coords = { lat: 13.0006, lng: 77.6749 }; break;
              case "hebbal": coords = { lat: 13.0358, lng: 77.5978 }; break;
              case "marathahalli": coords = { lat: 12.9520, lng: 77.6974 }; break;
              case "electronic-city": coords = { lat: 12.8488, lng: 77.6601 }; break;
              case "indiranagar": coords = { lat: 12.9712, lng: 77.6412 }; break;
              case "majestic": coords = { lat: 12.9779, lng: 77.5729 }; break;
            }
            callback(coords);
          } else {
            callback(null);
          }
        }
      })
      .catch(() => callback(null));
    }
  })
  .catch(() => callback(null));
}

// INITIATE ROUTE SAFETY CALCULATION
function calculateRoute() {
  const destInput = document.getElementById("route-destination");
  const destVal = destInput ? destInput.value.trim() : "";

  if (!destVal) {
    alert("Please type or select a destination in Bangalore first.");
    return;
  }

  const loader = document.getElementById("route-loader");
  if (loader) loader.classList.add("active");

  const timePref = document.getElementById("route-time-pref").value;

  resolveDestinationCoords(destVal, (coords) => {
    if (!coords) {
      if (loader) loader.classList.remove("active");
      alert("Could not find location coordinates for: " + destVal + ". Please enter a valid Bengaluru landmark.");
      return;
    }

    setTimeout(() => {
      if (loader) loader.classList.remove("active");

      // Compute route variants
      const routes = SafetyAnalyzer.generateRouteOptions(currentGPSLocation, coords, timePref);
      
      // Plot route polylines on map
      renderRoutePolylines(routes);

      // Display info options cards
      document.getElementById("route-options-container").classList.remove("d-none");

      // Fill metrics into route option cards
      document.getElementById("score-fastest").textContent = `${routes.fastest.safetyScore}% Safe`;
      document.getElementById("time-fastest").textContent = `${routes.fastest.timeMinutes}m`;
      document.getElementById("dist-fastest").textContent = `${routes.fastest.distanceKm}km`;

      document.getElementById("score-safest").textContent = `${routes.safest.safetyScore}% Safe`;
      document.getElementById("time-safest").textContent = `${routes.safest.timeMinutes}m`;
      document.getElementById("dist-safest").textContent = `${routes.safest.distanceKm}km`;

      document.getElementById("score-balanced").textContent = `${routes.balanced.safetyScore}% Safe`;
      document.getElementById("time-balanced").textContent = `${routes.balanced.timeMinutes}m`;
      document.getElementById("dist-balanced").textContent = `${routes.balanced.distanceKm}km`;

      // Highlight safest as default optimal choice
      selectVisualizedRoute("safest");

      // Save search logs to Firestore/Mock
      logRouteSearch("Current GPS Location", destVal, "safest", {
        distanceKm: routes.safest.distanceKm,
        timeMinutes: routes.safest.timeMinutes,
        safetyScore: routes.safest.safetyScore
      });

      // Suggest public transport options
      Transport.suggestTransitRoute(getTransitCode(destVal));

    }, 1500); // 1.5 seconds loading simulation
  });
}

// SELECT SPECIFIC ROAD PATH
function selectVisualizedRoute(type) {
  // Highlight active card
  document.getElementById("card-route-fastest").classList.remove("border-primary");
  document.getElementById("card-route-safest").classList.remove("border-primary");
  document.getElementById("card-route-balanced").classList.remove("border-primary");

  document.getElementById(`card-route-${type}`).classList.add("border-primary");

  // Call leaflet engine to highlight polyline
  highlightRoute(type);
}

// TRANSPORT FILTER TRIGGERS
function toggleTransitFilter(type) {
  Transport.toggleFilter(type);
}
function filterTransitData() {
  const query = document.getElementById("transit-search").value;
  Transport.renderStations(query);
}

// EMERGENCY SOS TRIGGERS
function triggerSOS() {
  SOS.trigger();
}
function addEmergencyContact(e) {
  e.preventDefault();
  const nameInput = document.getElementById("sos-contact-name");
  const phoneInput = document.getElementById("sos-contact-phone");
  
  SOS.addContact(nameInput.value, phoneInput.value);
  
  nameInput.value = "";
  phoneInput.value = "";
}

// PROFILE EDIT SUBMISSION
function saveUserProfile(e) {
  e.preventDefault();
  const name = document.getElementById("profile-name").value;
  const phone = document.getElementById("profile-phone").value;

  saveProfile(name, phone, (result) => {
    if (result.success) {
      alert("Profile data saved successfully.");
      checkAuthenticationState();
    } else {
      alert("Error saving profile details: " + result.error);
    }
  });
}

// POPULATE SECURITY ACTIVITY LOGS
function loadLoginHistoryUI() {
  const container = document.getElementById("profile-login-history");
  if (!container) return;

  container.innerHTML = "";
  
  let logins = [];
  if (window.APP_CONFIG.USE_MOCK_DATABASE) {
    logins = JSON.parse(localStorage.getItem("mock_logins")) || [];
  }

  logins.forEach(log => {
    const date = new Date(log.timestamp).toLocaleString();
    const rowHtml = `
      <tr class="border-secondary text-white small">
        <td>${date}</td>
        <td>${log.device}</td>
        <td><span class="text-success"><i class="bi bi-shield-check"></i> ${log.status}</span></td>
      </tr>
    `;
    container.insertAdjacentHTML("beforeend", rowHtml);
  });
}

// CHATBOT FUNCTIONS
function sendChatMessage(e) {
  e.preventDefault();
  const inputEl = document.getElementById("chat-user-input");
  const text = inputEl.value.trim();
  if (!text) return;

  // Render User bubble
  renderChatBubble(text, "user");
  inputEl.value = "";

  // Loader bubble
  const loaderId = "bot-loader-" + Date.now();
  renderChatBubble(`<div class="spinner-border spinner-border-sm text-info" role="status"></div>`, "bot", loaderId);

  // Heuristic reply
  setTimeout(() => {
    const loaderEl = document.getElementById(loaderId);
    if (loaderEl) loaderEl.remove();

    const reply = Chatbot.getResponse(text);
    renderChatBubble(reply, "bot");
  }, 1000);
}

function renderChatBubble(content, sender, id = "") {
  const container = document.getElementById("chat-messages");
  if (!container) return;

  const bubble = document.createElement("div");
  bubble.className = `chat-bubble ${sender} animate-slide-up`;
  if (id) bubble.id = id;
  bubble.innerHTML = content;

  container.appendChild(bubble);
  
  // scroll down
  container.scrollTop = container.scrollHeight;
}

function triggerPresetChat(query) {
  document.getElementById("chat-user-input").value = query;
  // Trigger event
  const form = document.querySelector(".chat-input-bar");
  if (form) {
    const e = new Event("submit");
    form.dispatchEvent(e);
  }
}

function clearChat() {
  const container = document.getElementById("chat-messages");
  if (container) {
    container.innerHTML = `
      <div class="chat-bubble bot">
        Hello! I am your AI Travel Assistant. Ask me anything about safe route choices, public transit in Bangalore, local weather conditions, or accident-prone zones.
      </div>
    `;
  }
}
