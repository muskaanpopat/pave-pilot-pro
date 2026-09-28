// Enterprise-Grade Mumbai Places & GIS Dataset for INFRASCAN AI (Google Places Autocomplete Engine)

export const CATEGORIES = {
  restaurant: { id: 'restaurant', label: 'Restaurants & Cafés', icon: '🍽️', color: 'text-amber-400' },
  hospital: { id: 'hospital', label: 'Hospitals & Healthcare', icon: '🏥', color: 'text-rose-400' },
  education: { id: 'education', label: 'Colleges & Universities', icon: '🎓', color: 'text-blue-400' },
  shopping: { id: 'shopping', label: 'Shopping & Malls', icon: '🛍️', color: 'text-purple-400' },
  station: { id: 'station', label: 'Railway & Metro Stations', icon: '🚉', color: 'text-cyan-400' },
  airport: { id: 'airport', label: 'Airports & Terminals', icon: '✈️', color: 'text-rose-400' },
  landmark: { id: 'landmark', label: 'Landmarks & Attractions', icon: '🏛️', color: 'text-emerald-400' },
  locality: { id: 'locality', label: 'Localities & Neighborhoods', icon: '📍', color: 'text-slate-300' },
  highway: { id: 'highway', label: 'Expressways & Highways', icon: '🛣️', color: 'text-purple-400' }
};

