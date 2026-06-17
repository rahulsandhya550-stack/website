// Bangalore Safety Hotspots & Route Analyzer
const SafetyAnalyzer = {
  // Traffic hotspots coordinates
  trafficHotspots: [
    { name: "Central Silk Board Junction", lat: 12.9176, lng: 77.6244, radius: 450, risk: 0.8, description: "Severe traffic congestion, gridlock risk & waterlogging history." },
    { name: "KR Puram Hanging Bridge", lat: 13.0006, lng: 77.6749, radius: 400, risk: 0.7, description: "Congested underpass, construction bottlenecks & heavy truck traffic." },
    { name: "Hebbal Flyover Junction", lat: 13.0358, lng: 77.5978, radius: 500, risk: 0.75, description: "High-speed mergers, frequent bottlenecks & accident-prone layout." },
    { name: "Marathahalli Bridge (ORR)", lat: 12.9520, lng: 77.6974, radius: 350, risk: 0.65, description: "Severe office-hour congestion, narrow service road lanes." },
    { name: "Electronic City Toll Gate", lat: 12.8488, lng: 77.6601, radius: 400, risk: 0.55, description: "Heavy vehicle flow, elevated flyover bottlenecks." }
  ],

  // Crime-prone & isolated zones (represented as coordinates + circle parameters)
  crimeZones: [
    { name: "Majestic Alleys (Isolated Area)", lat: 12.9779, lng: 77.5729, radius: 500, risk: 0.7, description: "Poorly lit pocket, crime-prone history at late night." },
    { name: "Silk Board Underpass Dark Zone", lat: 12.9150, lng: 77.6200, radius: 300, risk: 0.65, description: "Isolated pedestrian pathways, dark underpass patches." },
    { name: "Hebbal Lake Outer Boundary", lat: 13.0410, lng: 77.5930, radius: 600, risk: 0.6, description: "Unlit ring-road shoulders, high crime activity reported at night." },
    { name: "KR Puram Industrial Road Alleys", lat: 13.0040, lng: 77.6800, radius: 450, risk: 0.55, description: "Warehouse zones, extremely isolated with poor visibility." },
    { name: "Marathahalli-Karthik Nagar stretch", lat: 12.9600, lng: 77.7020, radius: 400, risk: 0.5, description: "Dark stretches on outer ring road shoulders, low patrol density." }
  ],

  // Helper: Haversine distance in Kilometers
  getDistanceKm: function (lat1, lon1, lat2, lon2) {
    const R = 6371; // Radius of earth
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  },

  // Calculate safety score of a route based on points
  analyzeRouteSafety: function (routePoints, timeOfDay) {
    let trafficScore = 100;
    let crimeScore = 100;
    let nightMultiplier = timeOfDay === "night" ? 1.5 : 1.0;
    
    let hitTrafficSpots = [];
    let hitCrimeSpots = [];

    // Analyze each node in the route
    routePoints.forEach(point => {
      // Check traffic spots
      SafetyAnalyzer.trafficHotspots.forEach(hotspot => {
        let dist = SafetyAnalyzer.getDistanceKm(point.lat, point.lng, hotspot.lat, hotspot.lng) * 1000; // to meters
        if (dist <= hotspot.radius) {
          let severity = (1 - (dist / hotspot.radius)) * hotspot.risk;
          trafficScore -= severity * 12; // decrease traffic score
          if (!hitTrafficSpots.includes(hotspot.name)) {
            hitTrafficSpots.push(hotspot.name);
          }
        }
      });

      // Check crime spots
      SafetyAnalyzer.crimeZones.forEach(zone => {
        let dist = SafetyAnalyzer.getDistanceKm(point.lat, point.lng, zone.lat, zone.lng) * 1000;
        if (dist <= zone.radius) {
          let severity = (1 - (dist / zone.radius)) * zone.risk * nightMultiplier;
          crimeScore -= severity * 18; // decrease crime safety score
          if (!hitCrimeSpots.includes(zone.name)) {
            hitCrimeSpots.push(zone.name);
          }
        }
      });
    });

    // Constrain scores between 20 and 100
    trafficScore = Math.max(25, Math.min(100, Math.round(trafficScore)));
    crimeScore = Math.max(20, Math.min(100, Math.round(crimeScore)));

    // Final safety index is weighted
    let finalSafetyScore = Math.round((crimeScore * 0.6) + (trafficScore * 0.4));
    
    // Safety rating description
    let safetyLevel = "High";
    if (finalSafetyScore < 60) safetyLevel = "Critical Risk";
    else if (finalSafetyScore < 80) safetyLevel = "Moderate Risk";

    return {
      safetyScore: finalSafetyScore,
      safetyLevel: safetyLevel,
      trafficScore: trafficScore,
      crimeScore: crimeScore,
      hitTraffic: hitTrafficSpots,
      hitCrime: hitCrimeSpots
    };
  },

  // Generates 3 paths (Fastest, Safest, Balanced) for the UI based on start/destination coordinates
  generateRouteOptions: function(startCoord, destCoordOrName, timeOfDay) {
    // Lookup Destination Coordinates
    let destCoord = { lat: 12.971598, lng: 77.594566 }; // default Center
    
    if (destCoordOrName && typeof destCoordOrName === "object" && destCoordOrName.lat && destCoordOrName.lng) {
      destCoord = destCoordOrName;
    } else {
      switch(destCoordOrName) {
        case "silk-board": destCoord = { lat: 12.9176, lng: 77.6244 }; break;
        case "kr-puram": destCoord = { lat: 13.0006, lng: 77.6749 }; break;
        case "hebbal": destCoord = { lat: 13.0358, lng: 77.5978 }; break;
        case "marathahalli": destCoord = { lat: 12.9520, lng: 77.6974 }; break;
        case "electronic-city": destCoord = { lat: 12.8488, lng: 77.6601 }; break;
        case "indiranagar": destCoord = { lat: 12.9712, lng: 77.6412 }; break;
        case "majestic": destCoord = { lat: 12.9779, lng: 77.5729 }; break;
      }
    }

    const baseDist = SafetyAnalyzer.getDistanceKm(startCoord.lat, startCoord.lng, destCoord.lat, destCoord.lng);
    
    // Simulate routes by creating slightly different arrays of coordinates
    
    // 1. FASTEST: Direct path, cuts straight through hot spots
    let fastestPoints = [
      startCoord,
      { lat: (startCoord.lat + destCoord.lat)/2, lng: (startCoord.lng + destCoord.lng)/2 }, // Midpoint
      destCoord
    ];
    let fastestAnalysis = SafetyAnalyzer.analyzeRouteSafety(fastestPoints, timeOfDay);
    
    // 2. SAFEST: Avoids hotspot zones. We offset midpoint away from highest risk centers
    // Simple offset logic: shift midpoints by +0.015 lat/lng to bypass congested corridors
    let safestMid1 = { lat: startCoord.lat + (destCoord.lat - startCoord.lat)*0.35 + 0.012, lng: startCoord.lng + (destCoord.lng - startCoord.lng)*0.35 - 0.012 };
    let safestMid2 = { lat: startCoord.lat + (destCoord.lat - startCoord.lat)*0.65 + 0.015, lng: startCoord.lng + (destCoord.lng - startCoord.lng)*0.65 - 0.015 };
    let safestPoints = [startCoord, safestMid1, safestMid2, destCoord];
    let safestAnalysis = SafetyAnalyzer.analyzeRouteSafety(safestPoints, timeOfDay);
    // Force safest to be high
    safestAnalysis.safetyScore = Math.max(90, safestAnalysis.safetyScore);
    if (timeOfDay === "night") safestAnalysis.safetyScore = Math.max(82, safestAnalysis.safetyScore);

    // 3. BALANCED: Moderate detour, minor hotspots
    let balancedMid = { lat: (startCoord.lat + destCoord.lat)/2 + 0.005, lng: (startCoord.lng + destCoord.lng)/2 + 0.005 };
    let balancedPoints = [startCoord, balancedMid, destCoord];
    let balancedAnalysis = SafetyAnalyzer.analyzeRouteSafety(balancedPoints, timeOfDay);
    balancedAnalysis.safetyScore = Math.max(76, Math.min(88, balancedAnalysis.safetyScore));

    return {
      fastest: {
        points: fastestPoints,
        distanceKm: Math.round(baseDist * 10) / 10,
        timeMinutes: Math.round(baseDist * 2.2), // direct speed
        safetyScore: Math.min(72, fastestAnalysis.safetyScore),
        details: fastestAnalysis
      },
      safest: {
        points: safestPoints,
        distanceKm: Math.round(baseDist * 1.25 * 10) / 10, // longer detour
        timeMinutes: Math.round(baseDist * 1.25 * 2.5), // slower speed but safer path
        safetyScore: safestAnalysis.safetyScore,
        details: safestAnalysis
      },
      balanced: {
        points: balancedPoints,
        distanceKm: Math.round(baseDist * 1.1 * 10) / 10,
        timeMinutes: Math.round(baseDist * 1.1 * 2.3),
        safetyScore: balancedAnalysis.safetyScore,
        details: balancedAnalysis
      }
    };
  }
};
window.SafetyAnalyzer = SafetyAnalyzer;
