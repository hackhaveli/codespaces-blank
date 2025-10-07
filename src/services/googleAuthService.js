import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import auth from '@react-native-firebase/auth';
import { showFlash } from '../helpers';
import { Platform } from 'react-native';

// Configure Google Sign-In
GoogleSignin.configure({
  webClientId: '834103113184-6uqas7096qj6cvtq3ifotf28m3a3g16n.apps.googleusercontent.com', // From google-services.json
  offlineAccess: true,
  hostedDomain: '',
  forceCodeForRefreshToken: true,
  accountName: '',
});

export const googleAuthService = {
  // Sign in with Google
  signIn: async (t = (key) => key) => {
    try {
      console.log('Starting Google Sign-In...');
      
      // Check if Google Play Services are available (Android only)
      if (Platform.OS === 'android') {
        await GoogleSignin.hasPlayServices({ 
          showPlayServicesUpdateDialog: true 
        });
        console.log('Google Play Services available');
      }
      
      // Check if user is already signed in
      const isSignedIn = await GoogleSignin.isSignedIn();
      if (isSignedIn) {
        console.log('User already signed in, signing out first...');
        await GoogleSignin.signOut();
      }
      
      // Perform the sign-in
      console.log('Initiating Google Sign-In...');
      const result = await GoogleSignin.signIn();
      console.log('Google Sign-In result:', result);
      
      if (!result.data || !result.data.idToken) {
        throw new Error('No ID token received from Google');
      }
      
      const { idToken, user } = result.data;
      console.log('Got ID token and user data');
      
      // Create a Google credential with the token
      const googleCredential = auth.GoogleAuthProvider.credential(idToken);
      console.log('Created Google credential');
      
      // Sign-in the user with the credential
      const userCredential = await auth().signInWithCredential(googleCredential);
      console.log('Firebase authentication successful:', userCredential.user);
      
      return userCredential.user;
      
    } catch (error) {
      console.error('Google Sign-In error:', error);
      
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        showFlash(t('googleSignInCancelled') || 'Google Sign-In was cancelled.', 'info');
      } else if (error.code === statusCodes.IN_PROGRESS) {
        showFlash(t('googleSignInInProgress') || 'Google Sign-In is already in progress.', 'info');
      } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        showFlash(t('googlePlayServicesNotAvailable') || 'Google Play Services not available. Please update Google Play Services.', 'error');
      } else if (error.code === 'auth/account-exists-with-different-credential') {
        showFlash(t('googleAccountExistsDifferentCredential') || 'An account already exists with this email using a different sign-in method.', 'error');
      } else if (error.code === 'auth/invalid-credential') {
        showFlash(t('googleInvalidCredentials') || 'Invalid Google credentials. Please try again.', 'error');
      } else if (error.code === 'auth/user-disabled') {
        showFlash(t('googleAccountDisabled') || 'This account has been disabled.', 'error');
      } else {
        showFlash(`${t('googleSignInFailed') || 'Google Sign-In failed'}: ${error.message}`, 'error');
      }
      
      throw error;
    }
  },

  // Sign out from Google
  signOut: async () => {
    try {
      await GoogleSignin.signOut();
      await auth().signOut();
      console.log('Google Sign-Out successful');
    } catch (error) {
      console.error('Google Sign-Out error:', error);
      throw error;
    }
  },

  // Check if user is signed in
  isSignedIn: async () => {
    try {
      const isSignedIn = await GoogleSignin.isSignedIn();
      return isSignedIn;
    } catch (error) {
      console.error('Error checking Google Sign-In status:', error);
      return false;
    }
  },

  // Get current user
  getCurrentUser: async () => {
    try {
      const user = await GoogleSignin.getCurrentUser();
      return user;
    } catch (error) {
      console.error('Error getting Google user:', error);
      return null;
    }
  }
};
