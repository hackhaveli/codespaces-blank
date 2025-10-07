import React, { useEffect, useState, useCallback } from 'react';
import * as ui from '../screens';
import { useAuth } from '../contexts';
import { saveData } from '../services';
import notifee from '@notifee/react-native';
import BottomNavigation from './BottomNavigation';
import { androidNotificationPermission } from '../helpers';
import { FIREBASE_COLLECTION, SCREEN, TAB } from '../enums';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  getMessaging,
  getToken,
  onMessage,
  onNotificationOpenedApp,
  getInitialNotification,
  requestPermission,
  AuthorizationStatus,
} from '@react-native-firebase/messaging';
import { UpdateModal, checkForUpdate } from '../components/UpdatePersistance';
import { getActiveChatId } from './chatState';
import EmailPromptModal from '../AutoValidators/EmailPromptModal';
import { getDocumentData } from '../services';
import { Platform } from 'react-native';
import ReservationScreen from '../screens/ReservationScreen';
import { COLORS } from '../enums';

const Stack = createNativeStackNavigator();

const screenOptionStyle = {
  headerShown: false,
  animation: 'slide_from_right',
  contentStyle: { backgroundColor: COLORS.white },
};

const RootNavigator = () => {
  const { currentUser, showSplash } = useAuth();
  const [showUpdate, setShowUpdate] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);

  // ------------------ App Update Check ------------------
  useEffect(() => {
    (async () => {
      const updateRequired = await checkForUpdate();
      if (updateRequired) setShowUpdate(true);
    })();
  }, []);

  // ------------------ Email Check ------------------
  useEffect(() => {
    const checkEmail = async () => {
      try {
        if (!currentUser?.uid) return;
        const user = await getDocumentData('users', currentUser.uid);
        const missing = !user?.email;
        setShowEmailModal(!!missing);
      } catch (err) {
        console.log('Email check error:', err);
      }
    };
    checkEmail();
  }, [currentUser?.uid]);

  // ------------------ Notification Setup ------------------
  useEffect(() => {
    const setupNotifications = async () => {
      if (Platform.OS === 'ios') {
        await requestUserPermission();
        await notifee.requestPermission();
      }
      await androidNotificationPermission();
      notificationListener();
    };
    setupNotifications();
  }, []);

  const requestUserPermission = useCallback(async () => {
    try {
      const authStatus = await requestPermission();
      const enabled =
        authStatus === AuthorizationStatus.AUTHORIZED ||
        authStatus === AuthorizationStatus.PROVISIONAL;
      if (enabled) {
        await getFcmToken();
      }
    } catch (err) {
      console.log('Error requesting user permission:', err);
    }
  }, [currentUser?.uid]);

  const notificationListener = useCallback(async () => {
    try {
      onMessage(getMessaging(), async (remoteMessage) => {
        // Suppress local notification if the message belongs to the currently open chat
        try {
          const payload = remoteMessage?.data?.payload ? JSON.parse(remoteMessage.data.payload) : null;
          const activeChat = getActiveChatId();
          const payloadChat = payload?.chatId || null;
          if (activeChat && payloadChat && activeChat === payloadChat) {
            return; // already viewing this chat; skip showing OS banner
          }
        } catch {}

        sendLocalNotification(
          remoteMessage?.notification?.title,
          remoteMessage?.notification?.body,
          remoteMessage?.notification?.android?.imageUrl
        );
      });

      onNotificationOpenedApp(getMessaging(), (remoteMessage) => {
        try {
          const type = remoteMessage?.data?.type;
          const payload = remoteMessage?.data?.payload ? JSON.parse(remoteMessage.data.payload) : null;
          if (type === 'booking' && payload?.action === 'open_payment') {
            ui.navigationRef?.current?.navigate?.(SCREEN.PAYMENT, {
              itemData: payload?.itemData,
              startDate: payload?.startDate,
              endDate: payload?.endDate,
              notes: '',
              chatId: payload?.chatId,
              ownerId: payload?.ownerId,
              reservationId: payload?.reservationId,
            });
          }
        } catch (e) {
          console.log('onNotificationOpenedApp parse error', e);
        }
      });

      const initialMessage = await getInitialNotification(getMessaging());
      if (initialMessage) {
        try {
          const type = initialMessage?.data?.type;
          const payload = initialMessage?.data?.payload ? JSON.parse(initialMessage.data.payload) : null;
          if (type === 'booking' && payload?.action === 'open_payment') {
            ui.navigationRef?.current?.navigate?.(SCREEN.PAYMENT, {
              itemData: payload?.itemData,
              startDate: payload?.startDate,
              endDate: payload?.endDate,
              notes: '',
              chatId: payload?.chatId,
              ownerId: payload?.ownerId,
              reservationId: payload?.reservationId,
            });
          }
        } catch (e) {
          console.log('getInitialNotification parse error', e);
        }
      }
    } catch (error) {
      console.log('Error in notificationListener:', error);
    }
  }, []);

  const sendLocalNotification = useCallback(async (title, body, imageUrl) => {
    try {
      await notifee.requestPermission();
      const channelId = await notifee.createChannel({
        id: 'default',
        name: 'Default Channel',
      });

      await notifee.displayNotification({
        title,
        body,
        android: { channelId },
      });
    } catch (error) {
      console.log('Local Notification Error:', error);
    }
  }, []);

  const getFcmToken = useCallback(async () => {
    if (currentUser?.uid) {
      try {
        const fcmToken = await getToken(getMessaging());
        if (fcmToken) {
          await saveData(FIREBASE_COLLECTION.USERS, currentUser?.uid, { fcmToken }, true);
        }
      } catch (e) {
        console.log('getFcmToken error:', e);
      }
    }
  }, [currentUser?.uid]);

  return (
    <>
      {/* Modals always on top */}
      <UpdateModal visible={showUpdate} />
      <EmailPromptModal onClose={() => setShowEmailModal(false)} visible={showEmailModal} />

      <Stack.Navigator screenOptions={screenOptionStyle}>
        {(showSplash || showUpdate) ? (
          <Stack.Screen name={SCREEN.SPLASH} component={ui.SplashScreen} />
        ) : (
          <>
            <Stack.Screen name={TAB.BOTTOM} component={BottomNavigation} />
            {/* other screens */}
            <Stack.Screen name={SCREEN.MY_LISTENING_CAR} component={ui.MyListeningCarScreen} />
            <Stack.Screen name={SCREEN.MY_LISTENING_HOUSE} component={ui.MyListeningHouseScreen} />
            <Stack.Screen name={SCREEN.CAR_DETAILS} component={ui.CarDetailScreen} />
            <Stack.Screen name={SCREEN.SELLER_PROFILE} component={ui.SellerProfileScreen} />
            <Stack.Screen name={SCREEN.HOUSE_DETAILS} component={ui.HouseDetailScreen} />
            <Stack.Screen name={SCREEN.REVIEWS} component={ui.ReviewScreen} />
            <Stack.Screen name={SCREEN.ADD_CAR} component={ui.AddCarScreen} />
            <Stack.Screen name={SCREEN.ADD_HOUSE} component={ui.AddHouseScreen} />
            <Stack.Screen name={SCREEN.SELLER_LISTING} component={ui.SellerListingScreen} />
            <Stack.Screen name={SCREEN.EDIT_PROFILE} component={ui.EditProfileScreen} />
            <Stack.Screen name={SCREEN.DELETE_ACCOUNT} component={ui.DeleteAccountScreen} />
            <Stack.Screen name={SCREEN.MESSAGES} component={ui.MessagesScreen} />
            <Stack.Screen name={SCREEN.SAVED_OFFERS} component={ui.SavedOffersScreen} />
            <Stack.Screen name={SCREEN.NOTIFICATIONS} component={ui.NotificationsScreen} />
            <Stack.Screen name={SCREEN.ORDER} component={ui.OrderScreen} />
            <Stack.Screen name={SCREEN.PAYMENT} component={ui.PaymentScreen} />
            <Stack.Screen name={SCREEN.PAYMENT_SUCCESS} component={ui.PaymentSuccessScreen} />
            <Stack.Screen name={SCREEN.RESERVATIONS_REQUESTS} component={ui.ReservationRequestsScreen} />
            <Stack.Screen name={SCREEN.ONBAORDING} component={ui.OnBoardingScreen} />
            <Stack.Screen name={SCREEN.LOGIN} component={ui.LoginScreen} />
            <Stack.Screen name={SCREEN.REGISTER} component={ui.RegisterScreen} />
            <Stack.Screen name={SCREEN.OTP} component={ui.OtpScreen} />
            <Stack.Screen name={SCREEN.FORGOT_PASSWORD} component={ui.ForgotPasswordScreen} />
            <Stack.Screen name={SCREEN.RESET_PASSWORD} component={ui.ResetPasswordScreen} />
            <Stack.Screen name={SCREEN.ITEM_LIST} component={ui.ItemsListScreen} />
            <Stack.Screen name={SCREEN.SALE_REQUESTS} component={ui.SaleRequestsScreen} />
            <Stack.Screen name={SCREEN.WALLET} component={ui.WalletScreen} />
            <Stack.Screen name={SCREEN.WITHDRAWAL_METHOD} component={ui.WithdrawalMethodScreen} />
        <Stack.Screen name={SCREEN.RESERVATION_DETAILS} component={ui.ReservationDetailsScreen} />
            <Stack.Screen name="ReservationScreen" component={ReservationScreen} />
          </>
        )}
      </Stack.Navigator>
    </>
  );
};

export default React.memo(RootNavigator);
