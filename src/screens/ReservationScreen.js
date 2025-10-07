// ReservationScreen.js
import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Image, Alert, TouchableOpacity, ScrollView } from 'react-native';
import LocalizedCalendarPicker from '../components/LocalizedCalendarPicker';
import { useRoute, useNavigation, useFocusEffect } from '@react-navigation/native';
import { addDocument, getDocumentData } from '../services';
import { useAuth } from '../contexts/authContext';
import { useLanguage } from '../contexts';
import { useApp } from '../contexts/appContext';
import { COLORS, FIREBASE_COLLECTION, SCREEN } from '../enums';
import firestore from '@react-native-firebase/firestore';
import { getSystemBlockedDates, rangeOverlapsBlockedDates } from '../services/unavailableDatesService';
import { showFlash } from '../helpers';



const MS_PER_DAY = 1000 * 60 * 60 * 24;

function toJSDate(d) {
  if (!d) return null;
  if (typeof d.toDate === 'function') return d.toDate();
  if (d && d._d instanceof Date) return d._d;
  if (d instanceof Date) return d;
  if (typeof d === 'string') {
    const parsed = Date.parse(d);
    if (!isNaN(parsed)) return new Date(parsed);
  }
  if (typeof d === 'number') return new Date(d);
  if (d?.dateString) {
    const parsed = Date.parse(d.dateString);
    if (!isNaN(parsed)) return new Date(parsed);
  }
  try {
    const attempt = new Date(d);
    if (!isNaN(attempt.getTime())) return attempt;
  } catch {}
  return null;
}

