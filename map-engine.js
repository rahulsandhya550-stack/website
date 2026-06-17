// Leaflet.js Map Engine Management
let routeMap = null;
let dashboardMap = null;
let currentGPSLocation = { lat: 12.9756, lng: 77.6067 }; // Default: MG Road Bangalore
let routeLayers = {
  fastest: null,
  safest: null,
  balanced: null
};
let mapMarkers = [];

// Initialize Map Engine
function initMapEngine() {
  // 1. Initialize Route Planner Map
  if (document.getElementById("map")) {
    routeMap = L.map("map").setView([currentGPSLocation.lat, currentGPSLocation.lng], 13);
    
    // Load Dark mode tiles for premium tech aesthetic, falls back to standard if needed
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO'
    }).addTo(routeMap);

    // Initial Marker
    L.marker([currentGPSLocation.lat, currentGPSLocation.lng])
      .addTo(routeMap)
      .bindPopup("<b>Your Current Location</b>")
      .openPopup();
  }

  // 2. Initialize Dashboard Map
  if (document.getElementById("dashboard-map")) {
    dashboardMap = L.map("dashboard-map").setView([12.9716, 77.5946], 12);
    
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(dashboardMap);

    // Render Hotspots & Crime zones on Dashboard map
    renderSafetyOverlays(dashboardMap);
  }
}

// Render Risk Overlays (Crime Circles & Traffic Circles)
function renderSafetyOverlays(mapObj) {
  if (!mapObj) return;

  // Traffic Hotspots (Orange)
  SafetyAnalyzer.trafficHotspots.forEach(hotspot => {
    L.circle([hotspot.lat, hotspot.lng], {
      color: '#F59E0B',
      fillColor: '#F59E0B',
      fillOpacity: 0.2,
      radius: hotspot.radius
    }).addTo(mapObj).bindPopup(`
      <b style="color:#F59E0B;"><i class="bi bi-cone-striped"></i> ${hotspot.name}</b><br>
      ${hotspot.description}<br>
      <span class="badge bg-warning text-dark mt-1">Risk Score: ${Math.round(hotspot.risk * 100)}%</span>
    `);
  });

  // Crime Zones (Red)
  SafetyAnalyzer.crimeZones.forEach(zone => {
    L.circle([zone.lat, zone.lng], {
      color: '#EF4444',
      fillColor: '#EF4444',
      fillOpacity: 0.25,
      radius: zone.radius
    }).addTo(mapObj).bindPopup(`
      <b style="color:#EF4444;"><i class="bi bi-shield-slash-fill"></i> ${zone.name}</b><br>
      ${zone.description}<br>
      <span class="badge bg-danger mt-1">Crime Risk Index: ${Math.round(zone.risk * 100)}%</span>
    `);
  });
}

