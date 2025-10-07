// Dynamic pricing utility for cars and houses
// This replaces the hardcoded 1000 GNF minimum with dynamic pricing based on item characteristics

export const calculateCarPrice = (carData) => {
  if (!carData) return 1000; // Fallback minimum
  
  const basePrice = 1500; // Base price for cars
  let multiplier = 1;
  
  // Brand-based pricing multipliers
  const brandMultipliers = {
    // Luxury brands
    'mercedes': 2.5,
    'bmw': 2.3,
    'audi': 2.2,
    'lexus': 2.1,
    'porsche': 3.0,
    'tesla': 2.8,
    
    // Premium brands
    'volvo': 1.8,
    'infiniti': 1.7,
    'acura': 1.6,
    'cadillac': 1.8,
    'jaguar': 2.2,
    'land rover': 2.0,
    
    // Popular brands
    'toyota': 1.3,
    'honda': 1.3,
    'nissan': 1.2,
    'mazda': 1.2,
    'subaru': 1.4,
    'volkswagen': 1.3,
    'ford': 1.2,
    'chevrolet': 1.1,
    'hyundai': 1.1,
    'kia': 1.0,
    
    // Economy brands
    'suzuki': 0.9,
    'mitsubishi': 0.9,
    'daihatsu': 0.8,
    'peugeot': 1.0,
    'renault': 0.9,
    'citroen': 0.9,
    
    // Default for unknown brands
    'default': 1.0
  };
  
  // Get brand multiplier
  const brand = carData.brand?.toLowerCase() || '';
  multiplier *= brandMultipliers[brand] || brandMultipliers.default;
  
  // Year-based pricing (newer cars cost more)
  const currentYear = new Date().getFullYear();
  const carYear = parseInt(carData.year) || currentYear;
  const yearDiff = currentYear - carYear;
  
  if (yearDiff <= 2) {
    multiplier *= 1.4; // Very new cars
  } else if (yearDiff <= 5) {
    multiplier *= 1.2; // New cars
  } else if (yearDiff <= 10) {
    multiplier *= 1.0; // Average cars
  } else if (yearDiff <= 15) {
    multiplier *= 0.8; // Older cars
  } else {
    multiplier *= 0.6; // Very old cars
  }
  
  // Transmission type
  if (carData.transmission?.toLowerCase() === 'automatic') {
    multiplier *= 1.2;
  } else if (carData.transmission?.toLowerCase() === 'manual') {
    multiplier *= 1.0;
  }
  
  // Fuel type
  if (carData.fuel?.toLowerCase() === 'electric') {
    multiplier *= 1.5; // Electric cars are premium
  } else if (carData.fuel?.toLowerCase() === 'hybrid') {
    multiplier *= 1.3; // Hybrid cars cost more
  } else if (carData.fuel?.toLowerCase() === 'diesel') {
    multiplier *= 1.1; // Diesel slightly more expensive
  }
  
  // Calculate final price
  const finalPrice = Math.round(basePrice * multiplier);
  
  // Ensure minimum price of 1000 GNF and maximum of 50000 GNF
  return Math.max(1000, Math.min(50000, finalPrice));
};

export const calculateHousePrice = (houseData) => {
  if (!houseData) return 1000; // Fallback minimum
  
  const basePrice = 2000; // Base price for houses
  let multiplier = 1;
  
  // Location-based pricing
  const locationMultipliers = {
    // Premium areas
    'conakry': 2.0,
    'koloma': 1.8,
    'matam': 1.7,
    'ratoma': 1.6,
    'kaloum': 1.9,
    'dixinn': 1.8,
    
    // Popular areas
    'lambanyi': 1.3,
    'bambeto': 1.2,
    'madalay': 1.4,
    'hamdallaye': 1.3,
    'kagbelen': 1.1,
    'fria': 1.2,
    
    // Standard areas
    'default': 1.0
  };
  
  // Get location multiplier
  const location = houseData.location?.toLowerCase() || '';
  const locationKey = Object.keys(locationMultipliers).find(key => 
    location.includes(key.toLowerCase())
  );
  multiplier *= locationMultipliers[locationKey] || locationMultipliers.default;
  
  // House type pricing
  const typeMultipliers = {
    'villa': 2.5,
    'house': 1.5,
    'apartment': 1.0,
    'studio': 0.8,
    'room': 0.6,
    'duplex': 2.0,
    'penthouse': 3.0,
    'default': 1.0
  };
  
  const type = houseData.type?.toLowerCase() || '';
  multiplier *= typeMultipliers[type] || typeMultipliers.default;
  
  // Number of rooms (more rooms = higher price)
  const rooms = parseInt(houseData.rooms) || 1;
  if (rooms >= 5) {
    multiplier *= 1.5;
  } else if (rooms >= 3) {
    multiplier *= 1.2;
  } else if (rooms === 2) {
    multiplier *= 1.0;
  } else {
    multiplier *= 0.8;
  }
  
  // Furnished vs unfurnished
  if (houseData.furnished === true || houseData.furnished === 'yes') {
    multiplier *= 1.3;
  }
  
  // Calculate final price
  const finalPrice = Math.round(basePrice * multiplier);
  
  // Ensure minimum price of 1000 GNF and maximum of 100000 GNF
  return Math.max(1000, Math.min(100000, finalPrice));
};

export const calculateItemPrice = (itemData, itemType) => {
  if (itemType === 'car') {
    return calculateCarPrice(itemData);
  } else if (itemType === 'house') {
    return calculateHousePrice(itemData);
  }
  
  // Fallback for unknown types
  return 1000;
};

// Price range helpers
export const getPriceRange = (itemData, itemType) => {
  const basePrice = calculateItemPrice(itemData, itemType);
  const minPrice = Math.round(basePrice * 0.8);
  const maxPrice = Math.round(basePrice * 1.2);
  
  return {
    min: Math.max(1000, minPrice),
    max: maxPrice,
    suggested: basePrice
  };
};

// Format price with currency
export const formatPriceWithCurrency = (price) => {
  const num = Number(price) || 0;
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
};
