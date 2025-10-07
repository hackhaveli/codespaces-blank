import { getDocumentData, saveData } from './firebaseServices'
import { FIREBASE_COLLECTION } from '../enums'
import firestore from '@react-native-firebase/firestore'

// Returns [] by default to avoid crashing existing callers
export const getUnavailableDates = async () => {
  return []
}

export const getOwnerUnavailableDates = async (collectionName, listingId) => {
  if (!collectionName || !listingId) return []
  try {
    const doc = await getDocumentData(collectionName, listingId)
    return Array.isArray(doc?.ownerUnavailableDates) ? doc.ownerUnavailableDates : []
  } catch (e) {
    console.error('getOwnerUnavailableDates error', e)
    return []
  }
}

export const saveOwnerUnavailableDates = async (collectionName, listingId, datesArray) => {
  if (!collectionName || !listingId) return false
  try {
    await saveData(collectionName, listingId, { ownerUnavailableDates: Array.from(new Set(datesArray)) })
    return true
  } catch (e) {
    console.error('saveOwnerUnavailableDates error', e)
    return false
  }
}

export const expandDateRangeToDates = (startDate, endDate) => {
  if (!startDate || !endDate) {
    return [];
  }
  
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return [];
  }
  
  const out = [];
  const cur = new Date(start);
  
  // Ensure we include both start and end dates
  while (cur <= end) {
    const dateStr = cur.toISOString().split('T')[0];
    out.push(dateStr);
    cur.setDate(cur.getDate() + 1);
  }
  
  return out;
}

export const rangeOverlapsBlockedDates = (startDate, endDate, blockedDates) => {
  if (!blockedDates?.length) return false
  const selectedDates = expandDateRangeToDates(startDate, endDate)
  const blockedSet = new Set(blockedDates)
  return selectedDates.some(d => blockedSet.has(d))
}

export const getSystemBlockedDates = async (listingId) => {
  if (!listingId) {
    return [];
  }
  
  try {
    const snap = await firestore()
      .collection(FIREBASE_COLLECTION.RESERVATIONS)
      .where('listingId', '==', listingId)
      .get()

    const out = new Set()
    snap?.docs?.forEach((doc) => {
      const data = doc.data() || {}
      const status = (data.status || '').toLowerCase()
      const paymentCompleted = data.paymentCompleted === true
      
      // Block dates for confirmed reservations, payment_pending reservations, or paid reservations
      if (status !== 'confirmed' && status !== 'payment_pending' && !paymentCompleted) {
        return;
      }
      
      // Handle both Firestore Timestamp and ISO string dates
      let start, end;
      if (data.startDate?.toDate) {
        // Firestore Timestamp
        start = data.startDate.toDate();
        end = data.endDate?.toDate?.() || data.startDate.toDate();
      } else {
        // ISO string or other format
        start = new Date(data.startDate);
        end = new Date(data.endDate || data.startDate);
      }
      
      // Ensure dates are valid
      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        return;
      }
      
      const dateRange = expandDateRangeToDates(start, end);
      dateRange.forEach(d => out.add(d));
    })
    
    return Array.from(out);
  } catch (e) {
    console.error('getSystemBlockedDates error:', e);
    return [];
  }
}

 