export const POPULAR_LOCATIONS = [
  // RESTAURANTS & FAMOUS FOOD OUTLETS
  { id: 'gurukrupa', name: 'Gurukrupa Restaurant', sub: 'Famous Chole Bhature & Snacks', category: 'restaurant', area: 'Sion', rating: '4.4', coords: [19.0380, 72.8625], aliases: ['guru', 'gurukrupa', 'sion food'] },
  { id: 'a1samosa', name: 'A1 Samosa', sub: 'Iconic Samosa & Street Food Outlet', category: 'restaurant', area: 'Sion', rating: '4.5', coords: [19.0375, 72.8618], aliases: ['a1', 'a1 samosa', 'samosa sion'] },
  { id: 'ramashraya', name: 'Ram Ashraya', sub: 'Legendary South Indian Breakfast', category: 'restaurant', area: 'Matunga', rating: '4.6', coords: [19.0275, 72.8510], aliases: ['ram', 'ram ashraya', 'matunga dosa'] },
  { id: 'cafemadras', name: 'Café Madras', sub: 'Authentic Filter Coffee & Idli Podi', category: 'restaurant', area: 'Matunga', rating: '4.7', coords: [19.0285, 72.8530], aliases: ['cafe', 'madras', 'cafe madras'] },
  { id: 'aryabhavan', name: 'Arya Bhavan', sub: 'Traditional Udupi & Tiffin Services', category: 'restaurant', area: 'Matunga', rating: '4.5', coords: [19.0268, 72.8522], aliases: ['arya', 'arya bhavan'] },
  { id: 'manislunch', name: 'Mani\'s Lunch Home', sub: 'Classic South Indian Thali & Meals', category: 'restaurant', area: 'Matunga', rating: '4.6', coords: [19.0290, 72.8505], aliases: ['mani', 'manis', 'manis lunch home'] },
  { id: 'bademiya', name: 'Bademiya', sub: 'Famous Late Night Kebabs & Rolls', category: 'restaurant', area: 'Colaba', rating: '4.3', coords: [18.9230, 72.8315], aliases: ['bade', 'bademiya', 'colaba kebabs'] },
  { id: 'britannia', name: 'Britannia & Co.', sub: 'Heritage Parsi Berry Pulav & Cutlets', category: 'restaurant', area: 'Fort', rating: '4.5', coords: [18.9355, 72.8390], aliases: ['brit', 'britannia', 'parsi cafe'] },
  { id: 'trishna', name: 'Trishna', sub: 'World-Renowned Butter Garlic Crab', category: 'restaurant', area: 'Fort', rating: '4.4', coords: [18.9270, 72.8335], aliases: ['trish', 'trishna', 'fort seafood'] },
  { id: 'pizzabythebay', name: 'Pizza By The Bay', sub: 'Oceanfront Dining & Gourmet Pizzas', category: 'restaurant', area: 'Marine Drive', rating: '4.5', coords: [18.9340, 72.8240], aliases: ['pizza', 'pizza by the bay', 'marine drive pizza'] },

  // HOSPITALS & HEALTHCARE
  { id: 'kjsomaiyahospital', name: 'K J Somaiya Hospital & Research Centre', sub: 'Super Speciality Hospital', category: 'hospital', area: 'Sion / Ayurvihar', rating: '4.4', coords: [19.0480, 72.8750], aliases: ['somaiya', 'kj somaiya hospital', 'somaiya sion'] },
  { id: 'sionhospital', name: 'Sion Hospital (LTMG)', sub: 'Lokmanya Tilak Municipal Medical College', category: 'hospital', area: 'Sion', rating: '4.3', coords: [19.0360, 72.8600], aliases: ['sion hospital', 'ltmg hospital'] },
  { id: 'kemhospital', name: 'KEM Hospital', sub: 'King Edward Memorial Hospital', category: 'hospital', area: 'Parel', rating: '4.4', coords: [19.0020, 72.8420], aliases: ['kem', 'kem hospital', 'parel hospital'] },
  { id: 'hindujahospital', name: 'Hinduja Hospital', sub: 'P. D. Hinduja National Hospital', category: 'hospital', area: 'Mahim', rating: '4.6', coords: [19.0340, 72.8370], aliases: ['hinduja', 'hinduja hospital', 'mahim hospital'] },
  { id: 'lilavatihospital', name: 'Lilavati Hospital & Research Centre', sub: 'Multi Speciality Healthcare Center', category: 'hospital', area: 'Bandra West', rating: '4.5', coords: [19.0520, 72.8280], aliases: ['lila', 'lilavati', 'lilavati hospital'] },
  { id: 'tatamemorial', name: 'Tata Memorial Hospital', sub: 'Premier Cancer Research & Care Institute', category: 'hospital', area: 'Parel', rating: '4.7', coords: [19.0040, 72.8435], aliases: ['tata', 'tata memorial', 'cancer hospital'] },

  // EDUCATIONAL INSTITUTIONS & UNIVERSITIES
  { id: 'kjsit', name: 'K J Somaiya Institute of Technology (KJSIT)', sub: 'Engineering College Campus', category: 'education', area: 'Sion / Ayurvihar', rating: '4.6', coords: [19.0460, 72.8730], aliases: ['somaiya', 'kjsit', 'kj somaiya institute of technology'] },
  { id: 'somaiyahcampus', name: 'Somaiya Vidyavihar University', sub: '75-Acre Educational Campus', category: 'education', area: 'Vidyavihar / Sion', rating: '4.7', coords: [19.0730, 72.8990], aliases: ['somaiya', 'somaiya vidyavihar', 'somaiya university'] },
  { id: 'kjsce', name: 'K J Somaiya College of Engineering (KJSCE)', sub: 'Autonomous Engineering College', category: 'education', area: 'Vidyavihar', rating: '4.6', coords: [19.0740, 72.9000], aliases: ['somaiya', 'kjsce', 'somaiya engineering'] },
  { id: 'vjti', name: 'VJTI (Veermata Jijabai Technological Institute)', sub: 'Historic Engineering College', category: 'education', area: 'Matunga', rating: '4.7', coords: [19.0220, 72.8560], aliases: ['vjti', 'matunga college'] },
  { id: 'iitbombay', name: 'IIT Bombay', sub: 'Indian Institute of Technology • Main Gate', category: 'education', area: 'Powai', rating: '4.8', coords: [19.1334, 72.9133], aliases: ['iit', 'iit bombay', 'powai iit'] },

  // SHOPPING MALLS & ENTERTAINMENT
  { id: 'phoenixmarketcity', name: 'Phoenix Marketcity Kurla', sub: 'Mumbai\'s Largest Shopping & Dining Mall', category: 'shopping', area: 'Kurla West', rating: '4.6', coords: [19.0860, 72.8880], aliases: ['phoenix', 'phoenix marketcity', 'kurla mall'] },
  { id: 'highstreetphoenix', name: 'High Street Phoenix', sub: 'Luxury Shopping & Commercial Complex', category: 'shopping', area: 'Lower Parel', rating: '4.7', coords: [18.9950, 72.8270], aliases: ['phoenix', 'high street phoenix', 'lower parel mall'] },
  { id: 'jioworlddrive', name: 'Jio World Drive', sub: 'Luxury Mall, Open-Air Cinema & Dining', category: 'shopping', area: 'BKC', rating: '4.6', coords: [19.0620, 72.8630], aliases: ['jio', 'jio world drive', 'bkc mall'] },
  { id: 'rcitymall', name: 'R City Mall', sub: 'Multi-Level Retail & Entertainment Hub', category: 'shopping', area: 'Ghatkopar West', rating: '4.6', coords: [19.0990, 72.9160] },
  { id: 'infinitimall', name: 'Infiniti Mall Malad', sub: 'Shopping, PVR Cinemas & Food Court', category: 'shopping', area: 'Malad West', rating: '4.5', coords: [19.1840, 72.8340] },
  { id: 'oberoimall', name: 'Oberoi Mall', sub: 'Premier Retail Hub on WEH', category: 'shopping', area: 'Goregaon East', rating: '4.6', coords: [19.1570, 72.8590] },
  { id: 'ikeanavi', name: 'IKEA Navi Mumbai', sub: 'Home Furnishing Store & Swedish Restaurant', category: 'shopping', area: 'Turbhe / Navi Mumbai', rating: '4.6', coords: [19.0760, 73.0200], aliases: ['ikea', 'ikea navi mumbai'] },

  // RAILWAY STATIONS & AIRPORTS
  { id: 'sionstation', name: 'Sion Railway Station', sub: 'Central Line Suburban Hub', category: 'station', area: 'Sion', rating: '4.2', coords: [19.0390, 72.8610], aliases: ['sion', 'sion station', 'sion railway station'] },
  { id: 'matungastation', name: 'Matunga Railway Station', sub: 'Central Line Heritage Hub', category: 'station', area: 'Matunga', rating: '4.2', coords: [19.0280, 72.8480], aliases: ['matunga', 'matunga station'] },
  { id: 'dadarstation', name: 'Dadar Railway Station', sub: 'Major Central & Western Line Interchange', category: 'station', area: 'Dadar', rating: '4.3', coords: [19.0190, 72.8420], aliases: ['dadar', 'dadar station'] },
  { id: 'kurlastation', name: 'Kurla Railway Station', sub: 'Central & Harbour Line Junction', category: 'station', area: 'Kurla', rating: '4.1', coords: [19.0650, 72.8790], aliases: ['kurla', 'kurla station'] },
  { id: 'ghatkoparmetro', name: 'Ghatkopar Metro Station', sub: 'Line 1 Metro Interchange', category: 'station', area: 'Ghatkopar', rating: '4.4', coords: [19.0860, 72.9080], aliases: ['ghatkopar', 'ghatkopar metro'] },
  { id: 'csmtstation', name: 'Chhatrapati Shivaji Maharaj Terminus (CSMT)', sub: 'UNESCO World Heritage Terminal', category: 'station', area: 'Fort / CST', rating: '4.7', coords: [18.9401, 72.8347], aliases: ['csmt', 'cst station', 'csmt station'] },
  { id: 'mumbaicentral', name: 'Mumbai Central Railway Station', sub: 'Western Railway Outstation Terminal', category: 'station', area: 'Mumbai Central', rating: '4.4', coords: [18.9690, 72.8190], aliases: ['mumbai central', 'mumbai central station'] },
  { id: 'airportt1', name: 'Chhatrapati Shivaji Maharaj Airport – T1', sub: 'Domestic Terminal 1 • Santacruz', category: 'airport', area: 'Santacruz East', rating: '4.5', coords: [19.0886, 72.8526], aliases: ['airport', 't1', 'mumbai airport t1'] },
  { id: 'airportt2', name: 'Chhatrapati Shivaji Maharaj Airport – T2', sub: 'International Terminal 2 • Sahar', category: 'airport', area: 'Andheri East', rating: '4.7', coords: [19.0896, 72.8656], aliases: ['airport', 't2', 'mumbai airport t2'] },

  // LANDMARKS & ATTRACTIONS
  { id: 'sioncircle', name: 'Sion Circle', sub: 'Major Traffic Roundabout & Transit Gate', category: 'landmark', area: 'Sion', rating: '4.5', coords: [19.0420, 72.8620], aliases: ['sion', 'sion circle'] },
  { id: 'fivegardens', name: 'Five Gardens', sub: 'Historic Circular Park Precinct', category: 'landmark', area: 'Matunga / Dadar', rating: '4.6', coords: [19.0260, 72.8550], aliases: ['five gardens', 'matunga gardens'] },
  { id: 'siddhivinayak', name: 'Siddhivinayak Temple', sub: 'Famous Ganesha Shrine', category: 'landmark', area: 'Prabhadevi', rating: '4.8', coords: [19.0169, 72.8304], aliases: ['siddhi', 'siddhivinayak'] },
  { id: 'gatewayofindia', name: 'Gateway of India', sub: 'Waterfront Monument & Ferry Terminal', category: 'landmark', area: 'Colaba', rating: '4.7', coords: [18.9220, 72.8347], aliases: ['gateway', 'gateway of india'] },
  { id: 'marinedrive', name: 'Marine Drive Promenade', sub: 'Queen\'s Necklace Seaside Arc', category: 'landmark', area: 'South Mumbai', rating: '4.8', coords: [18.9438, 72.8232], aliases: ['marine drive'] },
  { id: 'hajiali', name: 'Haji Ali Dargah', sub: 'Historic Coastal Shrine & Causeway', category: 'landmark', area: 'Worli Coast', rating: '4.6', coords: [18.9827, 72.8089], aliases: ['haji', 'haji ali'] },
  { id: 'bandrafort', name: 'Bandra Fort (Castella de Aguada)', sub: 'Coastal Fortress with Sea Link View', category: 'landmark', area: 'Bandra West', rating: '4.6', coords: [19.0410, 72.8190], aliases: ['bandra fort'] },
  { id: 'bkc', name: 'Bandra Kurla Complex (BKC)', sub: 'Commercial District & G-Block', category: 'landmark', area: 'Bandra East', rating: '4.7', coords: [19.0657, 72.8686], aliases: ['bkc'] },
  { id: 'jioworldcentre', name: 'Jio World Centre', sub: 'Convention, Exhibition & Performing Arts Hub', category: 'landmark', area: 'BKC', rating: '4.8', coords: [19.0640, 72.8660], aliases: ['jio', 'jio world centre'] },

  // LOCALITIES & NEIGHBORHOODS
  { id: 'sion', name: 'Sion', sub: 'Central Mumbai Gateway Sector', category: 'locality', area: 'Sion', rating: '4.4', coords: [19.0400, 72.8600] },
  { id: 'matunga', name: 'Matunga', sub: 'Heritage Cultural Sector', category: 'locality', area: 'Matunga', rating: '4.5', coords: [19.0270, 72.8550] },
  { id: 'dadarwest', name: 'Dadar West', sub: 'Commercial & Transit Hub', category: 'locality', area: 'Dadar', rating: '4.6', coords: [19.0220, 72.8380] },
  { id: 'bandrawest', name: 'Bandra West', sub: 'Western Suburbs • Hill Road', category: 'locality', area: 'Bandra', rating: '4.7', coords: [19.0596, 72.8295] },
  { id: 'andherieast', name: 'Andheri East', sub: 'WEH Corporate Hub', category: 'locality', area: 'Andheri', rating: '4.5', coords: [19.1197, 72.8464] },
  { id: 'kurlawest', name: 'Kurla West', sub: 'LBS Marg Sector', category: 'locality', area: 'Kurla', rating: '4.2', coords: [19.0750, 72.8770] },
  { id: 'powai', name: 'Powai', sub: 'Hiranandani Gardens & Lake', category: 'locality', area: 'Powai', rating: '4.7', coords: [19.1176, 72.9060] },
  { id: 'colaba', name: 'Colaba', sub: 'South Tip Precinct', category: 'locality', area: 'Colaba', rating: '4.6', coords: [18.9067, 72.8147] }
];

