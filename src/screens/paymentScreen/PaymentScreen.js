import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { AppHeader } from '../../components';
import { useAuth, useLanguage } from '../../contexts';
import { COLORS, hp, wp, TEXT_STYLE, SCREEN, BASE_URL, TAB } from '../../enums';
import { Button, Layout, VectorIcon } from '../../common';
import { Alert } from 'react-native';
import firestore from '@react-native-firebase/firestore';
import { FIREBASE_COLLECTION } from '../../enums';
import { useApp } from '../../contexts';
import { getDocumentData, addDocument } from '../../services';
import { showFlash } from '../../helpers';

const PaymentScreen = ({ route, navigation }) => {
  const { itemData, startDate, endDate, notes, reservationId, chatId, ownerId, totalPrice } = route?.params || {};
  const { t } = useLanguage();
  const { currentUser } = useAuth();
  const { sendNotification, triggerReservationRefresh } = useApp();

  // Debug: Log the received dates
  console.log('📅 PaymentScreen received dates:', {
    startDate,
    endDate,
    startDateType: typeof startDate,
    endDateType: typeof endDate,
    startDateValue: startDate,
    endDateValue: endDate
  });


  const [verifying, setVerifying] = useState(false);
  const [orderId] = useState(() => `TRG${Date.now()}`);
  const [reference, setReference] = useState(null); // PayCard operation_reference or transactionReference
  const [merchantId, setMerchantId] = useState('MTcyMzE0NDc');
  const [testingMode, setTestingMode] = useState(false); // Real payments by default
  const [paymentStatus, setPaymentStatus] = useState(null); // null | 'success' | 'failure'
  const [paymentUrl, setPaymentUrl] = useState(null);
  const [webClosed, setWebClosed] = useState(false);
  const [uiNote, setUiNote] = useState('');
  const [paymentProcessed, setPaymentProcessed] = useState(false); // Guard against duplicate processing
  const [processingLock, setProcessingLock] = useState(false); // Global processing lock

  const extractOperationReferenceFromPaymentUrl = useCallback((url) => {
    try {
      if (!url) return null;
      // format: https://mapaycard.com/epay/MTcyMzE0NDc/OPERATION_REFERENCE/
      const parts = url.split('/').filter(Boolean);
      const last = parts[parts.length - 1];
      const maybeRef = last && last !== 'epay' && last !== merchantId ? last : parts[parts.length - 2];
      return maybeRef || null;
    } catch { return null; }
  }, [merchantId]);

  useEffect(() => {
    // Try to pull merchantId from backend config to keep in sync
    (async () => {
      try {
        const resp = await fetch(`${BASE_URL}payment/config`);
        const json = await resp.json();
        const mid = json?.config?.merchantId || json?.merchantId;
        if (mid) setMerchantId(mid);
      } catch {}
    })();
  }, []);

  // Fallback timer to ensure payment verification happens even if redirect fails
  useEffect(() => {
    if (verifying || paymentStatus === 'success' || paymentStatus === 'failure') return;

    const fallbackTimer = setTimeout(() => {
      console.log('⏰ Fallback timer triggered - starting payment verification...');
      if (!verifying && paymentStatus !== 'success' && paymentStatus !== 'failure') {
        setVerifying(true);
        setTimeout(() => {
          if (typeof startPaymentVerification === 'function') {
            startPaymentVerification();
          }
        }, 100);
      }
    }, 30000); // 30 seconds fallback

    return () => clearTimeout(fallbackTimer);
  }, [verifying, paymentStatus]);

  // Update reservation with orderId as reference when PaymentScreen loads
  useEffect(() => {
    const refToSave = reference || orderId;
    if (reservationId && refToSave) {
      console.log('Updating reservation with orderId reference:', { reservationId, orderId });
      firestore().collection(FIREBASE_COLLECTION.RESERVATIONS)
        .doc(reservationId)
        .update({ reference: refToSave })
        .then(() => console.log('✅ Reservation updated with orderId reference'))
        .catch(error => console.error('❌ Error updating reservation with reference:', error));
    }
  }, [reservationId, orderId, reference]);

  // Calculate rental details
  const rentalDetails = useMemo(() => {
    if (!startDate || !endDate || !itemData?.price) return null;

    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;

    const dailyRate = parseFloat(itemData.price) || 0;
    
    // Use passed totalPrice if available (from reservation), otherwise calculate
    if (totalPrice && totalPrice > 0) {
      const totalAmount = parseFloat(totalPrice);
      console.log('Using passed totalPrice:', totalAmount);
      // The totalPrice should already include the service fee
      const serviceFee = Math.round((totalAmount / 1.05) * 0.05); // Extract service fee
      const subtotal = totalAmount - serviceFee;
      return {
        days: diffDays,
        dailyRate,
        subtotal: subtotal,
        serviceFee: serviceFee,
        total: totalAmount,
      };
    } else {
      // Fallback to original calculation
      const subtotal = dailyRate * diffDays;
      const serviceFee = Math.round(subtotal * 0.05); // 5% service fee
      const total = subtotal + serviceFee;

      return {
        days: diffDays,
        dailyRate,
        subtotal,
        serviceFee,
        total,
      };
    }
  }, [startDate, endDate, itemData?.price, totalPrice]);

  // Create PayCard payment link (preferred flow) via /epay/create
  useEffect(() => {
    const createPaymentLink = async () => {
      try {
        if (!rentalDetails?.total || !orderId) return;
        const amount = Number(rentalDetails.total.toFixed(0));
        const callbackUrl = `${BASE_URL}payment/callback`;
        // Use a neutral redirect (no params) to avoid "Missing transaction reference" page
        const redirectUrl = `${BASE_URL}`;
        const body = new URLSearchParams({
          c: merchantId,
          'paycard-amount': String(amount),
          'paycard-description': `Car/House Rental - ${itemData?.name || itemData?.model || ''}`,
          reference: orderId,
          'paycard-callback-url': callbackUrl,
          'paycard-redirect-with-get': 'on',
          'paycard-redirect-url': redirectUrl,
          firstname: currentUser?.name?.split(' ')[0] || '',
          lastname: currentUser?.name?.split(' ').slice(1).join(' ') || '',
          email: currentUser?.email || '',
          tel: currentUser?.phoneNumber || '',
        }).toString();
        console.log('Creating PayCard link...');
        const resp = await fetch('https://mapaycard.com/epay/create/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body,
        });
        const json = await resp.json();
        console.log('PayCard create response:', json);
        if (json?.code === 0 && json?.payment_url) {
          setPaymentUrl(json.payment_url);
          // Capture operation reference for later verification
          if (json.operation_reference) setReference(json.operation_reference);
          else {
            const guessed = extractOperationReferenceFromPaymentUrl(json.payment_url);
            if (guessed) setReference(guessed);
          }
        } else {
          showFlash(json?.error_message || t('paymentInitFailed') || 'Failed to initialize payment. Please try again.', 'error');
        }
      } catch (e) {
        console.error('Error creating PayCard link:', e);
        showFlash(t('paymentLinkError') || 'Error creating payment link. Please try again.', 'error');
      }
    };
    createPaymentLink();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId, merchantId, rentalDetails?.total]);

  // Generate PayCard HTML form (fallback-only; primary flow uses payment_url)
  const generatePayCardForm = () => {
    const amount = rentalDetails.total.toFixed(0);
    // Use main callback URL for server-to-server notification
    const callbackUrl = `${BASE_URL}payment/callback`;
    // Neutral redirect URL; we verify with stored reference
    const redirectUrl = `${BASE_URL}`;
    
    // Debug logging for amount calculation
    console.log('PayCard Amount Calculation:', {
      rentalDetails,
      amount,
      totalPrice: totalPrice,
      itemData: itemData?.price
    });
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>PayCard Payment</title>
        <style>
          body { 
            margin: 0; 
            padding: 0; 
            background: white;
          }
        </style>
      </head>
      <body>
        <!-- PayCard form according to official documentation -->
        <form action="https://mapaycard.com/epay/" method="POST" id="paymentForm">
            <!-- Required fields according to PayCard documentation -->
            <input type="hidden" name="c" value="${merchantId}">
            <input type="hidden" name="paycard-amount" value="${amount}">
            <input type="hidden" name="paycard-description" value="Car/House Rental - ${itemData?.name || itemData?.model}">
            <input type="hidden" name="reference" value="${orderId}">
            
            <!-- Callback URL for server-to-server notification -->
            <input type="hidden" name="paycard-callback-url" value="${callbackUrl}">
            
            <!-- Redirect URL for user after payment -->
            <input type="hidden" name="paycard-redirect-with-get" value="on">
            <input type="hidden" name="paycard-redirect-url" value="${redirectUrl}">
            
            <!-- Customer information (optional but recommended) -->
            <input type="hidden" name="firstname" value="${currentUser?.name?.split(' ')[0] || ''}">
            <input type="hidden" name="lastname" value="${currentUser?.name?.split(' ').slice(1).join(' ') || ''}">
            <input type="hidden" name="email" value="${currentUser?.email || ''}">
            <input type="hidden" name="tel" value="${currentUser?.phoneNumber || ''}">
            
            <!-- Custom data to receive in callback -->
            <input type="hidden" name="order_id" value="${orderId}">
            <input type="hidden" name="reservation_id" value="${reservationId}">
            
          </form>

        <script>
          // Auto-submit form immediately when page loads
          window.onload = function() {
            console.log('PayCard payment page loaded - auto-submitting...');
            console.log('Order ID:', '${orderId}');
            console.log('Amount:', '${amount}');
            console.log('Merchant ID:', '${merchantId}');
            
            // Log form data for debugging
            const form = document.getElementById('paymentForm');
            const formData = new FormData(form);
            console.log('PayCard form data:');
            for (let [key, value] of formData.entries()) {
              console.log(key + ': ' + value);
            }
            
            // Auto-submit form immediately - no delay
            console.log('Auto-submitting PayCard form immediately...');
            form.submit();
          };
        </script>
      </body>
      </html>
    `;
  };

  // Check reservation status via backend
  const checkReservationStatus = async (reservationId) => {
    try {
      console.log(`Checking reservation status for: ${reservationId}`);
      const response = await fetch(`${BASE_URL}reservation/${reservationId}/status`);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log('Backend response:', data);
      
      if (data.success) {
        console.log('Reservation status:', data);
        return data; // Backend returns data directly in the response, not in data.data
      } else {
        console.error('Failed to check reservation status:', data.message);
        return null;
      }
    } catch (error) {
      console.error('Error checking reservation status:', error);
      return null;
    }
  };

  // Fallback verification timer - triggers if no callback is detected within 30 seconds
  // useEffect(() => {
  //   const fallbackTimer = setTimeout(() => {
  //     if (!verifying) {
  //       console.log('⏰ Fallback timer triggered - starting payment verification...');
  //       setVerifying(true);
  //       startPaymentVerification();
  //     }
  //   }, 30000); // 30 seconds fallback

  //   return () => clearTimeout(fallbackTimer);
  // }, [verifying]);



  // Test backend connection
  const testBackendConnection = async () => {
    try {
      console.log('🔧 Testing backend connection...');
      showFlash(t('testingBackendConnection') || '🔧 Testing backend connection...', 'info');
      
      const response = await fetch(`${BASE_URL}payment/test`);
      const data = await response.json();
      
      console.log('🔧 Backend test response:', data);
      
      if (data.success) {
        showFlash(t('backendConnectionSuccess') || '✅ Backend connection successful!', 'success');
      } else {
        showFlash(t('backendConnectionFailed') || '❌ Backend connection failed!', 'error');
      }
    } catch (error) {
      console.error('❌ Backend connection test failed:', error);
      showFlash(t('backendConnectionTestFailed') || '❌ Backend connection test failed!', 'error');
    }
  };

  // Simulate complete payment flow for testing
  const simulatePaymentSuccess = async () => {
    try {
      console.log('🧪 TESTING MODE: Simulating payment success...');
      console.log('Reservation ID:', reservationId);
      console.log('Owner ID:', ownerId);
      console.log('User ID:', currentUser.uid);
      console.log('Total Amount:', rentalDetails?.total || totalPrice);
      
      setVerifying(true);
      
      // Show immediate feedback
      showFlash(t('testingPaymentSimulation') || '🧪 Testing payment simulation started...', 'info');
      
      // Simulate the exact same flow as real payment
      await processSuccessfulPayment();
      
      console.log('✅ TESTING MODE: Payment simulation completed successfully!');
      
    } catch (error) {
      console.error('❌ TESTING MODE: Payment simulation failed:', error);
      setVerifying(false);
      showFlash(t('testingPaymentFailed') || '❌ Testing payment failed. Please try again.', 'error');
    }
  };


  const processSuccessfulPayment = async (orderIdParam = null, referenceParam = null) => {
    // Guard against duplicate processing
    if (paymentProcessed) {
      console.log('⚠️ Payment already processed, skipping duplicate processing');
      return;
    }
    
    // Additional guard: check if we're already processing
    if (verifying) {
      console.log('⚠️ Payment verification already in progress, skipping duplicate processing');
      return;
    }
    
    // Global processing lock to prevent multiple simultaneous executions
    if (processingLock) {
      console.log('⚠️ Payment processing is locked, skipping duplicate processing');
      return;
    }
    
    setPaymentProcessed(true);
    setVerifying(true);
    setProcessingLock(true);
    
    // Use provided parameters or fallback to state
    const finalOrderId = orderIdParam || orderId;
    const finalReference = referenceParam || reference;
    
    try {
      // console.log('=== PROCESSING SUCCESSFUL PAYMENT ===');
      // console.log('📋 Payment Details:');
      // console.log('  - Reservation ID:', reservationId);
      // console.log('  - Owner ID:', ownerId);
      // console.log('  - User ID:', currentUser.uid);
      // console.log('  - User Name:', currentUser?.name);
      
      // Generate unique transaction IDs to prevent duplicates
      const transactionTimestamp = Date.now();
      const ownerTransactionId = `${ownerId}_${transactionTimestamp}`;
      const userTransactionId = `${currentUser.uid}_${transactionTimestamp}`;
      
      // Ensure we have a valid reservationId for use throughout the function
      const validReservationId = reservationId || reservationData?.id || 'unknown';
      
      // console.log('  - User Email:', currentUser?.email);
      // console.log('  - User Phone:', currentUser?.phoneNumber);
      // console.log('  - Total Amount:', rentalDetails?.total || totalPrice);
      // console.log('  - Order ID:', finalOrderId);
      // console.log('  - Reference:', finalReference);
      // console.log('  - Item Data:', itemData?.name || itemData?.model);
      // console.log('  - Start Date:', startDate);
      // console.log('  - End Date:', endDate);
      // console.log('  - Valid Reservation ID:', validReservationId);
      if (reservationId) {
        // First check if reservation is already confirmed via backend
        let reservationStatus = await checkReservationStatus(reservationId);
        if (reservationStatus && reservationStatus.paymentCompleted) {
          console.log('✅ Reservation already confirmed via backend');
        } else {
          // Update reservation status
          const backendData = {
            status: 'confirmed',
            paymentCompleted: true,
            paymentDate: new Date().toISOString(),
            transactionId: finalOrderId,
            userId: currentUser.uid,
            sellerId: ownerId,
            listingId: itemData?.id || itemData?.documentId,
            startDate: startDate,
            endDate: endDate || startDate,
            type: itemData?.type || 'car',
            totalPrice: rentalDetails?.total || totalPrice,
            title: itemData?.name || itemData?.model || 'Reservation',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };
          
          console.log('🌐 Sending reservation update to backend:', {
            reservationId,
            listingId: backendData.listingId,
            startDate: backendData.startDate,
            endDate: backendData.endDate,
            status: backendData.status,
            paymentCompleted: backendData.paymentCompleted,
            type: backendData.type,
            totalPrice: backendData.totalPrice,
            title: backendData.title
          });
          
          const updateResponse = await fetch(`${BASE_URL}reservation/${reservationId}/status`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(backendData)
          });
          if (updateResponse.ok) {
            const updateData = await updateResponse.json();
            reservationStatus = updateData?.reservation || updateData;
            // console.log('✅ Reservation status updated via backend:', updateData);
          } else {
            const errorText = await updateResponse.text();
            // console.error('Backend error response:', errorText);
            // Fallback: update Firestore locally and drop a single payment notification message
            try {
              const reservationData = {
                  status: 'confirmed',
                  paymentCompleted: true,
                  paymentDate: new Date().toISOString(),
                transactionId: finalOrderId,
                userId: currentUser.uid,
                sellerId: ownerId,
                listingId: itemData?.id || itemData?.documentId,
                type: itemData?.type || 'car', // Default to car if type not specified
                totalPrice: rentalDetails?.total || totalPrice,
                startDate: firestore.Timestamp.fromDate(new Date(startDate)),
                endDate: firestore.Timestamp.fromDate(new Date(endDate || startDate)),
                title: itemData?.name || itemData?.model || 'Reservation',
                  createdAt: firestore.FieldValue.serverTimestamp(),
                updatedAt: firestore.FieldValue.serverTimestamp()
              };
              
              console.log('💾 Saving reservation to Firestore with data:', {
                reservationId,
                listingId: reservationData.listingId,
                startDate: startDate,
                endDate: endDate,
                status: reservationData.status,
                paymentCompleted: reservationData.paymentCompleted,
                startDateTimestamp: reservationData.startDate,
                endDateTimestamp: reservationData.endDate
              });
              
              await firestore()
                .collection(FIREBASE_COLLECTION.RESERVATIONS)
                .doc(reservationId)
                .set(reservationData, { merge: true });
                
              console.log('✅ Reservation saved to Firestore successfully');
              const fallbackDoc = await firestore()
                .collection(FIREBASE_COLLECTION.RESERVATIONS)
                .doc(reservationId)
                .get();
              reservationStatus = fallbackDoc.data();
            } catch (fallbackError) {
              console.warn('Local fallback update failed:', fallbackError);
            }
          }
        }
        if (!reservationStatus) {
          const reservationDoc = await firestore()
            .collection(FIREBASE_COLLECTION.RESERVATIONS)
            .doc(reservationId)
            .get();
          reservationStatus = reservationDoc.data();
        }

        const reservationData = reservationStatus || {};
        const grossTotal = reservationData.totalPrice || rentalDetails?.total || totalPrice || 0;
        const ownerAmount = reservationData.ownerAmount
          || Math.round(grossTotal * 0.95 * 100) / 100;
        // Ensure we have a valid start date
        let reservationStart = reservationData.startDate || rentalDetails?.startDate || startDate;
        if (!reservationStart) {
          reservationStart = new Date().toISOString();
        } else if (typeof reservationStart === 'string' && reservationStart.includes('1970')) {
          // Fix invalid 1970 dates
          reservationStart = new Date().toISOString();
        }

        try {
          // console.log('💰 Creating wallet transactions...');
          // console.log('  - Owner earning amount:', ownerAmount);
          // console.log('  - User payment amount:', grossTotal);
          // console.log('  - Reservation ID:', reservationId);
          // console.log('  - Reservation ID type:', typeof reservationId);
          // console.log('  - Reservation ID is null/undefined:', reservationId == null);
          // console.log('  - Reservation start date:', reservationStart);
          // console.log('  - Transaction title:', transactionTitle);
          // console.log('  - Reservation data title:', reservationData.title);
          // console.log('  - Item data name:', itemData?.name);
          // console.log('  - Item data model:', itemData?.model);
          // console.log('  - Using reservation ID:', validReservationId);
          
          // Check if transactions already exist to prevent duplicates
          // Use multiple queries to catch duplicates with different reference values
          const existingOwnerTx1 = await firestore()
            .collection(FIREBASE_COLLECTION.WALLET_TRANSACTIONS)
            .where('userId', '==', ownerId)
            .where('reservationId', '==', validReservationId)
            .where('type', '==', 'owner_earning')
            .where('reference', '==', finalOrderId)
                .get();

          const existingOwnerTx2 = await firestore()
            .collection(FIREBASE_COLLECTION.WALLET_TRANSACTIONS)
            .where('userId', '==', ownerId)
            .where('reservationId', '==', validReservationId)
            .where('type', '==', 'owner_earning')
            .get();

          const existingUserTx1 = await firestore()
            .collection(FIREBASE_COLLECTION.WALLET_TRANSACTIONS)
            .where('userId', '==', currentUser.uid)
            .where('reservationId', '==', validReservationId)
            .where('type', '==', 'payment_made')
            .where('reference', '==', finalOrderId)
            .get();

          const existingUserTx2 = await firestore()
            .collection(FIREBASE_COLLECTION.WALLET_TRANSACTIONS)
            .where('userId', '==', currentUser.uid)
            .where('reservationId', '==', validReservationId)
            .where('type', '==', 'payment_made')
            .get();

          // Check for duplicates by amount and recent timestamp (within last 5 minutes)
          const recentTime = new Date(Date.now() - 5 * 60 * 1000); // 5 minutes ago
          const existingOwnerTx = existingOwnerTx1.docs.length > 0 ? existingOwnerTx1 : 
            existingOwnerTx2.docs.filter(doc => {
              const data = doc.data();
              const txTime = data.timestamp?.toDate?.() || new Date(data.timestamp || 0);
              return Math.abs(txTime - recentTime) < 5 * 60 * 1000; // Within 5 minutes
            });

          const existingUserTx = existingUserTx1.docs.length > 0 ? existingUserTx1 : 
            existingUserTx2.docs.filter(doc => {
              const data = doc.data();
              const txTime = data.timestamp?.toDate?.() || new Date(data.timestamp || 0);
              return Math.abs(txTime - recentTime) < 5 * 60 * 1000; // Within 5 minutes
            });

          // Get proper title for transaction description
          const transactionTitle = reservationData.title || 
                                 itemData?.name || 
                                 itemData?.model || 
                                 itemData?.title || 
                                 'Reservation';
          
          // Only create owner transaction if it doesn't exist
          if (existingOwnerTx.length === 0) {
            await addDocument(FIREBASE_COLLECTION.WALLET_TRANSACTIONS, {
              userId: ownerId,
              reservationId: validReservationId,
              type: 'owner_earning',
              amount: ownerAmount,
              status: 'pending',
              reference: finalOrderId,
              reservationDate: reservationStart,
                  timestamp: firestore.FieldValue.serverTimestamp(),
              description: `Reservation earning for ${transactionTitle}`,
            });
            console.log('✅ Owner earning transaction created');
          } else {
            console.log('⚠️ Owner earning transaction already exists, skipping');
          }

          // Only create user transaction if it doesn't exist
          if (existingUserTx.length === 0) {
            await addDocument(FIREBASE_COLLECTION.WALLET_TRANSACTIONS, {
              userId: currentUser.uid,
              reservationId: validReservationId,
              type: 'payment_made',
              amount: grossTotal,
              status: 'completed',
              reference: finalOrderId,
              reservationDate: reservationStart,
              timestamp: firestore.FieldValue.serverTimestamp(),
              description: `Payment for ${transactionTitle}`,
            });
            console.log('✅ User payment transaction created');
          } else {
            console.log('⚠️ User payment transaction already exists, skipping');
          }
        } catch (walletError) {
          console.warn('❌ Failed to record wallet transactions:', walletError);
        }

        console.log('🔄 Triggering reservation refresh...');
        triggerReservationRefresh?.();
        console.log('✅ Reservation refresh triggered - this should cause calendar to refresh blocked dates');
        
        // Force immediate refresh by triggering multiple refresh calls
        setTimeout(() => {
          console.log('🔄 Delayed refresh trigger...');
          triggerReservationRefresh?.();
        }, 1000);
        
        setTimeout(() => {
          console.log('🔄 Second delayed refresh trigger...');
          triggerReservationRefresh?.();
        }, 3000);

        try {
          console.log('📱 Sending push notifications...');
          const ownerProfile = await getDocumentData(FIREBASE_COLLECTION.USERS, ownerId);
          if (ownerProfile?.fcmToken) {
            console.log('📤 Sending notification to owner:', ownerProfile.name || ownerId);
            await sendNotification(
              t('paymentReceivedFor') || 'Payment received for',
              `${t('reservation') || 'reservation'} ${reservationData.title || itemData?.name || ''}`,
              ownerProfile.fcmToken,
              ownerId,
              'booking',
              currentUser.uid,
              { action: 'open_wallet', reservationId }
            );
            console.log('✅ Owner notification sent');
          } else {
            console.log('⚠️ Owner FCM token not found');
          }

          const userProfile = await getDocumentData(FIREBASE_COLLECTION.USERS, currentUser.uid);
          if (userProfile?.fcmToken) {
            console.log('📤 Sending notification to user:', userProfile.name || currentUser.uid);
            await sendNotification(
              t('paymentFor') || 'Payment for',
              `${t('reservationConfirmed') || 'Reservation confirmed'}: ${reservationData.title || itemData?.name || ''}`,
              userProfile.fcmToken,
              currentUser.uid,
              'booking',
              ownerId,
              { action: 'open_reservations', reservationId }
            );
            console.log('✅ User notification sent');
          } else {
            console.log('⚠️ User FCM token not found');
          }
        } catch (notificationError) {
          console.warn('❌ Failed to send confirmation notifications:', notificationError);
        }

        // Create chat messages for payment confirmation
        try {
          console.log('💬 Creating chat messages for payment confirmation...');
          console.log('  - Chat ID:', chatId || `${ownerId}_${currentUser.uid}`);
          console.log('  - Owner ID:', ownerId);
          console.log('  - User ID:', currentUser.uid);
          console.log('  - Reservation ID:', validReservationId);
          
          // Get proper title for transaction description
          const transactionTitle = reservationData.title || 
                                 itemData?.name || 
                                 itemData?.model || 
                                 itemData?.title || 
                                 'Reservation';
          
          console.log('  - Transaction title:', transactionTitle);
          console.log('  - Amount:', grossTotal);
          
          const messageChatId = chatId || `${ownerId}_${currentUser.uid}`;
          const ownerMessage = `${t('paymentReceivedFor') || 'Payment received for'} ${transactionTitle}`;
          const userMessage = `${t('paymentFor') || 'Payment for'} ${t('reservationConfirmed') || 'Reservation confirmed'}: ${transactionTitle}`;
          
          console.log('  - Owner message:', ownerMessage);
          console.log('  - User message:', userMessage);
          
          // Message to owner
          const ownerMessageData = {
            chatId: messageChatId,
            senderId: 'system',
            receiverId: ownerId,
            message: ownerMessage,
            timestamp: firestore.FieldValue.serverTimestamp(),
            type: 'payment_confirmation',
            reservationId: validReservationId,
            amount: grossTotal,
            isSystemMessage: true,
            read: false
          };
          
          console.log('  - Creating owner message with data:', ownerMessageData);
          const ownerMessageRef = await addDocument(FIREBASE_COLLECTION.MESSAGES, ownerMessageData);
          console.log('✅ Owner payment confirmation message created with ID:', ownerMessageRef.id);

          // Message to user
          const userMessageData = {
            chatId: messageChatId,
            senderId: 'system',
            receiverId: currentUser.uid,
            message: userMessage,
            timestamp: firestore.FieldValue.serverTimestamp(),
            type: 'payment_confirmation',
            reservationId: validReservationId,
            amount: grossTotal,
            isSystemMessage: true,
            read: false
          };
          
          console.log('  - Creating user message with data:', userMessageData);
          const userMessageRef = await addDocument(FIREBASE_COLLECTION.MESSAGES, userMessageData);
          console.log('✅ User payment confirmation message created with ID:', userMessageRef.id);
          
          // Verify messages were created by querying them back
          try {
            const messagesQuery = await firestore()
              .collection(FIREBASE_COLLECTION.MESSAGES)
              .where('chatId', '==', messageChatId)
              .where('type', '==', 'payment_confirmation')
              .where('reservationId', '==', validReservationId)
              .get();
            
            console.log('📊 Verification: Found', messagesQuery.docs.length, 'payment confirmation messages in chat');
            messagesQuery.docs.forEach((doc, index) => {
              const data = doc.data();
              console.log(`  Message ${index + 1}:`, {
                id: doc.id,
                senderId: data.senderId,
                receiverId: data.receiverId,
                message: data.message,
                type: data.type,
                reservationId: data.reservationId
              });
            });
          } catch (verifyError) {
            console.warn('⚠️ Could not verify message creation:', verifyError);
          }
          
        } catch (messageError) {
          console.error('❌ Failed to create payment confirmation messages:', messageError);
          console.error('❌ Message error details:', {
            message: messageError.message,
            stack: messageError.stack,
            code: messageError.code
          });
        }
      }
      setPaymentStatus('success');
      showFlash(t('paymentCompletedSuccessfully') || t(' Payment completed successfully! Your reservation is confirmed.'), 'success');
      
      // Clean up any failed payment_pending reservations for this user and listing
      try {
        const failedReservations = await firestore()
          .collection(FIREBASE_COLLECTION.RESERVATIONS)
          .where('userId', '==', currentUser.uid)
          .where('listingId', '==', itemData?.id || itemData?.documentId)
          .where('status', '==', 'payment_pending')
          .get();
        
        const batch = firestore().batch();
        failedReservations.docs.forEach(doc => {
          if (doc.id !== validReservationId) {
            console.log('🧹 Cleaning up failed payment reservation:', doc.id);
            batch.delete(doc.ref);
          }
        });
        await batch.commit();
        console.log('✅ Cleaned up failed payment reservations');
      } catch (cleanupError) {
        console.warn('⚠️ Failed to cleanup old reservations:', cleanupError);
      }
      
      // Navigate back to the Home tab inside BottomNavigation
      setTimeout(() => {
        navigation.navigate(TAB.BOTTOM, { screen: SCREEN.HOME });
      }, 600);
    } catch (e) {
      setPaymentStatus('failure');
      console.warn('Error updating reservation status or creating wallet transactions:', e);
      showFlash(t('paymentProcessedWithError') || '❌ Payment processed but an error occurred. Please check your reservation.', 'error');
    } finally {
      // Always release the processing lock
      setProcessingLock(false);
    setVerifying(false);
    }
    console.log('=== PAYMENT PROCESSING COMPLETED ===');
  };


  const handleWebViewNavigationStateChange = (navState) => {
    const { url } = navState;
    console.log('WebView navigation:', url);
    
    // Check for our success page
    const isOurSuccessPage = false; // we now rely on callback/verify rather than success page
    
    // Check for PayCard success page patterns
    const isPayCardSuccess = url.includes('status=success') ||
                            url.includes('payment=success') ||
                            url.includes('result=success') ||
                            url.includes('success=true') ||
                            url.includes('transaction=success') ||
                            url.includes('paycard.com') && (url.includes('success') || url.includes('complete'));
    
    // Check for callback redirects to our backend
    const isBackendCallback = url.includes('payment/callback');
    
    // Check for any redirect that's not the PayCard domain (means user is being redirected back)
    const isRedirect = !url.includes('mapaycard.com') && 
                      url !== 'about:blank' && 
                      url !== '' &&
                      !url.includes('file://') &&
                      !url.includes('data:') &&
                      !url.includes('javascript:');
    
    if (isOurSuccessPage || isPayCardSuccess || isBackendCallback || isRedirect) {
      console.log('✅ Detected payment completion, starting verification...');
      console.log('Navigation URL:', url);
      console.log('isOurSuccessPage:', isOurSuccessPage);
      console.log('isPayCardSuccess:', isPayCardSuccess);
      console.log('isBackendCallback:', isBackendCallback);
      console.log('isRedirect:', isRedirect);
      
      setVerifying(true);
      // Hide third-party or backend page content while verifying
      setWebClosed(true);
      setUiNote('Processing your payment. Please wait...');
      
      // Add delay to ensure PayCard has processed the transaction
      setTimeout(() => {
        startPaymentVerification();
      }, 2000);
    }
  };

  const startPaymentVerification = async () => {
    // Guard against multiple verification attempts
    if (verifying || paymentProcessed) {
      console.log('⚠️ Payment verification already in progress or completed, skipping');
      return;
    }
    
    setVerifying(true);
    
    const ref = reference || extractOperationReferenceFromPaymentUrl(paymentUrl) || orderId;
    console.log(`Starting simple payment verification for order: ${ref}`);
    
    // Add delay to give PayCard time to process the transaction
    console.log('⏳ Waiting 3 seconds for PayCard to process transaction...');
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    try {
      // Use backend verification first (which now uses correct PayCard API)
      console.log('Trying backend verification...');
      const verifyUrl = `${BASE_URL}payment/verify/${ref}`;
      const verifyResp = await fetch(verifyUrl);
      
        if (verifyResp.ok) {
          const verifyData = await verifyResp.json();
        console.log('Backend verification response:', verifyData);
        
        if (verifyData.success) {
          console.log('Payment successful via backend verification!');
            await processSuccessfulPayment();
          return;
        } else {
          console.log('Backend verification failed:', verifyData.message || 'Unknown error');
        }
      } else {
        console.log(`Backend verification failed with status: ${verifyResp.status}`);
      }
      
      // Fallback: Try direct PayCard verification using correct API endpoint
      console.log('Backend failed, trying direct PayCard verification...');
      const merchantId = 'MTcyMzE0NDc';
      const directVerifyUrl = `https://mapaycard.com/epay/verify/?c=${merchantId}&ref=${encodeURIComponent(ref)}`;
      
      console.log('Direct PayCard verification URL:', directVerifyUrl);
      
      const directResp = await fetch(directVerifyUrl);
        if (directResp.ok) {
          const directData = await directResp.json();
        console.log('Direct PayCard response:', directData);
        
        // Check PayCard response structure according to documentation
        if (directData && directData.code === 0 && directData.transaction) {
          const transaction = directData.transaction;
          const isSuccessful = transaction.transactionType === 'payment' && 
                             (transaction.amount > 0);
          
          if (isSuccessful) {
            console.log('Payment successful via direct PayCard verification!');
            await processSuccessfulPayment();
            return;
          } else {
            console.log('Payment failed via direct PayCard verification');
            setVerifying(false);
            showFlash(t('paymentFailed') || 'Payment failed. Please try again.', 'error');
            return;
          }
        }
      }

      // Additional fallback: PayCard status endpoint
      try {
        const statusUrl = `https://mapaycard.com/epay/${merchantId}/${encodeURIComponent(ref)}/status`;
        console.log('Trying PayCard status endpoint:', statusUrl);
        const statusResp = await fetch(statusUrl);
        if (statusResp.ok) {
          const statusData = await statusResp.json();
          console.log('PayCard status response:', statusData);
          if (statusData && (statusData.status === 'success')) {
            await processSuccessfulPayment();
            return;
          }
        }
      } catch (e) {
        console.log('Status endpoint error:', e);
      }
 
      // If both fail, poll reservation status as a fallback
      console.log('Starting fallback polling for reservation status...');
      const confirmed = await pollReservationStatusUntilConfirmed(10, 3000);
      if (confirmed) {
        await processSuccessfulPayment();
        return;
      }
      setVerifying(false);
      setUiNote('Payment is being processed. We will update your reservation shortly.');
      showFlash(t('paymentProcessing') || 'Payment is being processed. Please wait a few minutes and check your reservations.', 'info');
      
    } catch (error) {
      setVerifying(false);
      console.error('Payment verification error:', error);
      showFlash(t('paymentVerificationError') || 'Error verifying payment. Please try manual verification.', 'error');
    }
  };

  // Poll backend for reservation confirmation (fallback when verification endpoints fail)
  const pollReservationStatusUntilConfirmed = async (attempts = 10, intervalMs = 3000) => {
    if (!reservationId) return false;
    for (let i = 0; i < attempts; i++) {
      try {
        const status = await checkReservationStatus(reservationId);
        if (status && (status.paymentCompleted || status.status === 'confirmed')) {
          console.log('✅ Poll detected confirmed reservation');
          return true;
        }
      } catch {}
      await new Promise(res => setTimeout(res, intervalMs));
    }
    return false;
  };

  if (!rentalDetails) {
    return (
      <Layout style={styles.container}>
        <AppHeader
          title={t('payment')}
          leftComp={
            <VectorIcon
              size={hp(2.3)}
              name="arrowleft"
              type="AntDesign"
              color={COLORS.black}
              onPress={() => navigation.goBack()}
            />
          }
        />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{t('invalidRentalData')}</Text>
        </View>
      </Layout>
    );
  }

  // Show payment status if available
  if (paymentStatus === 'success' || paymentStatus === 'failure') {
    return (
      <Layout style={styles.container}>
        <AppHeader
          title={t('payment')}
          leftComp={
            <VectorIcon
              size={hp(2.3)}
              name="arrowleft"
              type="AntDesign"
              color={COLORS.black}
              onPress={() => navigation.goBack()}
            />
          }
        />
        <View style={styles.errorContainer}>
          <Text style={[styles.errorText, { color: paymentStatus === 'success' ? COLORS.success : COLORS.error }]}> 
            {paymentStatus === 'success' ? (t('paymentSuccess') || 'Payment completed successfully! Your reservation is confirmed.') : (t('paymentFailed') || 'Payment failed. Please try again.')}
          </Text>
          <Button
            label={t('backToReservations') || 'Back to Reservations'}
            onPress={() => navigation.navigate(SCREEN.RESERVATIONS)}
            style={{ marginTop: hp(2) }}
          />
        </View>
      </Layout>
    );
  }

  return (
    <Layout style={styles.container}>
      <AppHeader
        title={t('paymentProcessing')}
        leftComp={
          <VectorIcon
            size={hp(2.3)}
            name="arrowleft"
            type="AntDesign"
            color={COLORS.black}
            onPress={() => navigation.goBack()}
          />
        }
      />
      {/* Real Payment WebView - open generated payment_url */}
      <WebView
        source={webClosed ? { html: '<html><body style="background:white"></body></html>' } : (paymentUrl ? { uri: paymentUrl } : { html: '<html><body style="font-family:sans-serif;padding:16px;">Initializing payment...</body></html>' })}
        style={styles.webView}
        onNavigationStateChange={handleWebViewNavigationStateChange}
        onMessage={(event) => {
          console.log('WebView message received:', event.nativeEvent.data);
          try {
            const data = JSON.parse(event.nativeEvent.data);
            if (data.type === 'payment_success') {
              console.log('✅ Payment success message from WebView');
              if (!verifying) {
                setVerifying(true);
                setTimeout(() => {
                  startPaymentVerification();
                }, 2000);
              }
            }
          } catch (e) {
            console.log('Non-JSON message from WebView:', event.nativeEvent.data);
          }
        }}
        startInLoadingState={true}
        scalesPageToFit={true}
        javaScriptEnabled={true}
        domStorageEnabled={true}
      />
    </Layout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  webView: {
    flex: 1,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: hp(3),
  },
  errorText: {
    ...TEXT_STYLE.textMedium,
    color: COLORS.grey,
    textAlign: 'center',
  },
  // Testing Mode Styles
  testingContainer: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  testingContent: {
    padding: hp(2),
  },
  testingHeader: {
    alignItems: 'center',
    marginBottom: hp(3),
    padding: hp(2),
    backgroundColor: COLORS.primary + '10',
    borderRadius: 10,
  },
  testingTitle: {
    ...TEXT_STYLE.textLarge,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: hp(0.5),
  },
  testingSubtitle: {
    ...TEXT_STYLE.textMedium,
    color: COLORS.grey,
    textAlign: 'center',
  },
  paymentSummary: {
    backgroundColor: COLORS.white,
    borderRadius: 10,
    padding: hp(2),
    marginBottom: hp(2),
    borderWidth: 1,
    borderColor: COLORS.grey + '20',
  },
  summaryTitle: {
    ...TEXT_STYLE.textLarge,
    fontWeight: 'bold',
    color: COLORS.black,
    marginBottom: hp(1.5),
    textAlign: 'center',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: hp(0.5),
  },
  summaryLabel: {
    ...TEXT_STYLE.textMedium,
    color: COLORS.grey,
  },
  summaryValue: {
    ...TEXT_STYLE.textMedium,
    fontWeight: '600',
    color: COLORS.black,
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: COLORS.grey + '30',
    marginTop: hp(1),
    paddingTop: hp(1),
  },
  totalLabel: {
    ...TEXT_STYLE.textLarge,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  totalValue: {
    ...TEXT_STYLE.textLarge,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  testingInfo: {
    backgroundColor: COLORS.success + '10',
    borderRadius: 10,
    padding: hp(2),
    marginBottom: hp(3),
  },
  infoTitle: {
    ...TEXT_STYLE.textMedium,
    fontWeight: 'bold',
    color: COLORS.success,
    marginBottom: hp(1),
  },
  infoItem: {
    ...TEXT_STYLE.textSmall,
    color: COLORS.success,
    marginBottom: hp(0.5),
  },
  testButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    padding: hp(2),
    alignItems: 'center',
    marginBottom: hp(2),
  },
  testButtonDisabled: {
    backgroundColor: COLORS.grey,
  },
  testButtonSecondary: {
    backgroundColor: COLORS.orange,
  },
  testButtonText: {
    ...TEXT_STYLE.textMedium,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  processingInfo: {
    backgroundColor: COLORS.primary + '10',
    borderRadius: 10,
    padding: hp(2),
    alignItems: 'center',
  },
  processingText: {
    ...TEXT_STYLE.textMedium,
    color: COLORS.primary,
    textAlign: 'center',
  },
  toggleButton: {
    backgroundColor: COLORS.primary + '20',
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.5),
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  toggleButtonText: {
    ...TEXT_STYLE.textSmall,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  debugInfo: {
    backgroundColor: COLORS.grey + '10',
    borderRadius: 10,
    padding: hp(2),
    marginBottom: hp(2),
  },
  debugTitle: {
    ...TEXT_STYLE.textMedium,
    fontWeight: 'bold',
    color: COLORS.grey,
    marginBottom: hp(1),
  },
  debugItem: {
    ...TEXT_STYLE.textSmall,
    color: COLORS.grey,
    marginBottom: hp(0.3),
  },
});

export default PaymentScreen;