function formatYMD(jsDate) {
  if (!jsDate) return '';
  const y = jsDate.getFullYear();
  const m = String(jsDate.getMonth() + 1).padStart(2, '0');
  const d = String(jsDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatCurrency(amount) {
  const n = Number(amount || 0);
  if (isNaN(n)) return '0 GNF';
  const rounded = Math.round(n);
  return `${rounded.toLocaleString()} GNF`;
}

const ReservationScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { currentUser } = useAuth();
  const { id, ownerId, dailyRate = 0, image, title } = route.params || {};
  const { t } = useLanguage();
  const { triggerCarRefresh, triggerHouseRefresh, sendNotification, reservationRefreshTrigger } = useApp();

  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [numDays, setNumDays] = useState(0);
  const [selectionMode, setSelectionMode] = useState('single');
  const [totalPrice, setTotalPrice] = useState(0);
  const [isSaved, setIsSaved] = useState(false);
  const [blockedDates, setBlockedDates] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);

  // Load system-blocked dates for this listing (confirmed or paid reservations)
  const loadBlockedDates = useCallback(async () => {
    try {
      if (!id) return;
      const dates = await getSystemBlockedDates(id);
      setBlockedDates(Array.isArray(dates) ? dates : []);
      setRefreshKey(prev => prev + 1); // Force calendar refresh
    } catch (e) {
      console.error('Error loading blocked dates:', e);
    }
  }, [id]);

  useEffect(() => {
    loadBlockedDates();
  }, [loadBlockedDates]);

  // Refresh blocked dates when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      console.log('🔄 ReservationScreen focused - refreshing blocked dates');
      loadBlockedDates();
    }, [loadBlockedDates])
  );

  // Also refresh when the component mounts or when id changes
  useEffect(() => {
    loadBlockedDates();
  }, [id, loadBlockedDates]);

  // Listen for reservation refresh trigger
  useEffect(() => {
    if (reservationRefreshTrigger > 0) {
      loadBlockedDates();
      
      // Force additional refreshes to ensure calendar updates
      setTimeout(() => {
        loadBlockedDates();
      }, 500);
      
      setTimeout(() => {
        loadBlockedDates();
      }, 2000);
    }
  }, [reservationRefreshTrigger, loadBlockedDates]);

  const blockedSet = useMemo(() => {
    return new Set(blockedDates || []);
  }, [blockedDates]);

  const handleDateChange = (date, type) => {
    // Smart date selection logic
    if (!startDate) {
      // First date selection - set as start date
      setStartDate(date);
      setEndDate(null);
    } else if (!endDate) {
      // Second date selection - check if it's after start date
      if (date > startDate) {
        setEndDate(date);
      } else {
        // If selected date is before or same as start date, make it the new start date
        setStartDate(date);
        setEndDate(null);
      }
    } else {
      // Third date selection - reset and start over
      setStartDate(date);
      setEndDate(null);
    }
    
    setNumDays(0);
    setTotalPrice(0);
    setIsSaved(false);
  };

  const handleReset = () => {
    setStartDate(null);
    setEndDate(null);
    setNumDays(0);
    setTotalPrice(0);
    setIsSaved(false);
  };

  const handleModeChange = (mode) => {
    if (mode === selectionMode) return;
    setSelectionMode(mode);
    setStartDate(null);
    setEndDate(null);
    setNumDays(0);
    setTotalPrice(0);
    setIsSaved(false);
  };

  const computeInclusiveDays = (s, e) => {
    const sJS = toJSDate(s);
    const eJS = toJSDate(e);
    if (!sJS || !eJS) return 0;
    const utc1 = Date.UTC(sJS.getFullYear(), sJS.getMonth(), sJS.getDate());
    const utc2 = Date.UTC(eJS.getFullYear(), eJS.getMonth(), eJS.getDate());
    return Math.floor((utc2 - utc1) / MS_PER_DAY) + 1;
  };

  // Helper function to determine if it's single or multiple days
  const isMultipleDays = useMemo(() => {
    if (!startDate || !endDate) return false;
    const days = computeInclusiveDays(startDate, endDate);
    return days > 1;
  }, [startDate, endDate]);

  const handleSave = () => {
    if (!startDate) {
      Alert.alert(t('selectDatesTitle'), t('selectDatesMessage'));
      return;
    }
    // For single day selection, endDate will be null, so use startDate
    const effectiveEnd = endDate || startDate;
    const days = computeInclusiveDays(startDate, effectiveEnd || startDate);
    if (days <= 0) {
      Alert.alert(t('invalidRangeTitle'), t('invalidRangeMessage'));
      return;
    }

    // Prevent saving if selection overlaps blocked dates
    const sJS = toJSDate(startDate);
    const eJS = toJSDate(effectiveEnd || startDate);
    if (rangeOverlapsBlockedDates(sJS, eJS, blockedDates)) {
      showFlash(t('datesUnavailableMessage') || 'Your selected range includes unavailable dates. Please choose different dates.', 'error');
      return;
    }

    const rate = Number(dailyRate);
    if (!rate || isNaN(rate) || rate <= 0) {
      Alert.alert(t('missingRateTitle'), t('missingRateMessage'));
      setNumDays(days);
      setTotalPrice(0);
      setIsSaved(true);
      return;
    }

    setNumDays(days);
    setTotalPrice(days * rate);
    setIsSaved(true);
  };

  const handleSendRequest = async () => {
    if (!currentUser || !currentUser.uid) {
      navigation.navigate('LoginScreen');
      return;
    }

    if (!isSaved) {
      Alert.alert(t('saveDatesTitle'), t('saveDatesMessage'));
      return;
    }

    if (!startDate || numDays <= 0) {
      Alert.alert(t('saveDatesTitle'), t('saveDatesMessage'));
      return;
    }

    const startJS = toJSDate(startDate);
    // Auto-detect if it's a multi-day selection based on whether endDate exists and is different from startDate
    const isMultiDay = endDate && endDate !== startDate;
    const activeEndRaw = isMultiDay ? endDate : startDate;
    const endJS = toJSDate(activeEndRaw);

    if (!startJS || !endJS) {
      Alert.alert(t('selectDatesTitle'), t('selectDatesMessage'));
      return;
    }

    // Pricing breakdown (ensure consistency with UI and backend expectations)
    const rate = Number(dailyRate) || 0;
    const reservationAmount = Math.max(0, numDays * rate);
    const platformFee = Math.round(reservationAmount * 0.05 * 100) / 100;
    const totalWithFee = Math.round((reservationAmount + platformFee) * 100) / 100;
    const startDateIso = startJS.toISOString();
    const endDateIso = endJS.toISOString();
    

    try {
      // 1) Create reservation (pending)
      const reservationPayload = {
      listingId: id,
      sellerId: ownerId,
      userId: currentUser.uid,
        dailyRate: rate,
      image: image?.fullUrl || image?.lowResUrl || null,
      title: title || '',
        startDate: startDateIso,
        endDate: endDateIso,
      numDays,
        reservationAmount,
        platformFee,
        totalPrice: totalWithFee,
      status: 'pending',
        paymentCompleted: false,
      };


      const reservationRef = await addDocument(FIREBASE_COLLECTION.RESERVATIONS, reservationPayload);
      const reservationId = reservationRef.id;

      // 2) Ensure chat exists
      const chatId = [currentUser.uid, ownerId].sort().join('_');
      const chatRef = firestore().collection(FIREBASE_COLLECTION.CHATS).doc(chatId);
      const chatSnap = await chatRef.get();
      if (!chatSnap.exists) {
        await chatRef.set({
          participants: [currentUser.uid, ownerId],
          createdAt: firestore.FieldValue.serverTimestamp(),
          updatedAt: firestore.FieldValue.serverTimestamp(),
          lastMessage: null,
        });
      }

      // 3) Send rich reservation_request message
      const richMessage = {
        sender: currentUser.uid,
        receiver: ownerId,
        type: 'reservation_request',
        message: t('confirmReservation') || 'Reservation request',
        read: false,
        timestamp: firestore.FieldValue.serverTimestamp(),
        // Top-level fields used by UI
        reservationId,
        startDate: startDateIso,
        endDate: endDateIso,
        days: numDays,
        perDay: rate,
        reservationAmount,
        platformFee,
        totalPrice: totalWithFee,
        postRef: {
          id,
          title: title || '',
          image: image?.fullUrl || image?.lowResUrl || null,
          price: rate,
          name: title || '',
        },
        // Nested reservationData for compatibility with owner-accept flow
        reservationData: {
          reservationId,
          listingId: id,
          title: title || '',
          image: image?.fullUrl || image?.lowResUrl || null,
          days: numDays,
          startDate: startDateIso,
          endDate: endDateIso,
          dailyRate: rate,
          reservationAmount,
          platformFee,
          totalPrice: totalWithFee,
          ownerId,
          customerId: currentUser.uid,
        },
      };

      await chatRef.collection(FIREBASE_COLLECTION.MESSAGES).add(richMessage);
      await chatRef.set({
        lastMessage: {
          type: 'reservation_request',
          message: richMessage.message,
          timestamp: firestore.FieldValue.serverTimestamp(),
          sender: currentUser.uid,
          receiver: ownerId,
          read: false,
        },
        updatedAt: firestore.FieldValue.serverTimestamp(),
      }, { merge: true });

      // 4) Push notification to owner
      try {
        const ownerData = await getDocumentData(FIREBASE_COLLECTION.USERS, ownerId);
        if (ownerData?.fcmToken) {
          await sendNotification(
            t('reservationRequests') || 'Reservation Request',
            `${title || t('property')} • ${numDays} ${numDays > 1 ? t('days') : t('day')} • ${formatCurrency(totalWithFee)}`,
            ownerData.fcmToken,
            ownerId,
            'booking',
            currentUser.uid,
            {
              action: 'open_chat',
              chatId,
              reservationId,
            }
          );
        }
      } catch {}

    // Show beautiful success popup
    showFlash(t('requestSentMessage'), 'success');
    setTimeout(() => {
      navigation.navigate(SCREEN.MESSAGES, { chatId, otherUserId: ownerId });
    }, 1500);
    } catch (e) {
      console.warn('Failed to send reservation request:', e);
      Alert.alert('Error', 'Failed to send reservation request. Please try again.');
    }
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      nestedScrollEnabled
      showsVerticalScrollIndicator
      bounces
    >
      {(() => {
        // precompute money breakdown for UI
        const rate = Number(dailyRate) || 0;
        const subtotal = Math.max(0, numDays * rate);
        const platformFee = Math.round(subtotal * 0.05 * 100) / 100;
        const grandTotal = Math.round((subtotal + platformFee) * 100) / 100;
        return null;
      })()}
      <Text style={styles.header}>{t('selectDate')}</Text>
      <View style={styles.note}>
        <Text style={{ fontWeight: 'bold' }}>{t('noteTitle')}</Text>
        <Text style={{ fontSize: 13 }}>{t('noteMessage')}</Text>
      </View>



      {image && (
        <Image
          source={{ uri: image?.fullUrl || image?.lowResUrl }}
          style={styles.image}
        />
      )}

      <LocalizedCalendarPicker
        key={`calendar-${refreshKey}-${blockedDates.length}`}
        startFromMonday
        allowRangeSelection={true}
        minDate={new Date()}
        selectedStartDate={startDate}
        selectedEndDate={endDate}
        disabledDates={(date) => {
          const js = toJSDate(date);
          if (!js) return false;
          const dateStr = formatYMD(js);
          const isBlocked = blockedSet.has(dateStr);
          return isBlocked;
        }}
        onDateChange={handleDateChange}
      />

      {!isSaved ? (
        <View style={styles.buttonRow}>
          <TouchableOpacity style={[styles.button, { backgroundColor: '#f44336' }]} onPress={handleReset}>
            <Text style={styles.buttonText}>{t('reset')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.button} onPress={handleSave}>
            <Text style={styles.buttonText}>{t('save')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.summaryCard}>
          <Text style={styles.summaryHeader}>{t('reservationSummary') || 'Reservation Summary'}</Text>
          <View style={styles.divider} />
          <View style={styles.rowBetween}>
            <Text style={styles.label}>
              {isMultipleDays ? (t('startDate') || 'Start date') : (t('selectedDate') || 'Selected date')}
            </Text>
            <Text style={styles.value}>{formatYMD(toJSDate(startDate))}</Text>
          </View>
          {isMultipleDays && (
            <View style={styles.rowBetween}>
              <Text style={styles.label}>{t('endDate') || 'End date'}</Text>
              <Text style={styles.value}>{formatYMD(toJSDate(endDate))}</Text>
            </View>
          )}
          <View style={styles.rowBetween}>
            <Text style={styles.label}>
              {isMultipleDays ? (t('days') || 'Days') : (t('day') || 'Day')}
            </Text>
            <Text style={styles.value}>{numDays}</Text>
          </View>
          <View style={styles.rowBetween}>
            <Text style={styles.label}>{t('dailyRate') || 'Daily rate'}</Text>
            <Text style={styles.value}>{formatCurrency(Number(dailyRate) || 0)}</Text>
          </View>
          <View style={styles.dividerLight} />
          <View style={styles.rowBetween}>
            <Text style={styles.label}>{t('subtotal') || 'Subtotal'}</Text>
            <Text style={styles.value}>{formatCurrency(Math.max(0, numDays * (Number(dailyRate) || 0)))}</Text>
          </View>
          <View style={styles.rowBetween}>
            <Text style={styles.label}>{t('platformFee') || 'Platform fee (5%)'}</Text>
            <Text style={styles.value}>{formatCurrency(Math.round(Math.max(0, numDays * (Number(dailyRate) || 0)) * 0.05 * 100) / 100)}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.rowBetween}>
            <Text style={styles.totalLabel}>{t('total') || 'Total'}</Text>
            <Text style={styles.totalValue}>{formatCurrency(Math.round((Math.max(0, numDays * (Number(dailyRate) || 0)) * 1.05) * 100) / 100)}</Text>
          </View>
        </View>
      )}

      <TouchableOpacity
        style={[styles.button, { backgroundColor: '#4CAF50', marginTop: 12, alignItems: 'center' }]}
        onPress={handleSendRequest}
      >
        <Text style={styles.buttonText}>{t('sendRequest')}</Text>
      </TouchableOpacity>

      {/* Pay button removed per design. Only Send Request remains. */}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: '#fff' },
  container: { padding: 16, paddingBottom: 24, backgroundColor: '#fff' },
  header: { fontSize: 24, fontWeight: 'bold', marginBottom: 18 },
  note: { fontSize: 16, marginBottom: 8, color: '#444', borderColor: 'gray', borderWidth: 1, borderRadius: 5, padding: 5, opacity: 0.6 },
  image: { width: '100%', height: 180, marginBottom: 8, borderRadius: 8 },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 8 },
  buttonRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 8 },
  button: {
    flex: 1,
    backgroundColor: '#2196F3',
    marginHorizontal: 5,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  summaryCard: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    marginTop: 12,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    borderWidth: 1,
    borderColor: '#eeeeee',
  },
  summaryHeader: { fontSize: 18, fontWeight: '700', color: '#222' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  label: { fontSize: 15, color: '#555' },
  value: { fontSize: 15, color: '#111', fontWeight: '600' },
  totalLabel: { fontSize: 16, color: '#222', fontWeight: '700' },
  totalValue: { fontSize: 18, color: COLORS.primary || '#2a7fff', fontWeight: '800' },
  divider: { height: 1, backgroundColor: '#e6e6e6', marginVertical: 8 },
  dividerLight: { height: 1, backgroundColor: '#f1f1f1', marginVertical: 4 },
});

export default ReservationScreen;
