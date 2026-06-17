// Database & Authentication Integration Module
let dbInstance = null;
let authInstance = null;
let isFirebaseActive = false;

// Initialize Firebase if configuration is valid and mock mode is off
function initDatabase() {
  const cfg = window.APP_CONFIG;
  if (!cfg.USE_MOCK_DATABASE && cfg.FIREBASE_CONFIG.apiKey !== "YOUR_API_KEY") {
    try {
      firebase.initializeApp(cfg.FIREBASE_CONFIG);
      dbInstance = firebase.firestore();
      authInstance = firebase.auth();
      isFirebaseActive = true;
      console.log("Firebase initialized successfully.");
    } catch (error) {
      console.error("Firebase init failed, switching to Mock database:", error);
      setupMockDatabase();
    }
  } else {
    console.log("Using Mock Database (LocalStorage fallback).");
    setupMockDatabase();
  }
}

// SETUP MOCK DATABASE SEEDS IN LOCALSTORAGE
function setupMockDatabase() {
  if (!localStorage.getItem("mock_users")) {
    localStorage.setItem("mock_users", JSON.stringify([
      {
        uid: "demo-user-123",
        name: "Bangalore Traveler",
        email: "demo@saferoute.in",
        phone: "+91 99999 88888",
        emergencyContacts: [
          { name: "Family Helpline", phone: "1091", relation: "Helpline" },
          { name: "Emergency Services", phone: "112", relation: "Government" }
        ],
        createdAt: new Date().toISOString()
      }
    ]));
  }
  
  if (!localStorage.getItem("mock_routes")) {
    localStorage.setItem("mock_routes", JSON.stringify([
      { source: "Indiranagar", destination: "Silk Board", selectedRouteType: "safest", timestamp: new Date().toISOString(), metrics: { distanceKm: 12.4, timeMinutes: 32, safetyScore: 94 } },
      { source: "Hebbal", destination: "Electronic City", selectedRouteType: "fastest", timestamp: new Date().toISOString(), metrics: { distanceKm: 28.1, timeMinutes: 52, safetyScore: 71 } },
      { source: "KR Puram", destination: "Marathahalli", selectedRouteType: "balanced", timestamp: new Date().toISOString(), metrics: { distanceKm: 8.9, timeMinutes: 20, safetyScore: 84 } }
    ]));
  }

  if (!localStorage.getItem("mock_sos_alerts")) {
    localStorage.setItem("mock_sos_alerts", JSON.stringify([]));
  }

  if (!localStorage.getItem("mock_logins")) {
    localStorage.setItem("mock_logins", JSON.stringify([
      { timestamp: new Date().toISOString(), device: navigator.userAgent, status: "Success (Demo)" }
    ]));
  }
}

// GET ACTIVE USER
function getCurrentUser(callback) {
  if (isFirebaseActive) {
    authInstance.onAuthStateChanged((user) => {
      if (user) {
        dbInstance.collection("users").doc(user.uid).get()
          .then(doc => {
            if (doc.exists) {
              callback(doc.data());
            } else {
              callback(null);
            }
          })
          .catch(() => callback(null));
      } else {
        callback(null);
      }
    });
  } else {
    const activeUid = sessionStorage.getItem("active_user_uid");
    if (activeUid) {
      const users = JSON.parse(localStorage.getItem("mock_users"));
      const user = users.find(u => u.uid === activeUid);
      callback(user || null);
    } else {
      callback(null);
    }
  }
}

// AUTHENTICATION LOGIC (Login & Register)
function authenticateUser(email, password, mode, name = "", phone = "", callback) {
  if (isFirebaseActive) {
    if (mode === "login") {
      authInstance.signInWithEmailAndPassword(email, password)
        .then((result) => {
          logLoginHistory(result.user.uid);
          callback({ success: true });
        })
        .catch(err => callback({ success: false, error: err.message }));
    } else {
      authInstance.createUserWithEmailAndPassword(email, password)
        .then((result) => {
          const userData = {
            uid: result.user.uid,
            name: name,
            email: email,
            phone: phone,
            emergencyContacts: [],
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
          };
          dbInstance.collection("users").doc(result.user.uid).set(userData)
            .then(() => {
              logLoginHistory(result.user.uid);
              callback({ success: true });
            });
        })
        .catch(err => callback({ success: false, error: err.message }));
    }
  } else {
    // MOCK AUTH
    const users = JSON.parse(localStorage.getItem("mock_users"));
    if (mode === "login") {
      // For ease of demo, any password works, if user exists. If user does not exist, we register them automatically to make demo seamless!
      let user = users.find(u => u.email === email);
      if (!user) {
        // Auto register demo user for easy trial
        user = {
          uid: "user_" + Date.now(),
          name: email.split("@")[0].toUpperCase(),
          email: email,
          phone: "+91 99999 00000",
          emergencyContacts: [{ name: "National Hotline", phone: "112", relation: "Govt" }],
          createdAt: new Date().toISOString()
        };
        users.push(user);
        localStorage.setItem("mock_users", JSON.stringify(users));
      }
      sessionStorage.setItem("active_user_uid", user.uid);
      logLoginHistory(user.uid);
      callback({ success: true, user: user });
    } else {
      let existingUser = users.find(u => u.email === email);
      if (existingUser) {
        callback({ success: false, error: "Email already exists in system." });
        return;
      }
      const newUser = {
        uid: "user_" + Date.now(),
        name: name,
        email: email,
        phone: phone,
        emergencyContacts: [],
        createdAt: new Date().toISOString()
      };
      users.push(newUser);
      localStorage.setItem("mock_users", JSON.stringify(users));
      sessionStorage.setItem("active_user_uid", newUser.uid);
      logLoginHistory(newUser.uid);
      callback({ success: true, user: newUser });
    }
  }
}

