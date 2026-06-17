// Emergency SOS Panel and Trigger Actions
const SOS = {
  // Local list of user's emergency contacts
  contacts: [],

  // Load and bind initial states
  init: function () {
    this.loadContacts();
    this.renderHistory();
  },

  // Load user's emergency contacts from Firebase/Mock
  loadContacts: function () {
    getCurrentUser(user => {
      if (user) {
        this.contacts = user.emergencyContacts || [];
      } else {
        this.contacts = [
          { name: "Emergency Services Hotline", phone: "112", relation: "National" },
          { name: "Police Patrol Control", phone: "100", relation: "Police" }
        ];
      }
      this.renderContacts();
    });
  },

  // Render contacts inside List
  renderContacts: function () {
    const container = document.getElementById("sos-contacts-list");
    if (!container) return;

    container.innerHTML = "";

    if (this.contacts.length === 0) {
      container.innerHTML = `<p class="text-muted small text-center my-3">No emergency contacts registered yet.</p>`;
      return;
    }

    this.contacts.forEach((contact, idx) => {
      const contactHtml = `
        <div class="list-group-item bg-transparent text-white border-secondary px-0 py-3 d-flex align-items-center justify-content-between">
          <div>
            <h6 class="mb-0 fw-semibold">${contact.name}</h6>
            <small class="text-secondary d-block"><i class="bi bi-telephone text-info me-1"></i>${contact.phone} • ${contact.relation}</small>
          </div>
          <button class="btn btn-outline-danger btn-sm p-1 border-0" onclick="SOS.deleteContact(${idx})" title="Remove contact">
            <i class="bi bi-trash fs-5"></i>
          </button>
        </div>
      `;
      container.insertAdjacentHTML("beforeend", contactHtml);
    });
  },

  // Add a new contact
  addContact: function (name, phone) {
    // Basic verification
    if (!name || !phone) return;

    const newContact = {
      name: name,
      phone: phone,
      relation: "Primary Contact"
    };

    this.contacts.push(newContact);
    
    // Save back to DB
    updateEmergencyContacts(this.contacts, (result) => {
      if (result.success) {
        this.loadContacts();
        console.log("Contact added successfully.");
      } else {
        alert("Could not add emergency contact: " + result.error);
      }
    });
  },

  // Delete a contact
  deleteContact: function (idx) {
    this.contacts.splice(idx, 1);
    
    updateEmergencyContacts(this.contacts, (result) => {
      if (result.success) {
        this.loadContacts();
        console.log("Contact deleted.");
      } else {
        alert("Error removing contact: " + result.error);
      }
    });
  },

  // Trigger Panic Alarm
  trigger: function () {
    // 1. Detect location
    detectUserLocation(coords => {
      const alertedNumbers = this.contacts.map(c => c.phone);
      
      // 2. Dispatch report to DB
      logSOSAlert(coords, alertedNumbers, (result) => {
        if (result.success) {
          // Update History logs list
          this.renderHistory();

          // 3. Show Success banner
          const successBanner = document.getElementById("sos-alert-success");
          const detailsElement = document.getElementById("sos-success-details");
          
          if (successBanner) {
            successBanner.classList.remove("d-none");
            
            // Generate SMS content sample
            const msg = `EMERGENCY ALERT: SafeRoute user initiated panic signal! Location: https://maps.google.com/?q=${coords.lat},${coords.lng} - Alert dispatched to ${alertedNumbers.length} contacts.`;
            
            if (detailsElement) {
              detailsElement.innerHTML = `
                <strong>Mock Alert Dispatch Payload:</strong><br>
                <code>${msg}</code>
              `;
            }

            // increment counter
            let alertCounterVal = parseInt(document.getElementById("analytics-sos-count").textContent) || 0;
            document.getElementById("analytics-sos-count").textContent = alertCounterVal + 1;
            document.getElementById("counter-alerts").textContent = alertCounterVal + 1;

            // Clear banner automatically after 10s
            setTimeout(() => {
              successBanner.classList.add("d-none");
            }, 15000);
          }
        }
      });
    });
  },

  // Render logs of past triggers
  renderHistory: function () {
    const container = document.getElementById("sos-history-log");
    if (!container) return;

    container.innerHTML = "";

    // Fetch alerts
    let alerts = [];
    if (window.APP_CONFIG.USE_MOCK_DATABASE) {
      alerts = JSON.parse(localStorage.getItem("mock_sos_alerts")) || [];
    }
    
    if (alerts.length === 0) {
      container.innerHTML = `<p class="text-muted small text-center my-3">No emergency triggers logged in this browser.</p>`;
      return;
    }

    alerts.forEach(alert => {
      const date = new Date(alert.timestamp).toLocaleTimeString();
      const coordsText = `${alert.coordinates.lat.toFixed(4)}, ${alert.coordinates.lng.toFixed(4)}`;
      
      const logHtml = `
        <div class="d-flex align-items-center justify-content-between mb-2 p-2 border-bottom border-secondary pb-2">
          <div>
            <span class="text-danger fw-semibold small d-block"><i class="bi bi-broadcast text-danger me-1"></i> SOS TRIGGERED</span>
            <span class="text-muted small" style="font-size:0.75rem;">Coords: ${coordsText}</span>
          </div>
          <div class="text-end">
            <span class="badge bg-danger mb-1" style="font-size:0.75rem;">Dispatched</span>
            <small class="text-muted d-block" style="font-size:0.7rem;">${date}</small>
          </div>
        </div>
      `;
      container.insertAdjacentHTML("beforeend", logHtml);
    });
  }
};
window.SOS = SOS;
