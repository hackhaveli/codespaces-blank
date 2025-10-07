import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import CalendarPicker from 'react-native-calendar-picker';
import { COLORS, hp, wp, TEXT_STYLE } from '../enums';
import { useLanguage } from '../contexts';
import { expandDateRangeToDates } from '../services/unavailableDatesService';

// Props:
// - onDatesChange(datesArray: string[])
// - initialDates: string[] preselected (owner-managed)
// - disabledDates: string[] shown as disabled/greyed out (viewer/renter)
// - readOnly: boolean disables interaction
// - style: optional container style overrides (e.g., margins)
const UnavailableDatesCalendar = ({ onDatesChange, initialDates, disabledDates = [], readOnly = false, style }) => {
  const { t } = useLanguage();
  const [selectedDates, setSelectedDates] = useState(Array.isArray(initialDates) ? initialDates : []);
  const [rangeStart, setRangeStart] = useState(null);
  const [rangeEnd, setRangeEnd] = useState(null);

  useEffect(() => {
    if (Array.isArray(initialDates)) {
      const prev = new Set(selectedDates);
      const next = new Set(initialDates);
      if (prev.size !== next.size || [...prev].some(d => !next.has(d))) {
        setSelectedDates(initialDates);
      }
    }
  }, [initialDates]);

  const disabledDatesSet = useMemo(() => new Set(disabledDates || []), [disabledDates]);
  const mergedDisabledSet = useMemo(() => new Set([...(disabledDatesSet || []), ...selectedDates]), [disabledDatesSet, selectedDates]);

  const handleDateChange = (date, type) => {
    if (readOnly) return;
    if (type === 'START_DATE') {
      setRangeStart(date);
      setRangeEnd(null);
    } else {
      setRangeEnd(date);
    }
  };

  const monthNames = useMemo(() => [
    t('january'), t('february'), t('march'), t('april'), t('may'), t('june'),
    t('july'), t('august'), t('september'), t('october'), t('november'), t('december'),
  ], [t]);
  const dayNamesAll = useMemo(() => [
    t('sunday'), t('monday'), t('tuesday'), t('wednesday'), t('thursday'), t('friday'), t('saturday'),
  ], [t]);
  const dayNamesShortMonFirst = useMemo(() => {
    const cap3 = (d) => {
      if (!d) return '';
      const short = d.slice(0, 3);
      return short.charAt(0).toUpperCase() + short.slice(1);
    };
    // Reorder to Monday-first to match startFromMonday
    const monFirst = [
      dayNamesAll[1], dayNamesAll[2], dayNamesAll[3], dayNamesAll[4], dayNamesAll[5], dayNamesAll[6], dayNamesAll[0],
    ];
    return monFirst.map(cap3);
  }, [dayNamesAll]);

  // Force CalendarPicker to remount when language changes to update month/day labels
  const calendarKey = useMemo(
    () => `cal-${monthNames.join('_')}-${dayNamesShortMonFirst.join('_')}`,
    [monthNames, dayNamesShortMonFirst]
  );

  const formatYMD = (jsDate) => {
    const d = new Date(jsDate);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  return (
    <View style={[styles.container, style]}>
      <Text style={styles.title}>{t('selectUnavailableDates')}</Text>
      <View style={styles.calendarWrapper}>
        <CalendarPicker
          key={calendarKey}
          startFromMonday
          allowRangeSelection={!readOnly}
          minDate={new Date()}
          months={monthNames}
          weekdays={dayNamesShortMonFirst}
          previousTitle={''}
          nextTitle={''}
          previousComponent={<Text style={styles.navBtn}>‹</Text>}
          nextComponent={<Text style={styles.navBtn}>›</Text>}
          disabledDates={(date) => mergedDisabledSet.has(formatYMD(date))}
          onDateChange={handleDateChange}
          width={wp(86)}
          headerWrapperStyle={styles.headerWrapper}
          monthYearTextWrapperStyle={styles.monthYearHeader}
          monthYearTextStyle={styles.monthYearText}
          dayLabelsWrapper={styles.dayLabelsWrapper}
          previousTitleStyle={styles.navBtn}
          nextTitleStyle={styles.navBtn}
        />
      </View>

      {!readOnly && (
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: COLORS.primary }]}
            onPress={() => {
              if (!rangeStart || !rangeEnd) return;
              const dates = expandDateRangeToDates(rangeStart, rangeEnd);
              const merged = Array.from(new Set([...selectedDates, ...dates]));
              setSelectedDates(merged);
              setRangeStart(null);
              setRangeEnd(null);
              onDatesChange?.(merged);
            }}
          >
            <Text style={styles.actionText}>{t('save')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: COLORS.red }]}
            onPress={() => {
              setSelectedDates([]);
              setRangeStart(null);
              setRangeEnd(null);
              onDatesChange?.([]);
            }}
          >
            <Text style={styles.actionText}>{t('clearFilter')}</Text>
          </TouchableOpacity>
        </View>
      )}

      <Text style={styles.summaryText}>{t('total')}: {selectedDates.length}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'transparent',
    borderRadius: hp(1),
    padding: wp(3),
    marginVertical: hp(1),
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.black,
    marginBottom: hp(1),
  },
  calendarWrapper: { alignItems: 'center' },
  headerWrapper: {
    paddingHorizontal: wp(2),
    paddingVertical: hp(0.5),
  },
  dayLabelsWrapper: {
    paddingHorizontal: wp(2),
    justifyContent: 'space-between',
  },
  monthYearHeader: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthYearText: {
    ...TEXT_STYLE.bigTextBold,
    fontSize: 16,
    color: COLORS.black,
  },
  navBtn: {
    paddingHorizontal: wp(1.6),
    paddingVertical: hp(0.45),
    borderRadius: hp(1),
    overflow: 'hidden',
    backgroundColor: COLORS.tertiary,
    color: COLORS.primary,
    fontSize: 14,
    textAlign: 'center',
    minWidth: wp(4.5),
  },
  actionsRow: { flexDirection: 'row', gap: wp(2), marginTop: hp(1) },
  actionButton: { flex: 1, paddingVertical: hp(1.2), borderRadius: hp(1), alignItems: 'center' },
  actionText: { color: COLORS.white, fontWeight: '600' },
  summaryText: { marginTop: hp(1), color: COLORS.darkGrey },
});

export default UnavailableDatesCalendar;