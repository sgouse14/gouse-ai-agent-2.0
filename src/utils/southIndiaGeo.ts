export interface LatLngPoint {
  lat: number;
  lng: number;
}

const LOCATION_CENTROIDS: Array<{ match: string; coords: LatLngPoint }> = [
  // Bangalore Wards & Industrial Corridors
  { match: 'indiranagar', coords: { lat: 12.9784, lng: 77.6408 } },
  { match: 'whitefield', coords: { lat: 12.9698, lng: 77.75 } },
  { match: 'koramangala', coords: { lat: 12.9352, lng: 77.6245 } },
  { match: 'hsr layout', coords: { lat: 12.9121, lng: 77.6446 } },
  { match: 'hsr', coords: { lat: 12.9121, lng: 77.6446 } },
  { match: 'jayanagar', coords: { lat: 12.9308, lng: 77.5838 } },
  { match: 'jp nagar', coords: { lat: 12.9063, lng: 77.5857 } },
  { match: 'sadashivanagar', coords: { lat: 13.0068, lng: 77.5813 } },
  { match: 'malleshwaram', coords: { lat: 13.0055, lng: 77.5692 } },
  { match: 'hebbal', coords: { lat: 13.0354, lng: 77.5988 } },
  { match: 'yelahanka', coords: { lat: 13.1007, lng: 77.5963 } },
  { match: 'devanahalli', coords: { lat: 13.2473, lng: 77.7131 } },
  { match: 'electronic city', coords: { lat: 12.8452, lng: 77.6602 } },
  { match: 'sarjapur', coords: { lat: 12.9096, lng: 77.6871 } },
  { match: 'marathahalli', coords: { lat: 12.9591, lng: 77.6974 } },
  { match: 'bellandur', coords: { lat: 12.9279, lng: 77.6762 } },
  { match: 'bannerghatta', coords: { lat: 12.8893, lng: 77.5969 } },
  { match: 'rajajinagar', coords: { lat: 12.9915, lng: 77.5528 } },
  { match: 'peenya', coords: { lat: 13.0285, lng: 77.5197 } },
  { match: 'mahalakshmi layout', coords: { lat: 13.0159, lng: 77.5481 } },
  { match: 'jb kaval', coords: { lat: 13.0159, lng: 77.5481 } },
  { match: '560096', coords: { lat: 13.0159, lng: 77.5481 } },
  { match: 'raksha', coords: { lat: 13.0159, lng: 77.5481 } },
  { match: 'yeshwanthpur', coords: { lat: 13.0195, lng: 77.5448 } },
  { match: 'bommasandra', coords: { lat: 12.8168, lng: 77.6964 } },
  { match: 'kr puram', coords: { lat: 13.0012, lng: 77.6952 } },
  { match: 'kengeri', coords: { lat: 12.9077, lng: 77.482 } },
  { match: 'banashankari', coords: { lat: 12.9255, lng: 77.5468 } },
  { match: 'frazer town', coords: { lat: 12.9977, lng: 77.6142 } },
  { match: 'hennur', coords: { lat: 13.0358, lng: 77.6382 } },
  { match: 'jakkur', coords: { lat: 13.0785, lng: 77.6064 } },
  { match: 'nelamangala', coords: { lat: 13.0998, lng: 77.3924 } },
  { match: 'jigani', coords: { lat: 12.7824, lng: 77.6416 } },
  { match: 'hoskote', coords: { lat: 13.0707, lng: 77.7982 } },
  { match: 'kanakapura', coords: { lat: 12.8742, lng: 77.5446 } },
  { match: 'doddaballapur', coords: { lat: 13.2932, lng: 77.5378 } },
  { match: 'attibele', coords: { lat: 12.7793, lng: 77.7706 } },
  { match: 'richmond town', coords: { lat: 12.9659, lng: 77.6012 } },
  { match: 'kalasipalyam', coords: { lat: 12.9592, lng: 77.575 } },
  { match: 'brookefield', coords: { lat: 12.9662, lng: 77.7171 } },
  { match: 'jayamahal', coords: { lat: 13.0005, lng: 77.5956 } },
  { match: 'residency road', coords: { lat: 12.9718, lng: 77.6048 } },
  { match: 'sanjay nagar', coords: { lat: 13.0345, lng: 77.5772 } },
  { match: 'vidyaranyapura', coords: { lat: 13.0774, lng: 77.5594 } },
  { match: 'vasanth nagar', coords: { lat: 12.9927, lng: 77.5867 } },
  { match: 'shankarapuram', coords: { lat: 12.9504, lng: 77.5707 } },
  { match: 'basavanagudi', coords: { lat: 12.9406, lng: 77.5738 } },
  { match: 'brunton road', coords: { lat: 12.9718, lng: 77.6144 } },
  { match: 'ulsoor', coords: { lat: 12.9765, lng: 77.6203 } },
  { match: 'ashok nagar', coords: { lat: 12.9688, lng: 77.6064 } },
  { match: 'infantry road', coords: { lat: 12.9799, lng: 77.5994 } },
  { match: 'cubbon road', coords: { lat: 12.9788, lng: 77.6031 } },
  { match: 'tasker town', coords: { lat: 12.9826, lng: 77.6034 } },
  { match: 'race course road', coords: { lat: 12.9822, lng: 77.5812 } },
  { match: 'm.g. road', coords: { lat: 12.9746, lng: 77.6096 } },
  { match: 'mg road', coords: { lat: 12.9746, lng: 77.6096 } },

  // South India Major Hubs
  { match: 'mysore', coords: { lat: 12.2958, lng: 76.6394 } },
  { match: 'mangalore', coords: { lat: 12.9141, lng: 74.856 } },
  { match: 'hubli', coords: { lat: 15.3647, lng: 75.124 } },
  { match: 'belagavi', coords: { lat: 15.8497, lng: 74.4977 } },
  { match: 'shivamogga', coords: { lat: 13.9299, lng: 75.5681 } },
  { match: 'tumakuru', coords: { lat: 13.3379, lng: 77.1173 } },
  { match: 'udupi', coords: { lat: 13.3409, lng: 74.7421 } },
  { match: 'ballari', coords: { lat: 15.1394, lng: 76.9214 } },

  { match: 'besant nagar', coords: { lat: 13.0003, lng: 80.2667 } },
  { match: 'thiruvanmiyur', coords: { lat: 12.9866, lng: 80.2588 } },
  { match: 'chennai', coords: { lat: 13.0827, lng: 80.2707 } },
  { match: 'coimbatore', coords: { lat: 11.0168, lng: 76.9558 } },
  { match: 'madurai', coords: { lat: 9.9252, lng: 78.1198 } },
  { match: 'salem', coords: { lat: 11.6643, lng: 78.146 } },
  { match: 'tiruchirappalli', coords: { lat: 10.7905, lng: 78.7047 } },
  { match: 'hosur', coords: { lat: 12.7409, lng: 77.8253 } },
  { match: 'erode', coords: { lat: 11.341, lng: 77.7172 } },
  { match: 'puducherry', coords: { lat: 11.9416, lng: 79.8083 } },

  { match: 'banjara hills', coords: { lat: 17.4193, lng: 78.4487 } },
  { match: 'hyderabad', coords: { lat: 17.385, lng: 78.4867 } },
  { match: 'nacharam', coords: { lat: 17.4326, lng: 78.5546 } },
  { match: 'madhapur', coords: { lat: 17.4486, lng: 78.3908 } },
  { match: 'secunderabad', coords: { lat: 17.4399, lng: 78.4983 } },
  { match: 'warangal', coords: { lat: 17.9689, lng: 79.5941 } },

  { match: 'visakhapatnam', coords: { lat: 17.6868, lng: 83.2185 } },
  { match: 'vijayawada', coords: { lat: 16.5062, lng: 80.648 } },
  { match: 'tirupati', coords: { lat: 13.6288, lng: 79.4192 } },
  { match: 'guntur', coords: { lat: 16.3067, lng: 80.4365 } },

  { match: 'kochi', coords: { lat: 9.9312, lng: 76.2673 } },
  { match: 'kakkanad', coords: { lat: 10.0159, lng: 76.3419 } },
  { match: 'thiruvananthapuram', coords: { lat: 8.5241, lng: 76.9366 } },
  { match: 'kozhikode', coords: { lat: 11.2588, lng: 75.7804 } },
  { match: 'thrissur', coords: { lat: 10.5276, lng: 76.2144 } },

  { match: 'bangalore', coords: { lat: 12.9716, lng: 77.5946 } },
  { match: 'bengaluru', coords: { lat: 12.9716, lng: 77.5946 } },
];

export function resolveSouthIndiaCoords(locationText: string, seed = 0): LatLngPoint {
  const lower = (locationText || '').toLowerCase();
  let base: LatLngPoint = { lat: 12.9716, lng: 77.5946 };
  for (const entry of LOCATION_CENTROIDS) {
    if (lower.includes(entry.match)) {
      base = entry.coords;
      break;
    }
  }
  // Small deterministic jitter (~300m–900m) so pins in the same neighborhood don't overlap
  const angle = ((seed * 137.5) % 360) * (Math.PI / 180);
  const radius = seed === 0 ? 0 : 0.004 + (seed % 5) * 0.0018;
  return {
    lat: Number((base.lat + Math.sin(angle) * radius).toFixed(5)),
    lng: Number((base.lng + Math.cos(angle) * radius).toFixed(5)),
  };
}

export function formatPhoneToWhatsAppDigits(phone: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  if (digits.startsWith('0') && digits.length === 11) return `91${digits.slice(1)}`;
  return digits;
}

export function buildGoogleMapsSearchUrl(companyOrName: string, locationText: string): string {
  const query = [companyOrName, locationText].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
