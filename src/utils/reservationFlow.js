// Reservation Flow Utility Functions
import firestore from '@react-native-firebase/firestore';
import { showFlash } from '../helpers';
import { FIREBASE_COLLECTION } from '../enums';

// Handle owner accepting reservation request
export const handleOwnerAcceptReservation = async (messageData, ownerId, currentUser, t = (key) => key) => {
  try {
    console.log('=== OWNER ACCEPTING RESERVATION ===');
    console.log('Message data:', messageData);
    console.log('Owner ID:', ownerId);
    console.log('Current user:', currentUser.uid);

    const { reservationData } = messageData;
    const { reservationId, customerId } = reservationData;

    // Mark reservation as accepted by owner but DO NOT confirm until payment completes
    await firestore().collection(FIREBASE_COLLECTION.RESERVATIONS).doc(reservationId).update({
      ownerAcceptedAt: new Date().toISOString(),
      ownerAcceptedBy: ownerId,
      status: 'pending', // keep pending until payment
    });

    // Create chat between user and owner if it doesn't exist
    const chatId = [customerId, ownerId].sort().join('_');
    const chatRef = firestore().collection(FIREBASE_COLLECTION.CHATS).doc(chatId);
    
    // Check if chat exists, if not create it
    const chatDoc = await chatRef.get();
    if (!chatDoc.exists) {
      await chatRef.set({
        participants: [customerId, ownerId],
        lastMessage: null,
        createdAt: firestore.FieldValue.serverTimestamp(),
        updatedAt: firestore.FieldValue.serverTimestamp()
      });
    }

    // Send confirmation message to user with payment options
    const confirmationMessage = {
      sender: ownerId,
      receiver: customerId,
      type: 'reservation_accepted',
      message: t('reservationRequestAcceptedMessage') || 'Your reservation request has been accepted! Please complete your payment to confirm your booking.',
      read: false,
      timestamp: firestore.FieldValue.serverTimestamp(),
      reservationData: {
        reservationId: reservationId,
        listingId: reservationData.listingId,
        title: reservationData.title,
        image: reservationData.image,
        days: reservationData.days,
        startDate: reservationData.startDate,
        endDate: reservationData.endDate,
        dailyRate: reservationData.dailyRate,
        reservationAmount: reservationData.reservationAmount,
        platformFee: reservationData.platformFee,
        totalPrice: reservationData.totalPrice,
        ownerName: currentUser.name || 'Property Owner',
        ownerId: ownerId
      }
    };

    await chatRef.collection(FIREBASE_COLLECTION.MESSAGES).add(confirmationMessage);
    
    // Update chat with last message
    await chatRef.update({
      lastMessage: confirmationMessage,
      updatedAt: firestore.FieldValue.serverTimestamp()
    });

    console.log('✅ Reservation accepted and confirmation message sent to user');
    showFlash(t('reservationRequestAccepted') || 'Reservation request accepted! User has been notified to complete payment.', 'success');
    
    return { success: true, message: 'Reservation accepted successfully' };
  } catch (error) {
    console.error('Error accepting reservation:', error);
    showFlash(t('errorAcceptingReservation') || 'Error accepting reservation. Please try again.', 'error');
    return { success: false, error: error.message };
  }
};

// Handle owner rejecting reservation request
export const handleOwnerRejectReservation = async (messageData, ownerId, currentUser, t = (key) => key) => {
  try {
    console.log('=== OWNER REJECTING RESERVATION ===');
    
    const { reservationData } = messageData;
    const { reservationId, customerId } = reservationData;

    // Update reservation status to 'rejected'
    await firestore().collection(FIREBASE_COLLECTION.RESERVATIONS).doc(reservationId).update({
      status: 'rejected',
      rejectedAt: new Date().toISOString(),
      rejectedBy: ownerId
    });

    // Create chat between user and owner if it doesn't exist
    const chatId = [customerId, ownerId].sort().join('_');
    const chatRef = firestore().collection(FIREBASE_COLLECTION.CHATS).doc(chatId);
    
    // Check if chat exists, if not create it
    const chatDoc = await chatRef.get();
    if (!chatDoc.exists) {
      await chatRef.set({
        participants: [customerId, ownerId],
        lastMessage: null,
        createdAt: firestore.FieldValue.serverTimestamp(),
        updatedAt: firestore.FieldValue.serverTimestamp()
      });
    }

    // Send rejection message to user
    const rejectionMessage = {
      sender: ownerId,
      receiver: customerId,
      type: 'reservation_rejected',
      message: `Sorry, your reservation request has been declined. Please try other available dates or properties.`,
      read: false,
      timestamp: firestore.FieldValue.serverTimestamp(),
      reservationData: {
        reservationId: reservationId,
        title: reservationData.title,
        ownerName: currentUser.name || 'Property Owner'
      }
    };

    await chatRef.collection(FIREBASE_COLLECTION.MESSAGES).add(rejectionMessage);
    
    // Update chat with last message
    await chatRef.update({
      lastMessage: rejectionMessage,
      updatedAt: firestore.FieldValue.serverTimestamp()
    });

    console.log('✅ Reservation rejected and rejection message sent to user');
    showFlash(t('reservationRequestDeclined') || 'Reservation request declined. User has been notified.', 'success');
    
    return { success: true, message: 'Reservation rejected successfully' };
  } catch (error) {
    console.error('Error rejecting reservation:', error);
    showFlash(t('errorRejectingReservation') || 'Error rejecting reservation. Please try again.', 'error');
    return { success: false, error: error.message };
  }
};

// Handle user initiating payment from accepted reservation
export const handleUserInitiatePayment = async (messageData, userId, navigation, t = (key) => key) => {
  try {
    console.log('=== USER INITIATING PAYMENT ===');
    
    const { reservationData } = messageData;
    
    // Navigate to PaymentScreen with all required data
    navigation.navigate('PaymentScreen', {
      itemData: { 
        name: reservationData.title, 
        price: reservationData.dailyRate 
      },
      startDate: reservationData.startDate,
      endDate: reservationData.endDate,
      notes: '',
      reservationId: reservationData.reservationId,
      chatId: [userId, reservationData.ownerId].sort().join('_'),
      ownerId: reservationData.ownerId,
      totalPrice: reservationData.totalPrice,
      reservationAmount: reservationData.reservationAmount,
      platformFee: reservationData.platformFee
    });

    return { success: true };
  } catch (error) {
    console.error('Error initiating payment:', error);
    showFlash(t('errorInitiatingPayment') || 'Error initiating payment. Please try again.', 'error');
    return { success: false, error: error.message };
  }
};
