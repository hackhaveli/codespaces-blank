import { Alert, Linking, PermissionsAndroid, Platform } from "react-native"
import moment from 'moment'
import { COLORS, TEXT_STYLE } from '../enums'
import ImagePicker from 'react-native-image-crop-picker'
import { CommonActions } from '@react-navigation/native'
import Toast from 'react-native-toast-message'

export const emptyFunction = () => { }

export const isIOS = () => {
    return Platform.OS == 'ios'
}

export const validateEmail = (text) => {
    const reg = /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/
    return reg?.test(text)
}

export const validatePassword = (text) => {
    const strongPasswordRegex = /^(?=.*[A-Z])(?=.*\d)[A-Za-z\d!@#$%^&*()\-_=+{}:,<.>]{6,}$/
    return strongPasswordRegex?.test(text)
}

export const validateImageFormat = (imagePath) => {
    if (!imagePath) return false;
    
    const supportedFormats = ['.jpg', '.jpeg', '.png'];
    const fileExtension = imagePath.toLowerCase().substring(imagePath.lastIndexOf('.'));
    
    return supportedFormats.includes(fileExtension);
}

export const showFlash = (message, type = 'success') => {
    try {
        Toast.show({ type: type, text1: message })
    } catch {}
}

export const openCamera = () => {
    return new Promise((resolve, reject) => {
        ImagePicker.openCamera({
            height: 600,
            width: 400,
            mediaType: 'photo',
        })
            .then(async (image) => resolve(image))
            .catch((err) => reject(err))
    })
}

export const openGallery = (options = {}) => {
    return new Promise((resolve, reject) => {
        ImagePicker.openPicker({
            height: 600,
            width: 400,
            mediaType: 'photo',
            includeBase64: false,
            forceJpg: true, // Force JPEG format for better compatibility
            ...options,
        })
            .then((image) => resolve(image))
            .catch((err) => reject(err))
    })
}


export const handleResetStack = (navigation, screenName, params) => {
    navigation.dispatch(
        CommonActions.reset({
            index: 0,
            routes: [{ name: screenName, params: params && params }],
        })
    )
}

export async function androidNotificationPermission() {
    if (Platform.OS !== 'android' || Platform.Version < 33) {
        // Permissions are not required below Android 13
        return true
    }

    try {
        const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
        )

        return granted === PermissionsAndroid.RESULTS.GRANTED
    } catch (error) {
        console.error('Notification permission error:', error)
        return false
    }
}

export const openWhatsApp = (phoneNumber, t = (key) => key) => {
    if (!phoneNumber) {
        showFlash(t('phoneNumberNotAvailable') || 'Phone number is not available', 'error')
        return
    }

    let url = ''
    const cleanedNumber = phoneNumber?.replace(/[^0-9]/g, '')

    if (Platform.OS === 'ios') {
        url = `whatsapp://send?phone=${cleanedNumber}`
    } else {
        url = `https://wa.me/${cleanedNumber}`
    }

    Linking.openURL(url)

    // Linking.canOpenURL(url)
    //     .then((supported) => {
    //         Linking.openURL(url)
    //     })
    //     .catch((err) => Alert.alert('Error', 'Failed to open WhatsApp'))
}

export const openDialer = (phoneNumber, t = (key) => key) => {
    if (!phoneNumber) {
        showFlash(t('phoneNumberNotAvailable') || 'Phone number is not available', 'error')
        return
    }

    const cleanedNumber = phoneNumber?.replace(/[^0-9]/g, '')
    const url = `tel:${cleanedNumber}`

    return Linking.openURL(url)

    // Linking.canOpenURL(url)
    //     .then((supported) => {
    //         return Linking.openURL(url)
    //     })
    //     .catch((err) => Alert.alert('Error', 'Failed to open dialer'))
}

export const formatFirestoreTimestamp = (timestamp, format = 'ddd, MMM, DD, YYYY') => {
    if (!timestamp || typeof timestamp.seconds !== 'number') {
        throw new Error('Invalid Firestore Timestamp')
    }

    // Convert seconds to milliseconds and create a Date object
    const date = new Date(timestamp.seconds * 1000)

    // Format the date using moment
    return moment(date).format(format)
}

export const formatNumber = (num) => {
    // General number formatting without minimum price logic
    const originalNum = Number(num) || 0;
    return originalNum?.toString()?.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
}

export const formatPrice = (num) => {
    // Format price with proper number formatting
    const originalNum = Number(num) || 0;
    return originalNum?.toString()?.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
}


export const getRelativeTime = (firebaseTimestamp) => {
    if (!firebaseTimestamp?.seconds) return ''

    const milliseconds =
        firebaseTimestamp?.seconds * 1000 + Math.floor(firebaseTimestamp?.nanoseconds / 1_000_000)

    const now = new Date()
    const pastDate = new Date(milliseconds)
    const diffInSeconds = Math.floor((now - pastDate) / 1000)

    if (diffInSeconds < 0) {
        return 'just now'
    } else if (diffInSeconds < 60) {
        return `${diffInSeconds} sec ago`
    } else if (diffInSeconds < 3600) {
        const minutes = Math.floor(diffInSeconds / 60)
        return `${minutes} min ago`
    } else if (diffInSeconds < 86400) {
        const hours = Math.floor(diffInSeconds / 3600)
        return `${hours} hour${hours !== 1 ? 's' : ''} ago`
    } else if (diffInSeconds < 2592000) {
        const days = Math.floor(diffInSeconds / 86400)
        return `${days} day${days !== 1 ? 's' : ''} ago`
    } else if (diffInSeconds < 31536000) {
        const months = Math.floor(diffInSeconds / 2592000)
        return `${months} month${months !== 1 ? 's' : ''} ago`
    } else {
        const years = Math.floor(diffInSeconds / 31536000)
        return `${years} year${years !== 1 ? 's' : ''} ago`
    }
}

export const formatDate = (date) => {
    return new Intl.DateTimeFormat('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(date)
}


// utils/compressImage.js
import ImageResizer from 'react-native-image-resizer';

export const compressImage = async (uri, maxWidth = 1280, quality = 80) => {
  try {
    const response = await ImageResizer.createResizedImage(
      uri,
      maxWidth,
      maxWidth, // maintain aspect ratio, max height same as width
      'JPEG',
      quality,
      0 // rotation
    );
    return response.uri;
  } catch (error) {
    console.error('compressImage error:', error);
    return uri; // fallback to original if error
  }
};
