import React from 'react';
import CalendarPicker from 'react-native-calendar-picker';
import { useLanguage } from '../contexts';

const LocalizedCalendarPicker = (props) => {
  const { t, currentLanguage } = useLanguage();

  // Get localized day names (abbreviated to 3 letters)
  const getDayNames = () => {
    const fullDayNames = [
      t('monday') || 'Monday',
      t('tuesday') || 'Tuesday',
      t('wednesday') || 'Wednesday',
      t('thursday') || 'Thursday',
      t('friday') || 'Friday',
      t('saturday') || 'Saturday',
      t('sunday') || 'Sunday',
    ];
    
    // Convert to 3-letter abbreviations with first letter capitalized
    const abbreviatedDayNames = fullDayNames.map(dayName => {
      if (dayName && dayName.length >= 3) {
        return dayName.substring(0, 3).charAt(0).toUpperCase() + 
               dayName.substring(1, 3).toLowerCase();
      }
      return dayName;
    });
    
    return abbreviatedDayNames;
  };

  // Get localized month names
  const getMonthNames = () => {
    const monthNames = [
      t('january') || 'January',
      t('february') || 'February',
      t('march') || 'March',
      t('april') || 'April',
      t('may') || 'May',
      t('june') || 'June',
      t('july') || 'July',
      t('august') || 'August',
      t('september') || 'September',
      t('october') || 'October',
      t('november') || 'November',
      t('december') || 'December',
    ];
    return monthNames;
  };

  // Custom text styles for different languages
  const getTextStyles = () => {
    const baseStyle = {
      fontFamily: 'System',
      fontSize: 14,
    };

    // Adjust font size for different languages if needed
    if (currentLanguage === 'fr') {
      return {
        ...baseStyle,
        fontSize: 13, // Slightly smaller for French
      };
    } else if (currentLanguage === 'es') {
      return {
        ...baseStyle,
        fontSize: 13, // Slightly smaller for Spanish
      };
    }

    return baseStyle;
  };

  return (
    <CalendarPicker
      {...props}
      weekdays={getDayNames()}
      months={getMonthNames()}
      textStyle={getTextStyles()}
      previousTitle={t('previous') || 'Previous'}
      nextTitle={t('next') || 'Next'}
      todayTextStyle={{
        color: '#2a7fff',
        fontWeight: 'bold',
      }}
      selectedDayStyle={{
        backgroundColor: '#2a7fff',
      }}
      selectedDayTextStyle={{
        color: 'white',
        fontWeight: 'bold',
      }}
      selectedRangeStartStyle={{
        backgroundColor: '#2a7fff',
        borderTopLeftRadius: 20,
        borderBottomLeftRadius: 20,
      }}
      selectedRangeEndStyle={{
        backgroundColor: '#2a7fff',
        borderTopRightRadius: 20,
        borderBottomRightRadius: 20,
      }}
      selectedRangeStyle={{
        backgroundColor: '#e3f2fd',
      }}
    />
  );
};

export default LocalizedCalendarPicker;
