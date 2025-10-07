import React, { useState, useContext, createContext, useEffect } from 'react'
import axios from 'axios'
import { useAuth } from './authContext'
import { emptyFunction } from '../helpers'

// Modular Firebase APIs
import { getFirestore, collectionGroup, query, where, onSnapshot } from '@react-native-firebase/firestore'
import { getApp } from '@react-native-firebase/app'
import { BASE_URL, ROUTES } from '../enums'

export const AppContext = createContext({
  carRefreshTrigger: 0,
  houseRefreshTrigger: 0,
  reservationRefreshTrigger: 0,
  triggerCarRefresh: emptyFunction,
  triggerHouseRefresh: emptyFunction,
  triggerReservationRefresh: emptyFunction,
  sendNotification: async () => {},
  sendMulticast: async () => {},
  hasUnreadMessages: false,
})

export const useApp = () => useContext(AppContext)

export const AppProvider = ({ children }) => {
  const { currentUser } = useAuth()

  // State triggers for refreshing various app data
  const [carRefreshTrigger, setCarRefreshTrigger] = useState(0)
  const [houseRefreshTrigger, setHouseRefreshTrigger] = useState(0)
  const [reservationRefreshTrigger, setReservationRefreshTrigger] = useState(0)
  const [hasUnreadMessages, setHasUnreadMessages] = useState(false)

  // Increment triggers to notify listeners
  const triggerCarRefresh = () => setCarRefreshTrigger(prev => prev + 1)
  const triggerHouseRefresh = () => setHouseRefreshTrigger(prev => prev + 1)
  const triggerReservationRefresh = () => setReservationRefreshTrigger(prev => prev + 1)

  // Enable Firestore persistence once on mount
  useEffect(() => {
    getFirestore().settings({ persistence: true })
  }, [])

  // Listen for unread messages for current user via Firestore snapshot
  useEffect(() => {
    if (!currentUser?.uid) return

    console.log('Setting up unread messages listener for user:', currentUser.uid);

    const db = getFirestore(getApp())
    const messagesQuery = query(
      collectionGroup(db, 'messages'),
      where('receiver', '==', currentUser.uid),
      where('read', '==', false)
    )

    let debounceTimer
    const unsubscribe = onSnapshot(
      messagesQuery,
      snapshot => {
        if (!snapshot?.docs) return
        
        const unreadCount = snapshot.docs.length;
        console.log(`Unread messages count changed: ${unreadCount}`);
        
        // Longer debounce to avoid red-dot stickiness, especially during read operations
        clearTimeout(debounceTimer)
        debounceTimer = setTimeout(() => {
          const hasUnread = unreadCount > 0;
          console.log(`Setting hasUnreadMessages to: ${hasUnread}`);
          setHasUnreadMessages(hasUnread)
        }, 500) // Increased debounce time
      },
      error => console.error('Firestore snapshot error:', error)
    )

    return () => { 
      console.log('Cleaning up unread messages listener');
      clearTimeout(debounceTimer); 
      unsubscribe() 
    }
  }, [currentUser?.uid])

  // Helper: Send notification via backend API
  const sendNotification = async (title, message, fcmToken, userId, type, senderId, extraData) => {
    try {
      const data = { title, message, fcmToken, userId, type, senderId, extraData }
      const res = await axios.post(`${BASE_URL}${ROUTES.SEND_NOTIFICATION}`, data)
      console.log('Notification sent:', res.data)
    } catch (error) {
      console.error('sendNotification error:', error?.message || error)
    }
  }

  // Helper: Send multicast notification via backend API
  const sendMulticast = async (title, message, type, senderId) => {
    try {
      const data = { title, message, type, senderId }
      const res = await axios.post(`${BASE_URL}${ROUTES.SEND_MULTICAST}`, data)
      console.log('Multicast sent:', res.data)
    } catch (error) {
      console.error('sendMulticast error:', error?.message || error)
    }
  }

  return (
    <AppContext.Provider
      value={{
        carRefreshTrigger,
        houseRefreshTrigger,
        reservationRefreshTrigger,
        triggerCarRefresh,
        triggerHouseRefresh,
        triggerReservationRefresh,
        sendNotification,
        sendMulticast,
        hasUnreadMessages,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}
