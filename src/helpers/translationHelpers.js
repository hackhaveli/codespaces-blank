import { useLanguage } from '../contexts';

export const translateHouseType = (houseType, t) => {
  if (!houseType) return '';

  console.log('translateHouseType called with:', houseType);

  // Handle old hardcoded values for backward compatibility
  if (houseType === 'Apartment/FurnishedRoom') {
    const translated = t('apartmentsFurnishedRooms');
    console.log('Translated Apartment/FurnishedRoom to:', translated);
    return translated;
  }
  if (houseType === 'FurnishedHouse') {
    const translated = t('furnishedHouse');
    console.log('Translated FurnishedHouse to:', translated);
    return translated;
  }

  // Handle new translation keys - try to translate the label
  const translated = t(houseType.toLowerCase()) || t(houseType) || houseType;
  console.log('Translated', houseType, 'to:', translated);
  return translated;
};

export const translateLocation = (location, t) => {
  if (!location) return t('locationNotSpecified');

  // Handle common location translations (e.g., cities)
  const locationMap = {
    'Conakry': t('conakry'),
    'Nzérékoré': t('nzerekore'),
    'Kankan': t('kankan'),
    'Kindia': t('kindia'),
    'Labé': t('labe'),
    'Boké': t('boke'),
    'Mamou': t('mamou'),
    // Add more cities as needed
  };

  return locationMap[location] || location; // Fallback to original if no translation found
};

