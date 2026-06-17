// AI Travel Assistant Chatbot Engine
const Chatbot = {
  // Preset AI advice responses based on keywords matching
  presetResponses: [
    {
      keywords: ["silk board", "silkboard"],
      response: "<b>Central Silk Board</b> is one of Bangalore's most traffic-dense junctions. <br><br>🚨 <b>Safety Advice:</b> Avoid this junction between 8:30 AM - 11:00 AM and 5:30 PM - 8:30 PM. In monsoon seasons, the Silk Board underpass is highly prone to severe waterlogging. <br><br>💡 <b>Safe Route Alternative:</b> If traveling North-South, opt for the Safest Route in our Planner which detours via HSR layout inner roads and bypasses the main junction merge."
    },
    {
      keywords: ["hebbal", "hebbal flyover"],
      response: "<b>Hebbal Flyover Junction</b> handles high-speed commuters entering from the Airport. <br><br>⚠️ <b>Safety Notice:</b> High merger speeds create accident-prone corridors. Avoid late night travel (after 11 PM) on foot near the flyover due to poor street lighting patches. <br><br>🚍 <b>Public Transit:</b> BMTC operates bus routes 500A and 280 regularly. They are highly active and provide safe options during day hours."
    },
    {
      keywords: ["kr puram", "krpuram", "bridge"],
      response: "<b>KR Puram Hanging Bridge</b> has active metro construction extensions nearby. <br><br>🚧 <b>Status:</b> Expect narrow lanes, slow moving construction vehicles, and dust pollution. <br><br>🛡️ <b>Safety Tips:</b> We recommend using the Purple Line Metro directly to KR Puram Station. The station includes safe passenger skywalks, avoiding the need to cross high-speed highways on foot."
    },
    {
      keywords: ["bmtc", "bus", "metro", "transit"],
      response: "Bangalore public transit is highly recommended for safety. <br><br>🚇 <b>Namma Metro:</b> Operates from 5:00 AM to 11:30 PM. It is equipped with CCTV, emergency alarms, and has a <b>95%+ Safety Rating</b>. <br><br>🚌 <b>BMTC Buses:</b> Green and Blue buses connect the Outer Ring Road. Standard routes like 500C (Banashankari to Silk Board) are highly patrolled and very cost-effective."
    },
    {
      keywords: ["weather", "rain", "monsoon"],
      response: "Bangalore monsoon triggers severe delays. <br><br>🌧️ <b>Traffic Hotspots:</b> Silk Board, Hebbal, and Outer Ring Road underpasses flood easily. <br><br>🛟 <b>Precautions:</b> Maintain high braking distance. Check the Safe Route Planner for our 'Balanced Route' which stays on higher elevation highways."
    },
    {
      keywords: ["sos", "emergency", "help"],
      response: "If you feel unsafe or encounter an emergency: <br><br>🚨 <b>Actions:</b> Press the red <b>SOS button</b> in our navigation sidebar. The system will immediately capture your coordinates and send mock emergency messages to your contacts. <br><br>📞 <b>Helplines:</b> You can call <b>112</b> (All-in-one Emergency) or <b>1091</b> (Women Helpline) directly."
    }
  ],

  // Process user chat query
  getResponse: function (userQuery) {
    const query = userQuery.toLowerCase().trim();
    
    // Find matching preset
    let matchedResponse = null;
    for (let preset of this.presetResponses) {
      const match = preset.keywords.some(keyword => query.includes(keyword));
      if (match) {
        matchedResponse = preset.response;
        break;
      }
    }

    if (matchedResponse) {
      return matchedResponse;
    }

    // Default general response
    return `
      I understand you are asking about Bangalore travel safety. Here are a few tips:
      <br><br>
      🗺️ <b>Safe Route Planner:</b> Always run the Route Planner to see the <i>Safest Route</i> which bypasses crime-prone dark zones.
      <br>
      🕒 <b>Time Factor:</b> Night travel (10 PM - 5 AM) increases risk multipliers by 1.5x. Ensure your emergency contacts are registered.
      <br>
      💬 Feel free to ask about specific places like <b>Silk Board</b>, <b>Hebbal Flyover</b>, <b>KR Puram</b>, or <b>Metro/BMTC</b> options.
    `;
  }
};
window.Chatbot = Chatbot;
