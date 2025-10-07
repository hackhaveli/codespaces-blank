import React, { useState, useContext, createContext, useEffect } from 'react'
import axios from 'axios'
import { useLanguage } from './languageContext'
import { getDocumentData, saveData } from '../services'
import { useNavigation } from '@react-navigation/native'
import { handleResetStack, showFlash } from '../helpers'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { BASE_URL, FIREBASE_COLLECTION, KEYS, ROUTES, SCREEN, TAB } from '../enums'
import saveFcmToken from '../components/savetoken'
import { simpleGoogleAuth } from '../services/simpleGoogleAuth'

export const AuthContext = createContext({
  showSplash: true,
  currentUser: {},
  updateUser: () => { },
  logoutUser: () => { },
  registerUser: () => { },
  verifyOtp: () => { },
  verifySendOtp: () => { },
  loginUser: () => { },
  legacyLogin: () => { },
  migrateLegacyUser: () => { },
  deleteAccount: () => { },
  sendRestOtp: () => { },
  sendOtp: () => { },
  verifyRestOtp: () => { },
  changePassword: () => { },
  refreshCurrentUser: () => { },
  googleLogin: () => { },
})

export const useAuth = () => useContext(AuthContext)

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState({})
  const [showSplash, setShowSplash] = useState(true)
  const navigation = useNavigation()
  const { t } = useLanguage()

  // Save FCM token when user logs in
  useEffect(() => {
    if (currentUser?.uid) {
      saveFcmToken(currentUser.uid)
    }
  }, [currentUser?.uid])

  // Load user from AsyncStorage and refresh from Firestore
  useEffect(() => {
    fetchSavedUser()
  }, [])

  // Helper: Show error or default flash
  const handleError = (error, fallbackMsg = t('somethingWentWrong')) => {
    showFlash(error?.response?.data?.message || fallbackMsg, 'error')
    console.error(error)
  }

  // Helper: POST request with error handling & optional success callback
  const postRequest = async (route, payload, onSuccess) => {
    try {
      const response = await axios.post(`${BASE_URL}${route}`, payload)
      if (response?.data?.success) {
        onSuccess && onSuccess(response.data)
      } else {
        throw new Error(response?.data?.message || 'Failed request')
      }
    } catch (error) {
      handleError(error)
    }
  }

  async function fetchSavedUser() {
    try {
      const savedUser = await AsyncStorage.getItem(KEYS.USER)
      const parsedUser = savedUser ? JSON.parse(savedUser) : null

      if (parsedUser?.uid) {
        setCurrentUser(parsedUser)
        const freshUser = await getDocumentData(FIREBASE_COLLECTION.USERS, parsedUser.uid)
        if (freshUser?.uid) {
          setCurrentUser(freshUser)
          await AsyncStorage.setItem(KEYS.USER, JSON.stringify(freshUser))
        }
      } else {
        setCurrentUser({})
      }
    } catch (error) {
      console.error('Error loading saved user:', error)
      setCurrentUser({})
    } finally {
      setShowSplash(false)
    }
  }

  const refreshCurrentUser = async () => {
    if (!currentUser?.uid) return
    const foundUser = await getDocumentData(FIREBASE_COLLECTION.USERS, currentUser.uid)
    if (foundUser) {
      setCurrentUser(foundUser)
      await AsyncStorage.setItem(KEYS.USER, JSON.stringify(foundUser))
    }
  }

  // 🔹 Email login (new users)
  const loginUser = (email, password) =>
    postRequest(ROUTES.LOGIN, { email, password }, async (data) => {
      const user = data.user
      await AsyncStorage.setItem(KEYS.USER, JSON.stringify(user))
      setCurrentUser(user)
      handleResetStack(navigation, TAB.BOTTOM)
    })

  // 🔹 Phone login (old users)
  const legacyLogin = (phoneNumber, password) =>
    new Promise((resolve) => {
      postRequest(ROUTES.LEGACY_LOGIN, { phoneNumber, password }, async (data) => {
        const user = data.user
        await AsyncStorage.setItem(KEYS.USER, JSON.stringify(user))
        setCurrentUser(user)

        // Check if user is legacy (no email) and navigate to migration screen
        if (data.legacy) {
          navigation.navigate(SCREEN.REGISTER, { isMigration: true, phoneNumber })
        } else {
          handleResetStack(navigation, TAB.BOTTOM)
        }

        resolve(data)
      })
    })

  // 🔹 Check if phone exists (legacy helper)
  const checkPhone = async (phoneNumber) => {
    return new Promise((resolve) => {
      postRequest(ROUTES.CHECK_PHONE, { phoneNumber }, (data) => {
        resolve(!!data?.exists)
      })
    })
  }

  // 🔹 Migration: old user adds email
  const migrateLegacyUser = (phoneNumber, email, password) =>
    new Promise((resolve) => {
      postRequest(ROUTES.ADD_EMAIL_TO_LEGACY, { phoneNumber, email, password }, async (data) => {
        const user = data.user
        await AsyncStorage.setItem(KEYS.USER, JSON.stringify(user))
        setCurrentUser(user)
        handleResetStack(navigation, TAB.BOTTOM)
        resolve(data)
      })
    })

  const registerUser = (name, email, password) =>
    postRequest(ROUTES.REGISTER, { name, email, password, phoneNumber: null }, (data) => {
      navigation.navigate(SCREEN.OTP, { email })
      data.message && showFlash(data.message, 'success')
    })

  const verifyOtp = (email, otp) =>
    postRequest(ROUTES.VERIFY_OTP, { email, otp }, (data) => {
      navigation.navigate(SCREEN.LOGIN)
      showFlash(data.message, 'success')
    })

  const updateUser = async (data) => {
    const updatedUser = { ...currentUser, ...data }
    await saveData(FIREBASE_COLLECTION.USERS, currentUser.uid, updatedUser)
    await AsyncStorage.setItem(KEYS.USER, JSON.stringify(updatedUser))
    setCurrentUser(updatedUser)
  }

  const deleteAccount = (password) =>
    postRequest(ROUTES.DELETE_ACCOUNT, { userId: currentUser.uid, password }, async (data) => {
      await AsyncStorage.removeItem(KEYS.USER)
      setCurrentUser({})
      handleResetStack(navigation, TAB.BOTTOM)
      showFlash(data.message || t('accountDeleteSuccess'), 'success')
    })

  const logoutUser = async () => {
    await AsyncStorage.removeItem(KEYS.USER)
    setCurrentUser({})
  }

  const sendRestOtp = (email) =>
    postRequest(ROUTES.SEND_REST_OTP, { email }, (data) => {
      navigation.navigate(SCREEN.OTP, { email, isResetPassword: true })
      showFlash(data.message, 'success')
    });

  const sendOtp = (email) =>
    postRequest(ROUTES.SEND_OTP, { email }, (data) => {
      showFlash(data.message || t('otpSent'), 'success');
    });

  const verifySendOtp = (email, otp, phoneNumber = null) =>
    postRequest(ROUTES.VERIFY_SEND_OTP, { email, otp, phoneNumber }, async (data) => {
      if (phoneNumber) {
        // Legacy user adding email - update user data
        const user = data.user
        await AsyncStorage.setItem(KEYS.USER, JSON.stringify(user))
        setCurrentUser(user)
        handleResetStack(navigation, TAB.BOTTOM)
      } else {
        // Regular email update
        await updateUser({ email })
        handleResetStack(navigation, TAB.BOTTOM)
      }
      showFlash(data.message, 'success');
    })

  const verifyRestOtp = (email, otp) =>
    postRequest(ROUTES.VERIFY_RESET_OTP, { email, otp }, (data) => {
      navigation.navigate(SCREEN.RESET_PASSWORD, { email })
      showFlash(data.message, 'success')
    })

  const changePassword = (email, newPassword) =>
    postRequest(ROUTES.RESET_PASSWORD, { email, newPassword }, (data) => {
      navigation.navigate(SCREEN.LOGIN)
      showFlash(data.message, 'success')
    })

  // 🔹 Google Login
  const googleLogin = async () => {
    try {
      console.log('Starting Google login process...');
      const firebaseUser = await simpleGoogleAuth.signIn();
      
      if (!firebaseUser) {
        console.log('Google login failed or was cancelled');
        return;
      }
      
      console.log('Google login successful, processing user data...');
      
      // Create user data object
      const userData = {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        name: firebaseUser.displayName || firebaseUser.email.split('@')[0],
        photoURL: firebaseUser.photoURL,
        phoneNumber: firebaseUser.phoneNumber,
        providerId: 'google.com',
        emailVerified: firebaseUser.emailVerified,
        createdAt: new Date().toISOString(),
      };

      console.log('Saving user data to Firestore...');
      // Save to Firestore users collection
      await saveData(FIREBASE_COLLECTION.USERS, firebaseUser.uid, userData);
      
      console.log('Saving user data to AsyncStorage...');
      // Save to AsyncStorage
      await AsyncStorage.setItem(KEYS.USER, JSON.stringify(userData));
      setCurrentUser(userData);
      
      console.log('Google login completed successfully');
      showFlash(t('loginSuccessful') || 'Login successful!', 'success');
      handleResetStack(navigation, TAB.BOTTOM);
      
    } catch (error) {
      console.error('Google login error:', error);
      showFlash(t('googleLoginFailed') || 'Google login failed. Please try again.', 'error');
    }
  }

  return (
    <AuthContext.Provider
      value={{
        showSplash,
        currentUser,
        updateUser,
        logoutUser,
        verifyOtp,
        verifySendOtp,
        loginUser,
        legacyLogin,
        checkPhone,
        migrateLegacyUser, // ✅ added here
        registerUser,
        deleteAccount,
        sendRestOtp,
        sendOtp,
        verifyRestOtp,
        changePassword,
        refreshCurrentUser,
        googleLogin,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
