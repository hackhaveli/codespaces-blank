import messaging from '@react-native-firebase/messaging';
import firestore from '@react-native-firebase/firestore';

const saveFcmToken = async (uid) => {
  try {
    const token = await messaging().getToken();
    if (token) {
      await firestore().collection('users').doc(uid).update({
        fcmToken: token,
      });
      console.log("FCM Token saved",);
    }
  } catch (error) {
    console.error("Failed to save FCM token:", error);
  }
};


export default saveFcmToken;