// LOG LOGIN ACTIVITY
function logLoginHistory(uid) {
  const logEntry = {
    timestamp: new Date().toISOString(),
    device: navigator.userAgent.split(")")[0] + ")",
    status: "Success"
  };
  
  if (isFirebaseActive) {
    dbInstance.collection("login_history").add({
      uid: uid,
      timestamp: firebase.firestore.FieldValue.serverTimestamp(),
      device: logEntry.device
    });
  } else {
    const logins = JSON.parse(localStorage.getItem("mock_logins")) || [];
    logins.unshift(logEntry);
    localStorage.setItem("mock_logins", JSON.stringify(logins.slice(0, 30)));
  }
}

// SAVE PROFILE DETAILS
function saveProfile(name, phone, callback) {
  getCurrentUser(user => {
    if (!user) {
      callback({ success: false, error: "Not logged in" });
      return;
    }
    
    if (isFirebaseActive) {
      dbInstance.collection("users").doc(user.uid).update({
        name: name,
        phone: phone
      }).then(() => callback({ success: true }))
        .catch(err => callback({ success: false, error: err.message }));
    } else {
      const users = JSON.parse(localStorage.getItem("mock_users"));
      const userIdx = users.findIndex(u => u.uid === user.uid);
      if (userIdx !== -1) {
        users[userIdx].name = name;
        users[userIdx].phone = phone;
        localStorage.setItem("mock_users", JSON.stringify(users));
        callback({ success: true });
      } else {
        callback({ success: false, error: "User not found" });
      }
    }
  });
}

// EMERGENCY CONTACTS MANAGEMENT
function updateEmergencyContacts(contactsList, callback) {
  getCurrentUser(user => {
    if (!user) return;
    
    if (isFirebaseActive) {
      dbInstance.collection("users").doc(user.uid).update({
        emergencyContacts: contactsList
      }).then(() => callback({ success: true }))
        .catch(err => callback({ success: false, error: err.message }));
    } else {
      const users = JSON.parse(localStorage.getItem("mock_users"));
      const userIdx = users.findIndex(u => u.uid === user.uid);
      if (userIdx !== -1) {
        users[userIdx].emergencyContacts = contactsList;
        localStorage.setItem("mock_users", JSON.stringify(users));
        callback({ success: true });
      }
    }
  });
}

// LOG ROUTE SEARCH HISTORY
function logRouteSearch(source, destination, selectedRouteType, metrics) {
  getCurrentUser(user => {
    const uid = user ? user.uid : "guest";
    const routeEntry = {
      uid: uid,
      source: source,
      destination: destination,
      selectedRouteType: selectedRouteType,
      timestamp: new Date().toISOString(),
      metrics: metrics
    };
    
    if (isFirebaseActive) {
      dbInstance.collection("route_searches").add({
        ...routeEntry,
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
      });
    } else {
      const routes = JSON.parse(localStorage.getItem("mock_routes")) || [];
      routes.unshift(routeEntry);
      localStorage.setItem("mock_routes", JSON.stringify(routes));
    }
  });
}

// LOG SOS ALERT
function logSOSAlert(coordinates, alertedNumbers, callback) {
  getCurrentUser(user => {
    const uid = user ? user.uid : "guest";
    const alertEntry = {
      id: "sos_" + Date.now(),
      uid: uid,
      timestamp: new Date().toISOString(),
      coordinates: coordinates,
      contactsAlerted: alertedNumbers,
      status: "triggered"
    };

    if (isFirebaseActive) {
      dbInstance.collection("sos_alerts").add({
        ...alertEntry,
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
      }).then(() => callback({ success: true }))
        .catch(err => callback({ success: false, error: err.message }));
    } else {
      const alerts = JSON.parse(localStorage.getItem("mock_sos_alerts")) || [];
      alerts.unshift(alertEntry);
      localStorage.setItem("mock_sos_alerts", JSON.stringify(alerts));
      callback({ success: true });
    }
  });
}

// Call init on script load
initDatabase();