// Reverse geocode using Nominatim API with fallback mocks for Bengaluru
function reverseGeocodeNominatim(lat, lng, callback) {
  const isNearBengaluru = lat > 12.75 && lat < 13.15 && lng > 77.35 && lng < 77.85;
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`;

  fetch(url, {
    headers: {
      'User-Agent': 'SafeRouteBangaloreApp/1.0',
      'Accept-Language': 'en'
    }
  })
  .then(res => {
    if (!res.ok) throw new Error("HTTP status " + res.status);
    return res.json();
  })
  .then(data => {
    if (data && data.address) {
      const addr = data.address;
      
      // Extract parts
      let street = addr.road || addr.pedestrian || addr.suburb || addr.neighbourhood || "";
      let area = addr.suburb || addr.neighbourhood || addr.city_district || addr.subdistrict || "";
      let city = addr.city || addr.town || addr.county || "Bengaluru";
      let state = addr.state || "Karnataka";
      let pincode = addr.postcode || "";
      let country = addr.country || "India";

      if (street === area) {
        street = addr.road || addr.pedestrian || "";
      }

      if (isNearBengaluru) {
        city = "Bengaluru";
        state = "Karnataka";
      }

      const formattedAddress = [
        street,
        area,
        city,
        state,
        pincode,
        country
      ].filter(Boolean).join(", ");

      callback({ success: true, address: formattedAddress });
    } else {
      callback({ success: false });
    }
  })
  .catch(err => {
    console.warn("Nominatim reverse geocoding failed, trying mock fallback:", err);
    if (isNearBengaluru) {
      let mockAddr = "Mahatma Gandhi Road, Ashok Nagar, Bengaluru, Karnataka, 560001, India";
      
      if (Math.abs(lat - 12.9176) < 0.02 && Math.abs(lng - 77.6244) < 0.02) {
        mockAddr = "Outer Ring Road, Sector 6, HSR Layout, Bengaluru, Karnataka, 560068, India";
      } else if (Math.abs(lat - 12.9712) < 0.02 && Math.abs(lng - 77.6412) < 0.02) {
        mockAddr = "100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru, Karnataka, 560038, India";
      } else if (Math.abs(lat - 12.9779) < 0.02 && Math.abs(lng - 77.5729) < 0.02) {
        mockAddr = "KSR Station Road, Majestic, Bengaluru, Karnataka, 560009, India";
      }
      callback({ success: true, address: mockAddr });
    } else {
      callback({ success: false });
    }
  });
}

// Capture current location using Geolocation API and reverse geocode address
function detectUserLocation(callback) {
  const sourceInput = document.getElementById("route-source");
  const errorMsgEl = document.getElementById("location-error-msg");
  const updateIcon = document.getElementById("update-location-icon");

  if (sourceInput) {
    sourceInput.value = "Fetching GPS coordinates...";
  }
  if (errorMsgEl) {
    errorMsgEl.classList.add("d-none");
    errorMsgEl.textContent = "";
  }
  if (updateIcon) {
    updateIcon.className = "spinner-border spinner-border-sm text-info";
  }

  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        currentGPSLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        console.log("GPS Location acquired:", currentGPSLocation);

        if (sourceInput) {
          sourceInput.value = "Resolving street address...";
        }

        reverseGeocodeNominatim(currentGPSLocation.lat, currentGPSLocation.lng, (geoRes) => {
          if (updateIcon) {
            updateIcon.className = "bi bi-arrow-clockwise text-info";
          }
          
          if (geoRes.success) {
            if (sourceInput) {
              sourceInput.value = geoRes.address;
            }
            if (callback) callback(currentGPSLocation, geoRes.address);
          } else {
            const rawCoordsText = `Coordinates: ${currentGPSLocation.lat.toFixed(4)}, ${currentGPSLocation.lng.toFixed(4)}`;
            if (sourceInput) {
              sourceInput.value = rawCoordsText;
            }
            if (errorMsgEl) {
              errorMsgEl.classList.remove("d-none");
              errorMsgEl.textContent = "Unable to fetch street name. Showing coordinates.";
            }
            if (callback) callback(currentGPSLocation, rawCoordsText);
          }
        });
      },
      (error) => {
        console.warn("Geolocation failed, using default coordinates.", error);
        if (updateIcon) {
          updateIcon.className = "bi bi-arrow-clockwise text-info";
        }
        
        let errMsg = "GPS unavailable. ";
        if (error.code === error.PERMISSION_DENIED) {
          errMsg += "Permission denied.";
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          errMsg += "Position unavailable.";
        } else if (error.code === error.TIMEOUT) {
          errMsg += "Request timed out.";
        } else {
          errMsg += error.message;
        }

        // Default Central Bengaluru coordinate
        currentGPSLocation = { lat: 12.9716, lng: 77.5946 };
        const rawCoordsText = `Coordinates: ${currentGPSLocation.lat.toFixed(4)}, ${currentGPSLocation.lng.toFixed(4)}`;
        
        if (sourceInput) {
          sourceInput.value = rawCoordsText;
        }
        if (errorMsgEl) {
          errorMsgEl.classList.remove("d-none");
          errorMsgEl.textContent = `${errMsg} Showing default coordinates.`;
        }
        
        if (callback) callback(currentGPSLocation, rawCoordsText);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  } else {
    console.warn("Browser Geolocation not supported.");
    if (updateIcon) {
      updateIcon.className = "bi bi-arrow-clockwise text-info";
    }
    
    currentGPSLocation = { lat: 12.9716, lng: 77.5946 };
    const rawCoordsText = `Coordinates: ${currentGPSLocation.lat.toFixed(4)}, ${currentGPSLocation.lng.toFixed(4)}`;
    
    if (sourceInput) {
      sourceInput.value = rawCoordsText;
    }
    if (errorMsgEl) {
      errorMsgEl.classList.remove("d-none");
      errorMsgEl.textContent = "Browser Geolocation not supported. Showing default coordinates.";
    }
    
    if (callback) callback(currentGPSLocation, rawCoordsText);
  }
}

// Clear all map route overlays and pin markers
function clearMapOverlays() {
  // Clear Polylines
  Object.keys(routeLayers).forEach(key => {
    if (routeLayers[key]) {
      routeMap.removeLayer(routeLayers[key]);
      routeLayers[key] = null;
    }
  });

  // Clear Pin markers
  mapMarkers.forEach(marker => {
    routeMap.removeLayer(marker);
  });
  mapMarkers = [];
}

// Render and animate route options on the routeMap
function renderRoutePolylines(routes) {
  if (!routeMap) return;

  clearMapOverlays();

  // Draw starting pin
  const startMarker = L.marker([currentGPSLocation.lat, currentGPSLocation.lng])
    .addTo(routeMap)
    .bindPopup("<b>Starting Location</b>");
  mapMarkers.push(startMarker);

  // Draw Destination pin
  const destPoints = routes.safest.points;
  const destCoord = destPoints[destPoints.length - 1];
  const destMarker = L.marker([destCoord.lat, destCoord.lng])
    .addTo(routeMap)
    .bindPopup("<b>Selected Destination</b>");
  mapMarkers.push(destMarker);

  // Draw paths: Fastest (Orange), Safest (Emerald Green), Balanced (Blue)
  
  // 1. Fastest path
  const fastestCoords = routes.fastest.points.map(p => [p.lat, p.lng]);
  routeLayers.fastest = L.polyline(fastestCoords, {
    color: '#F59E0B',
    weight: 6,
    opacity: 0.6,
    dashArray: '5, 10' // dashed to show traffic
  }).addTo(routeMap).bindTooltip("Fastest Route", { permanent: false });

  // 2. Safest path
  const safestCoords = routes.safest.points.map(p => [p.lat, p.lng]);
  routeLayers.safest = L.polyline(safestCoords, {
    color: '#10B981',
    weight: 7,
    opacity: 0.85
  }).addTo(routeMap).bindTooltip("Safest Route", { permanent: false });

  // 3. Balanced path
  const balancedCoords = routes.balanced.points.map(p => [p.lat, p.lng]);
  routeLayers.balanced = L.polyline(balancedCoords, {
    color: '#3B82F6',
    weight: 5,
    opacity: 0.7,
    dashArray: '1, 5'
  }).addTo(routeMap).bindTooltip("Balanced Route", { permanent: false });

  // Add all hazard indicators
  renderSafetyOverlays(routeMap);

  // Fit map boundaries to accommodate entire route
  const bounds = L.latLngBounds([
    [currentGPSLocation.lat, currentGPSLocation.lng],
    [destCoord.lat, destCoord.lng]
  ]);
  routeMap.fitBounds(bounds, { padding: [50, 50] });
}

// Highlight specific route clicked by user in Route Planner panel
function highlightRoute(type) {
  Object.keys(routeLayers).forEach(key => {
    if (!routeLayers[key]) return;
    
    if (key === type) {
      routeLayers[key].setStyle({ weight: 9, opacity: 1.0 });
      routeLayers[key].bringToFront();
    } else {
      routeLayers[key].setStyle({ weight: 4, opacity: 0.35 });
    }
  });
}
window.initMapEngine = initMapEngine;
window.detectUserLocation = detectUserLocation;
window.renderRoutePolylines = renderRoutePolylines;
window.highlightRoute = highlightRoute;