export const PRESET_ROUTES = [
  { id: 'sion-somaiya', origin: 'Gurukrupa Restaurant', destination: 'K J Somaiya Hospital & Research Centre', label: 'Gurukrupa ➔ Somaiya Hospital' },
  { id: 'matunga-vjti', origin: 'Café Madras', destination: 'VJTI (Veermata Jijabai Technological Institute)', label: 'Café Madras ➔ VJTI' },
  { id: 'dadar-sion', origin: 'Dadar West', destination: 'Sion Circle', label: 'Dadar ➔ Sion' },
  { id: 'bandra-powai', origin: 'Bandra West', destination: 'IIT Bombay', label: 'Bandra ➔ Powai' },
  { id: 'andheri-cst', origin: 'Andheri East', destination: 'Chhatrapati Shivaji Maharaj Terminus (CSMT)', label: 'Andheri ➔ CSMT' }
];

function calculateHaversine(coords1, coords2) {
  const R = 6371;
  const dLat = (coords2[0] - coords1[0]) * Math.PI / 180;
  const dLon = (coords2[1] - coords1[1]) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(coords1[0] * Math.PI / 180) * Math.cos(coords2[0] * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function generateWaypoints(start, end, deviation = 0) {
  const steps = 7;
  const waypoints = [start];
  for (let i = 1; i < steps; i++) {
    const ratio = i / steps;
    const lat = start[0] + (end[0] - start[0]) * ratio + (Math.sin(ratio * Math.PI) * deviation);
    const lng = start[1] + (end[1] - start[1]) * ratio + (Math.cos(ratio * Math.PI) * deviation * 0.5);
    waypoints.push([lat, lng]);
  }
  waypoints.push(end);
  return waypoints;
}

// DYNAMIC ROUTE ENGINE: Generates realistic Navigation Routes and Turn-by-Turn Steps
export const getDynamicRouteData = (originName, destName) => {
  const originLoc = POPULAR_LOCATIONS.find(l => l.name.toLowerCase() === originName.toLowerCase() || l.id === originName.toLowerCase()) || POPULAR_LOCATIONS[0]; // Gurukrupa default
  const destLoc = POPULAR_LOCATIONS.find(l => l.name.toLowerCase() === destName.toLowerCase() || l.id === destName.toLowerCase()) || POPULAR_LOCATIONS[10]; // Somaiya Hospital default

  const directDist = calculateHaversine(originLoc.coords, destLoc.coords);
  const baseKm = Math.max(2.5, Math.round(directDist * 1.3 * 10) / 10);

  const safestKm = Math.max(3.2, Math.round((baseKm * 1.1) * 10) / 10);
  const safestEta = Math.round(safestKm * 2.2);
  const avgSpeed = 34; // km/h
  const potholesAvoided = Math.round(safestKm * 2.5);

  const altKm = Math.round((safestKm * 0.95) * 10) / 10;
  const altEta = Math.round(altKm * 1.9);

  const riskKm = Math.round((safestKm * 0.9) * 10) / 10;
  const riskEta = Math.round(riskKm * 2.6);

  const turnByTurnSteps = [
    { step: 1, action: 'start', icon: 'Navigation', text: `Start from ${originLoc.name} (${originLoc.area || 'Sion'})`, distance: '0 m', duration: '0 min', health: 98 },
    { step: 2, action: 'straight', icon: 'ArrowUp', text: `Continue straight towards Sion Circle Roundabout`, distance: '600 m', duration: '2 min', health: 96 },
    { step: 3, action: 'right', icon: 'ArrowUpRight', text: `Turn right onto Eastern Express Highway Connector`, distance: '1.2 km', duration: '3 min', health: 94 },
    { step: 4, action: 'merge', icon: 'GitMerge', text: `Merge onto Ayurvihar Service Road`, distance: '1.0 km', duration: '2 min', health: 98 },
    { step: 5, action: 'finish', icon: 'CheckCircle2', text: `Arrived at ${destLoc.name}`, distance: '0 m', duration: 'Arrived', health: 96 }
  ];

  return {
    name: `${originLoc.name} to ${destLoc.name}`,
    originName: originLoc.name,
    destName: destLoc.name,
    originCoords: originLoc.coords,
    destCoords: destLoc.coords,
    turnByTurnSteps: turnByTurnSteps,
    routes: [
      {
        id: 'route-b',
        type: 'safest',
        name: 'Route B (Safest)',
        label: 'Recommended ⭐',
        badge: 'AI Preferred',
        distance: `${safestKm} km`,
        eta: `${safestEta} min`,
        avgSpeed: `${avgSpeed} km/h`,
        fuelEstimate: '0.4 L (₹42)',
        healthScore: 96,
        quality: 'Excellent Surface',
        potholesAvoided: potholesAvoided,
        potholeCount: 1,
        avgSeverity: 'Minor',
        confidence: '98%',
        weather: 'Clear Sky',
        traffic: 'Low Congestion',
        color: '#00FF9C', // Neon Green
        coordinates: generateWaypoints(originLoc.coords, destLoc.coords, 0.008),
        explanation: `INFRASCAN recommends this route because it avoids ${potholesAvoided} potholes, reduces exposure to severe road damage by 84%, follows recently maintained roads, and adds only 1 minute compared to the congested shortcut.`
      },
      {
        id: 'route-a',
        type: 'shortest',
        name: 'Route A (Shortest)',
        label: 'Shortest Distance',
        badge: 'High Traffic',
        distance: `${altKm} km`,
        eta: `${altEta} min`,
        avgSpeed: '28 km/h',
        fuelEstimate: '0.5 L (₹52)',
        healthScore: 74,
        quality: 'Moderate Friction',
        potholesAvoided: 3,
        potholeCount: 8,
        avgSeverity: 'Moderate',
        confidence: '95%',
        weather: 'Passing Rain',
        traffic: 'Moderate Traffic',
        color: '#00D4FF', // Cyan Blue
        coordinates: generateWaypoints(originLoc.coords, destLoc.coords, -0.006),
        explanation: `Route A is the shortest physical distance (${altKm} km), but carries exposure to 8 moderate potholes and inner market lane slowdowns.`
      },
      {
        id: 'route-c',
        type: 'avoid',
        name: 'Route C (Avoid)',
        label: 'High Risk Corridor',
        badge: '🔴 Avoid',
        distance: `${riskKm} km`,
        eta: `${riskEta} min`,
        avgSpeed: '20 km/h',
        fuelEstimate: '0.6 L (₹63)',
        healthScore: 48,
        quality: 'Critical Damage',
        potholesAvoided: 0,
        potholeCount: 16,
        avgSeverity: 'Severe',
        confidence: '92%',
        weather: 'Monsoon Waterlogging',
        traffic: 'Heavy Bottleneck',
        color: '#FF4D4F', // Danger Red
        coordinates: generateWaypoints(originLoc.coords, destLoc.coords, 0.004),
        explanation: `Sub-base water seepage with 16 deep potholes along underpass sections. High risk of rim and suspension damage.`
      }
    ]
  };
};

export const POTHOLES_DATA = [
  {
    id: 'pth-101',
    roadName: 'Sion Circle Flyover Approach near Gurukrupa',
    coords: [19.0395, 72.8620],
    severity: 'minor',
    depthCm: 3.0,
    widthCm: 20,
    detectedDate: '2026-07-25',
    detectionMethod: 'INFRASCAN AI Vision Drone #08',
    roadHealthScore: 94,
    gps: '19.0395° N, 72.8620° E',
    image: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=600&q=80',
    prediction: 'Superficial asphalt chipping. Stable condition.',
    repairStatus: 'Logged for Routine Patch'
  },
  {
    id: 'pth-102',
    roadName: 'Somaiya Ayurvihar Entry Gate',
    coords: [19.0475, 72.8745],
    severity: 'moderate',
    depthCm: 6.2,
    widthCm: 40,
    detectedDate: '2026-07-24',
    detectionMethod: 'LiDAR Smart Transit Bus Telemetry',
    roadHealthScore: 82,
    gps: '19.0475° N, 72.8745° E',
    image: 'https://images.unsplash.com/photo-1508873696983-2df515122519?auto=format&fit=crop&w=600&q=80',
    prediction: 'Surface friction degradation. Patch repair scheduled.',
    repairStatus: 'Under AI Inspection'
  }
];

export const HEALTH_HEATMAP_ZONES = [
  { center: [19.0420, 72.8620], radius: 1800, color: '#00FF9C', fillOpacity: 0.25, score: 94, status: 'Pristine Sector (Sion Circle)' },
  { center: [19.0480, 72.8750], radius: 2000, color: '#00FF9C', fillOpacity: 0.25, score: 96, status: 'Healthy Campus Road (Somaiya Ayurvihar)' }
];

export const AI_RECOMMENDATIONS = [
  { id: 'rec-1', type: 'success', title: 'Optimal Path via Sion Circle', desc: 'Direct route to K J Somaiya Hospital avoids LBS Marg construction delay.', icon: 'ShieldCheck' },
  { id: 'rec-2', type: 'info', title: 'Food & Dining Transit Corridor', desc: 'High priority green corridor serving Matunga & Sion food precincts.', icon: 'Utensils' }
];
