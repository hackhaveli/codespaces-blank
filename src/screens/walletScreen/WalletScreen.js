import React, { useState, useEffect, useMemo } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View,
  StyleSheet,
  FlatList,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { Layout, Label, Button, VectorIcon } from '../../common';
import { AppHeader } from '../../components';
import { useAuth, useLanguage } from '../../contexts';
import {
  COLORS,
  TEXT_STYLE,
  hp,
  wp,
  FIREBASE_COLLECTION,
  SCREEN,
  BASE_URL,
} from '../../enums';
import { showFlash } from '../../helpers';
import firestore, { getFirestore, collection, query, where, getDocs, doc, getDoc, writeBatch, limit, collectionGroup } from '@react-native-firebase/firestore';
import { getDocumentData, addDocument } from '../../services';

const formatCurrency = (value) => {
  const safeNumber = Number(value);
  if (!Number.isFinite(safeNumber)) {
    return '0';
  }

  const normalized = Math.max(0, Math.round(safeNumber));
  return normalized.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
};

const extractReservationTotal = (reservation = {}) => {
  const candidates = [
    reservation.totalPrice,
    reservation.totalAmount,
    reservation.total,
    reservation.amount,
    reservation.price,
  ];

  for (const candidate of candidates) {
    const numericValue = Number(candidate);
    if (Number.isFinite(numericValue) && numericValue > 0) {
      return numericValue;
    }
  }

  return 0;
};

const WalletScreen = ({ navigation }) => {
  const { currentUser } = useAuth();
  const { t } = useLanguage();
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [reservations, setReservations] = useState([]);
  const [walletTransactions, setWalletTransactions] = useState([]);
  const [withdrawing, setWithdrawing] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [currentUserData, setCurrentUserData] = useState(null);

  // Calculate wallet balances - using multiple sources for accuracy
  // NOTE: Temporarily classify owner earnings as available immediately until payout scheduling is finalized
  const walletSummary = useMemo(() => {
    const summary = {
      pending: 0,
      available: 0,
      paidByUser: 0,
      refundBalance: 0,
      netAmount: 0
    };

    console.log('💰 Wallet Summary Calculation:');
    console.log('  - walletTransactions length:', walletTransactions?.length || 0);
    console.log('  - currentUserData?.walletBalance:', currentUserData?.walletBalance);

    // If user's walletBalance is explicitly 0, return zero balance regardless of transactions
    if (currentUserData?.walletBalance === 0) {
      console.log('  - User walletBalance is 0, returning zero balance');
      return summary;
    }

    if (!Array.isArray(walletTransactions) || walletTransactions.length === 0) {
      console.log('  - No wallet transactions found, returning zero balance');
      return summary;
    }

    const processedAvailableRefs = new Set();
    const processedPendingRefs = new Set();

    walletTransactions.forEach((tx, index) => {
      const amount = Number(tx.amount) || 0;
      const referenceKey = tx.reference || tx.reservationId || tx.documentId || tx.id || `${tx.type}_${Math.random()}`;

      console.log(`  - Transaction ${index}: ${tx.type} - ${amount} (${tx.status})`);

      switch (tx.type) {
        case 'owner_earning':
        case 'payment_received':
          // Treat earnings as immediately available while keeping pending tally for reference
            if (!processedPendingRefs.has(referenceKey)) {
              processedPendingRefs.add(referenceKey);
              summary.pending += amount;
            console.log(`    - Added to pending: ${amount} (total pending: ${summary.pending})`);
            }
            if (!processedAvailableRefs.has(referenceKey)) {
              processedAvailableRefs.add(referenceKey);
              summary.available += amount;
            console.log(`    - Added to available: ${amount} (total available: ${summary.available})`);
          }
          break;
        case 'withdrawal_payment':
          if ((tx.status === 'completed' || tx.status === 'available') && !processedAvailableRefs.has(referenceKey)) {
            processedAvailableRefs.add(referenceKey);
            summary.available += amount;
            console.log(`    - Added withdrawal to available: ${amount} (total available: ${summary.available})`);
          }
          break;
        case 'refund':
          if (tx.status === 'available' && !processedAvailableRefs.has(referenceKey)) {
            processedAvailableRefs.add(referenceKey);
            summary.refundBalance += amount;
            console.log(`    - Added refund: ${amount} (total refund: ${summary.refundBalance})`);
          }
          break;
        case 'payment_made':
          summary.paidByUser += amount;
          // For users, payment_made transactions should also be available for withdrawal
          if (!processedAvailableRefs.has(referenceKey)) {
            processedAvailableRefs.add(referenceKey);
            summary.available += amount;
            console.log(`    - Added payment made to available: ${amount} (total available: ${summary.available})`);
          }
          console.log(`    - Added payment made: ${amount} (total paid: ${summary.paidByUser})`);
          break;
        default:
          break;
      }
    });

    // Ensure available balance never goes below zero
    summary.available = Math.max(0, summary.available);
    
    // Use original amounts without platform fee deduction
    summary.netAmount = summary.available;
    summary.netRefundAmount = summary.refundBalance;

    console.log('💰 Final Wallet Summary:', summary);
    console.log('  - Net Amount:', summary.netAmount);
    return summary;
  }, [walletTransactions, currentUserData?.walletBalance]);

  // Fetch current user data to get wallet balance
  const fetchCurrentUserData = async () => {
    if (!currentUser?.uid) return;
    
    try {
      const docRef = doc(getFirestore(), FIREBASE_COLLECTION.USERS, currentUser.uid);
      const userDoc = await getDoc(docRef);
      
      if (userDoc.exists) {
        setCurrentUserData(userDoc.data());
        console.log('Current user data fetched:', userDoc.data());
      }
    } catch (error) {
      console.error('Error fetching current user data:', error);
    }
  };

  useEffect(() => {
    const initializeWallet = async () => {
      // First, clean up any duplicate transactions silently
      await cleanupDuplicateTransactions();
      
      // Then fetch wallet data
      await fetchWalletData();
      await fetchCurrentUserData();
    };
    
    if (currentUser?.uid) {
      initializeWallet();
    }
  }, [currentUser?.uid]);

  // Refresh wallet data when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      if (currentUser?.uid) {
        console.log('Wallet screen focused - refreshing data...');
        // Silently clean up duplicates when user returns to wallet
        cleanupDuplicateTransactions().then(() => {
        fetchWalletData();
        fetchCurrentUserData();
        });
      }
    }, [currentUser?.uid])
  );

  // Check if user is an owner by looking for any listings
  const checkIfUserIsOwner = async () => {
    if (!currentUser?.uid) return;

    try {
      const db = getFirestore();

      const carSnapshot = await getDocs(
        query(collection(db, FIREBASE_COLLECTION.CARS), where('userId', '==', currentUser.uid), limit(1))
      );

      const houseSnapshot = await getDocs(
        query(collection(db, FIREBASE_COLLECTION.HOUSES), where('userId', '==', currentUser.uid), limit(1))
      );

      const hasListings = !carSnapshot.empty || !houseSnapshot.empty;
      setIsOwner(hasListings);
    } catch (error) {
      console.error('Error checking owner status:', error);
      setIsOwner(false);
    }
  };

  useEffect(() => {
    checkIfUserIsOwner();
  }, [currentUser?.uid]);

  const updatePendingPayments = async () => {
    try {
      // Get all pending payment_received transactions for this user
      const pendingQuery = query(
        collection(getFirestore(), FIREBASE_COLLECTION.WALLET_TRANSACTIONS),
        where('userId', '==', currentUser.uid),
        where('type', '==', 'payment_received'),
        where('status', '==', 'pending')
      );
      const pendingPaymentsSnapshot = await getDocs(pendingQuery);

      const today = new Date();
      const batch = writeBatch(getFirestore());

      let hasUpdates = false;

      pendingPaymentsSnapshot.docs.forEach(docSnap => {
        const data = docSnap.data();
        const reservationDate = data.reservationDate?.toDate?.() || new Date(data.reservationDate);
        
        if (reservationDate && reservationDate <= today) {
          const ref = doc(getFirestore(), FIREBASE_COLLECTION.WALLET_TRANSACTIONS, docSnap.id);
          batch.update(ref, { status: 'available' });
          hasUpdates = true;
        }
      });

      // Promote owner earnings once the reservation date passes
      const ownerPendingSnapshot = await getDocs(
        query(
          collection(getFirestore(), FIREBASE_COLLECTION.WALLET_TRANSACTIONS),
          where('userId', '==', currentUser.uid),
          where('type', '==', 'owner_earning'),
          where('status', '==', 'pending')
        )
      );

      ownerPendingSnapshot.docs.forEach(docSnap => {
        const data = docSnap.data();
        const reservationDate = data.reservationDate?.toDate?.() || new Date(data.reservationDate);

        if (reservationDate && reservationDate <= today) {
          const ref = doc(getFirestore(), FIREBASE_COLLECTION.WALLET_TRANSACTIONS, docSnap.id);
          batch.update(ref, { status: 'available' });
          hasUpdates = true;
        }
      });

      if (hasUpdates) {
        await batch.commit();
        console.log('Updated pending payments/earnings to available');
      }
    } catch (error) {
      console.warn('Error updating pending payments:', error);
    }
  };

  const fetchWalletData = async () => {
    if (!currentUser?.uid) return;

    try {
      setLoading(true);
      
      // First, update any pending payments that should now be available
      await updatePendingPayments();
      
      // Clean up any owner_deduction transactions (they should not be displayed)
      await cleanupOwnerDeductionTransactions();

      // Fetch reservations where user is owner or customer (without ordering to avoid index requirement)
      const ownerReservationsSnapshot = await getDocs(
        query(collection(getFirestore(), FIREBASE_COLLECTION.RESERVATIONS), where('sellerId', '==', currentUser.uid))
      );

      const userReservationsSnapshot = await getDocs(
        query(collection(getFirestore(), FIREBASE_COLLECTION.RESERVATIONS), where('userId', '==', currentUser.uid))
      );

      // Fetch wallet transactions (without ordering to avoid index requirement)
      let walletSnapshot;
      try {
        walletSnapshot = await getDocs(
          query(collection(getFirestore(), FIREBASE_COLLECTION.WALLET_TRANSACTIONS), where('userId', '==', currentUser.uid))
        );
        console.log(`=== WALLET TRANSACTIONS FETCHED ===`);
        console.log(`Wallet transactions found: ${walletSnapshot.docs.length}`);
        console.log(`User ID: ${currentUser.uid}`);

        // Debug each transaction
        walletSnapshot.docs.forEach((doc, index) => {
          const data = doc.data();
          console.log(`Transaction ${index}:`, {
            id: doc.id,
            type: data.type,
            amount: data.amount,
            status: data.status,
            date: data.date,
            description: data.description
          });
        });
        console.log(`=== END WALLET TRANSACTIONS FETCHED ===`);
      } catch (walletError) {
        console.log('Wallet transactions collection might not exist yet:', walletError.message);
        walletSnapshot = { docs: [] }; // Empty result if collection doesn't exist
      }

      const ownerReservations = await Promise.all(
        ownerReservationsSnapshot.docs.map(async (doc) => {
          const data = doc.data();
          
          // Validate listingId before fetching listing details
          let listing = null;
          if (data.listingId && typeof data.listingId === 'string' && data.listingId.trim() !== '') {
            try {
              listing = await getDocumentData(
            data.type === 'car' ? FIREBASE_COLLECTION.CARS : FIREBASE_COLLECTION.HOUSES,
            data.listingId
          );
            } catch (error) {
              console.warn('Error fetching listing for owner reservation:', data.listingId, error);
            }
          } else {
            console.warn('Invalid or missing listingId for owner reservation:', doc.id, 'listingId:', data.listingId);
          }
          
          // Validate userId before fetching customer details
          let customer = null;
          if (data.userId && typeof data.userId === 'string' && data.userId.trim() !== '') {
            try {
              customer = await getDocumentData(FIREBASE_COLLECTION.USERS, data.userId);
            } catch (error) {
              console.warn('Error fetching customer for owner reservation:', data.userId, error);
            }
          } else {
            console.warn('Invalid or missing userId for owner reservation:', doc.id, 'userId:', data.userId);
          }
          
          return {
            ...data,
            documentId: doc.id,
            listing,
            customer,
            isOwner: true,
          };
        })
      );

      const userReservations = await Promise.all(
        userReservationsSnapshot.docs.map(async (doc) => {
          const data = doc.data();
          
          // Validate listingId before fetching listing details
          let listing = null;
          if (data.listingId && typeof data.listingId === 'string' && data.listingId.trim() !== '') {
            try {
              listing = await getDocumentData(
            data.type === 'car' ? FIREBASE_COLLECTION.CARS : FIREBASE_COLLECTION.HOUSES,
            data.listingId
          );
            } catch (error) {
              console.warn('Error fetching listing for user reservation:', data.listingId, error);
            }
          } else {
            console.warn('Invalid or missing listingId for user reservation:', doc.id, 'listingId:', data.listingId);
          }
          
          return {
            ...data,
            documentId: doc.id,
            listing,
            isOwner: false,
          };
        })
      );

      const walletTrans = walletSnapshot.docs.map(doc => ({
        ...doc.data(),
        documentId: doc.id,
      }));

      // Combine and deduplicate reservations, filter only paid/completed, then sort by timestamp on client side
      const allReservations = [...ownerReservations, ...userReservations]
        .filter((reservation, index, self) => 
          // Remove duplicates based on documentId
          index === self.findIndex(r => r.documentId === reservation.documentId)
        )
        .filter(reservation => 
          // Only show reservations that are confirmed and payment completed
          reservation.status === 'confirmed' && reservation.paymentCompleted
        )
        .sort((a, b) => {
          const aTime = a.timestamp?.toDate?.() || new Date(a.timestamp || 0);
          const bTime = b.timestamp?.toDate?.() || new Date(b.timestamp || 0);
          return bTime - aTime; // Descending order (newest first)
        });

      // Sort wallet transactions by timestamp on client side
      const sortedWalletTrans = walletTrans.sort((a, b) => {
        const aTime = a.timestamp?.toDate?.() || new Date(a.timestamp || 0);
        const bTime = b.timestamp?.toDate?.() || new Date(b.timestamp || 0);
        return bTime - aTime; // Descending order (newest first)
      });

      setReservations(allReservations);
      setWalletTransactions(sortedWalletTrans);
    } catch (error) {
      console.error('Error fetching wallet data:', error);
      showFlash(t('errorFetchingData'), 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Clean up duplicate or invalid transactions
  const cleanupInvalidTransactions = async () => {
    try {
      console.log('🧹 Cleaning up invalid transactions...');
      
      const transactionsSnapshot = await firestore()
        .collection(FIREBASE_COLLECTION.WALLET_TRANSACTIONS)
        .where('userId', '==', currentUser?.uid)
        .get();
      
      const invalidTransactions = [];
      
      transactionsSnapshot.docs.forEach((doc) => {
        const data = doc.data();
        
        // Check for transactions with "undefined" in description or 1970 dates
        if (data.description?.includes('undefined') || 
            data.reservationDate?.includes('1970') ||
            data.timestamp?.toDate?.()?.getFullYear() === 1970) {
          invalidTransactions.push({ id: doc.id, data });
        }
      });
      
      console.log('📊 Found invalid transactions:', invalidTransactions.length);
      
      // Delete invalid transactions
      for (const transaction of invalidTransactions) {
        console.log('🗑️ Deleting invalid transaction:', transaction.id, transaction.data.description);
        await firestore()
          .collection(FIREBASE_COLLECTION.WALLET_TRANSACTIONS)
          .doc(transaction.id)
          .delete();
      }
      
      if (invalidTransactions.length > 0) {
        console.log('✅ Cleaned up', invalidTransactions.length, 'invalid transactions');
        return true; // Indicate that cleanup was performed
      }
    } catch (error) {
      console.error('Error cleaning up invalid transactions:', error);
    }
    return false;
  };

  // Clear user's wallet balance when data is deleted
  const clearUserWalletBalance = async () => {
    if (!currentUser?.uid) return;
    
    try {
      console.log('🧹 Clearing user wallet balance...');
      
      // Update user document to set walletBalance to 0
      await firestore()
        .collection(FIREBASE_COLLECTION.USERS)
        .doc(currentUser.uid)
        .update({
          walletBalance: 0,
          updatedAt: firestore.FieldValue.serverTimestamp()
        });
      
      console.log('✅ User wallet balance cleared');
      
      // Refresh user data
      await fetchCurrentUserData();
    } catch (error) {
      console.error('Error clearing user wallet balance:', error);
    }
  };

  // Clean up duplicate transactions (silent background operation)
  const cleanupDuplicateTransactions = async () => {
    try {
      const transactionsSnapshot = await firestore()
        .collection(FIREBASE_COLLECTION.WALLET_TRANSACTIONS)
        .where('userId', '==', currentUser.uid)
        .get();

      const transactionGroups = {};
      const duplicatesToDelete = [];

      // Group transactions by reservationId, type, and amount (more comprehensive grouping)
      transactionsSnapshot.docs.forEach(doc => {
        const data = doc.data();
        const key = `${data.reservationId}_${data.type}_${data.amount}`;
        
        if (!transactionGroups[key]) {
          transactionGroups[key] = [];
        }
        transactionGroups[key].push({ id: doc.id, data });
      });

      // Find duplicates (more than 1 transaction with same key)
      Object.values(transactionGroups).forEach(group => {
        if (group.length > 1) {
          // Keep the first one, mark others for deletion
          const sortedByTimestamp = group.sort((a, b) => {
            const timeA = a.data.timestamp?.seconds || a.data.timestamp || 0;
            const timeB = b.data.timestamp?.seconds || b.data.timestamp || 0;
            return timeA - timeB;
          });
          
          for (let i = 1; i < sortedByTimestamp.length; i++) {
            duplicatesToDelete.push(sortedByTimestamp[i].id);
          }
        }
      });

      // Also check for transactions with "undefined" in description or 1970 dates
      transactionsSnapshot.docs.forEach(doc => {
        const data = doc.data();
        const shouldDelete = 
          data.description?.includes('undefined') ||
          data.description?.includes('undefined reservation') ||
          (data.timestamp && new Date(data.timestamp.seconds * 1000).getFullYear() === 1970);
        
        if (shouldDelete) {
          duplicatesToDelete.push(doc.id);
        }
      });

      // Delete duplicates silently
      if (duplicatesToDelete.length > 0) {
        const batch = firestore().batch();
        duplicatesToDelete.forEach(transactionId => {
          const docRef = firestore()
            .collection(FIREBASE_COLLECTION.WALLET_TRANSACTIONS)
            .doc(transactionId);
          batch.delete(docRef);
        });
        
        await batch.commit();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error cleaning up duplicate transactions:', error);
      return false;
    }
  };

  // Clean up owner_deduction transactions (they should not be displayed)
  const cleanupOwnerDeductionTransactions = async () => {
    try {
      const transactionsSnapshot = await firestore()
        .collection(FIREBASE_COLLECTION.WALLET_TRANSACTIONS)
        .where('userId', '==', currentUser.uid)
        .where('type', '==', 'owner_deduction')
        .get();

      if (transactionsSnapshot.docs.length > 0) {
        console.log(`🧹 Cleaning up ${transactionsSnapshot.docs.length} owner_deduction transactions...`);
        
        const batch = firestore().batch();
        transactionsSnapshot.docs.forEach(doc => {
          const docRef = firestore()
            .collection(FIREBASE_COLLECTION.WALLET_TRANSACTIONS)
            .doc(doc.id);
          batch.delete(docRef);
        });
        
        await batch.commit();
        console.log('✅ Owner deduction transactions cleaned up');
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error cleaning up owner deduction transactions:', error);
      return false;
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    
    // First, clean up invalid transactions
    const cleanupPerformed = await cleanupInvalidTransactions();
    
    // Clean up duplicate transactions
    const duplicatesCleaned = await cleanupDuplicateTransactions();
    
    // If cleanup was performed or no transactions found, clear user wallet balance
    if (cleanupPerformed || duplicatesCleaned || walletTransactions.length === 0) {
      await clearUserWalletBalance();
    }
    
    // Then, trigger backend wallet balance recalculation
    if (currentUser?.uid) {
      try {
        console.log('Triggering backend wallet balance recalculation...');
        const response = await fetch(`${BASE_URL}payment/wallet/recalculate/${currentUser.uid}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        });
        
        if (response.ok) {
          const data = await response.json();
          console.log('Backend wallet recalculation result:', data);
        } else {
          console.log('Backend wallet recalculation failed, continuing with frontend refresh...');
        }
      } catch (error) {
        console.log('Backend wallet recalculation error, continuing with frontend refresh:', error);
      }
    }
    
    // Then refresh frontend data
    fetchWalletData();
    fetchCurrentUserData();
  };

  // Check if withdrawal should be enabled for owners (after reservation date passes)
  const isWithdrawalEnabled = useMemo(() => {
    if (!isOwner) {
      return walletSummary.netRefundAmount > 0;
    }
    
    // For owners, check if any reservation date has passed
    if (!walletTransactions || walletTransactions.length === 0) {
      return false;
    }
    
    const now = new Date();
    const hasPassedReservation = walletTransactions.some(tx => {
      if (tx.type === 'owner_earning' && tx.reservationId) {
        // Check if the reservation date has actually passed
        if (tx.reservationDate) {
          const reservationDate = new Date(tx.reservationDate);
          return reservationDate < now;
        }
        // If no reservation date, assume it's completed (for existing transactions)
        return true;
      }
      return false;
    });
    
    return hasPassedReservation && walletSummary.netAmount > 0;
  }, [isOwner, walletSummary.netRefundAmount, walletSummary.netAmount, walletTransactions]);

  const handleWithdraw = () => {
    const availableBalance = isOwner ? walletSummary.netAmount : walletSummary.netRefundAmount;

    if (availableBalance <= 0) {
      showFlash(t('noAvailableBalance'), 'error');
      return;
    }

    if (isOwner && !isWithdrawalEnabled) {
      showFlash(t('withdrawalNotAvailableYet') || 'Withdrawal will be available after reservation date passes', 'error');
      return;
    }

    navigation.navigate(SCREEN.WITHDRAWAL_METHOD, {
      amount: availableBalance,
      isOwner
    });
  };

  const processWithdraw = async () => {
    try {
      setWithdrawing(true);
      
      // Create withdrawal request
      const withdrawalData = {
        userId: currentUser.uid,
        amount: walletSummary.available,
        status: 'pending',
        requestDate: firestore.FieldValue.serverTimestamp(),
        method: 'bank_transfer', // Could be 'mobile_money' or other methods
      };

      await firestore()
        .collection(FIREBASE_COLLECTION.WITHDRAWAL_REQUESTS)
        .add(withdrawalData);

      // Update wallet transactions to 'withdrawn'
      const batch = firestore().batch();
      walletTransactions
        .filter(t => t.status === 'available' && t.type === 'payment_received')
        .forEach(transaction => {
          const ref = firestore()
            .collection(FIREBASE_COLLECTION.WALLET_TRANSACTIONS)
            .doc(transaction.documentId);
          batch.update(ref, { status: 'withdrawn' });
        });

      await batch.commit();

      showFlash(t('withdrawalRequested'), 'success');
      fetchWalletData();
    } catch (error) {
      console.error('Error processing withdrawal:', error);
      showFlash(t('withdrawalError'), 'error');
    } finally {
      setWithdrawing(false);
    }
  };

  const handleCancelReservation = (reservation) => {
    const now = new Date();
    const reservationDate = reservation.startDate?.toDate?.() || new Date(reservation.startDate);
    const paymentDate = reservation.paymentDate?.toDate?.() || new Date(reservation.timestamp);
    
    const hoursSincePayment = (now - paymentDate) / (1000 * 60 * 60);
    const daysTilReservation = (reservationDate - now) / (1000 * 60 * 60 * 24);

    let refundPercentage = 0;
    let message = '';
    const totalAmount = extractReservationTotal(reservation);
    const breakdownLines = [];

    if (daysTilReservation <= 0) {
      message = t('noCancellationOnReservationDay');
      showFlash(message, 'error');
      return;
    } else if (hoursSincePayment <= 24) {
      const feePercent = 5;
      refundPercentage = 100 - feePercent;
      const refundAmount = Math.round(totalAmount * (refundPercentage / 100));
      const feeAmount = Math.max(0, totalAmount - refundAmount);

      message = t('fullRefundWithFee', {
        refundPercent: refundPercentage,
        feePercent,
      });

      if (totalAmount > 0) {
        breakdownLines.push(
          t('refundSummaryLineTotal', { amount: formatCurrency(totalAmount) })
        );
        breakdownLines.push(
          t('refundSummaryLineRefund', { amount: formatCurrency(refundAmount) })
        );
        breakdownLines.push(
          t('refundSummaryLineFee', {
            percent: feePercent,
            amount: formatCurrency(feeAmount),
          })
        );
      }
    } else {
      refundPercentage = 75;
      message = t('partialRefundAvailable', { percentage: refundPercentage });
      if (totalAmount > 0) {
        const refundAmount = Math.round(totalAmount * (refundPercentage / 100));
        breakdownLines.push(
          t('refundSummaryLineTotal', { amount: formatCurrency(totalAmount) })
        );
        breakdownLines.push(
          t('refundSummaryLineRefund', { amount: formatCurrency(refundAmount) })
        );
      }
    }

    const alertMessageParts = [message];
    const breakdownText = breakdownLines.join('\n');
    if (breakdownText) {
      alertMessageParts.push(breakdownText);
    }
    alertMessageParts.push(t('cancelConfirmation'));

    // Show beautiful confirmation popup
    showFlash(
      alertMessageParts.join('\n\n'),
      'info',
      [
        { text: t('keepReservation'), style: 'cancel' },
        { text: t('cancelReservation'), onPress: () => processCancellation(reservation, refundPercentage, totalAmount) },
      ]
    );
  };

  // Create refund transaction for user
  const createRefundTransaction = async (reservation, refundAmount, refundPercentage) => {
    try {
      console.log('💰 Creating refund transaction for user...');
      
      const transactionTitle = reservation.title || reservation.listingTitle || 'Reservation';
      
      await addDocument(FIREBASE_COLLECTION.WALLET_TRANSACTIONS, {
        userId: currentUser.uid,
        reservationId: reservation.documentId,
        type: 'refund',
        amount: refundAmount,
        status: 'completed',
        reference: `refund_${reservation.documentId}`,
        reservationDate: reservation.startDate,
        timestamp: firestore.FieldValue.serverTimestamp(),
        description: `Refund for cancelled ${transactionTitle} (${refundPercentage}% refund)`,
      });

      console.log('✅ Refund transaction created for user');
    } catch (error) {
      console.error('Error creating refund transaction:', error);
    }
  };

  // Remove reservation amount from owner's wallet when cancelled
  const removeReservationFromOwnerWallet = async (reservation, refundPercentage, totalAmount) => {
    try {
      console.log('🔄 Removing reservation from owner wallet...');
      
      const ownerId = reservation.sellerId || reservation.ownerId;
      if (!ownerId) {
        console.warn('No owner ID found for reservation');
        return;
      }

      // Calculate the amount to deduct from owner's wallet
      const refundAmount = Math.round(totalAmount * (refundPercentage / 100));
      const feeAmount = totalAmount - refundAmount;
      
      console.log('💰 Wallet adjustment details:');
      console.log('  - Total amount:', totalAmount);
      console.log('  - Refund percentage:', refundPercentage);
      console.log('  - Refund amount:', refundAmount);
      console.log('  - Fee amount (to deduct from owner):', feeAmount);

      // Create a negative transaction to deduct from owner's wallet
      await addDocument(FIREBASE_COLLECTION.WALLET_TRANSACTIONS, {
        userId: ownerId,
        reservationId: reservation.documentId,
        type: 'owner_earning',
        amount: -feeAmount, // Negative amount to deduct
        status: 'completed',
        reference: `cancellation_${reservation.documentId}`,
        reservationDate: reservation.startDate,
        timestamp: firestore.FieldValue.serverTimestamp(),
        description: `Reservation cancelled - fee deduction (${100 - refundPercentage}%)`,
      });

      console.log('✅ Owner wallet adjusted for cancellation');
    } catch (error) {
      console.error('Error adjusting owner wallet:', error);
    }
  };

  const processCancellation = async (reservation, refundPercentage, totalAmount = null) => {
    try {
      setLoading(true);

      // Call the new backend cancellation endpoint
      const response = await fetch(`${BASE_URL}reservation/${reservation.documentId}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: currentUser.uid,
          reason: 'User cancelled',
          totalAmount,
          refundPercentage,
          tregoFeePercent: 5,
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Cancellation result:', result);
        
        // Calculate refund details
        const refundAmount = Math.round(totalAmount * (refundPercentage / 100));
        const feeAmount = totalAmount - refundAmount;
        
        // Immediately remove the reservation from the owner's wallet
        await removeReservationFromOwnerWallet(reservation, refundPercentage, totalAmount);
        
        // Create refund transaction for user
        await createRefundTransaction(reservation, refundAmount, refundPercentage);
        
        // Show detailed success message
        const successMessage = refundPercentage === 95 
          ? t('reservationCancelledWithFee', { 
              refundAmount: formatCurrency(refundAmount), 
              feeAmount: formatCurrency(feeAmount) 
            })
          : t('reservationCancelledWithPartialRefund', { 
              refundAmount: formatCurrency(refundAmount), 
              refundPercentage 
            });
        
        showFlash(successMessage, 'success');
        
        // Navigate to wallet screen after cancellation
        setTimeout(() => {
          navigation.navigate(SCREEN.WALLET);
        }, 1500);
        
        // Refresh data
        fetchWalletData();
      } else {
        const errorData = await response.json();
        console.error('Cancellation error:', errorData);
        showFlash(errorData.message || t('cancellationError'), 'error');
      }
    } catch (error) {
      console.error('Error cancelling reservation:', error);
      showFlash(t('cancellationError'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const renderWalletHeader = () => (
    <View style={styles.walletHeader}>
      <LinearGradient
        colors={['#5b2c87', '#8e44ad', '#9b59b6']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.balanceCard}
      >
        <View style={styles.balanceCardOverlay}>
          <Label style={styles.balanceTitle}>
            {t('availableBalance')}
          </Label>
          
          <View style={styles.balanceRow}>
            <VectorIcon 
              name={isOwner ? "wallet" : "credit-card"} 
              type={isOwner ? "Entypo" : "Feather"} 
              size={hp(2.5)} 
              color={COLORS.white} 
            />
            <Label style={styles.availableAmount}>
              {(() => {
                const amount = isOwner ? walletSummary.netAmount : walletSummary.netRefundAmount;
                const numAmount = Number(amount) || 0;
                const formatted = numAmount.toLocaleString('en-US', {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0
                });
                // Remove any leading zeros that might appear
                return formatted.replace(/^0+/, '') || '0';
              })()} GNF
            </Label>
          </View>

          {isOwner && walletSummary.pending > 0 && (
            <View style={styles.pendingRow}>
              <VectorIcon name="clock" type="Feather" size={hp(2)} color="rgba(255,255,255,0.8)" />
              <Label style={styles.pendingAmount}>
                {(() => {
                  const numAmount = Number(walletSummary.pending) || 0;
                  const formatted = numAmount.toLocaleString('en-US', {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 0
                  });
                  return formatted.replace(/^0+/, '') || '0';
                })()} GNF {t('pending')}
              </Label>
            </View>
          )}


          {!isOwner && walletSummary.netRefundAmount > 0 && (
            <View style={styles.paidRow}>
              <VectorIcon name="gift" type="Feather" size={hp(2)} color="rgba(255,255,255,0.8)" />
              <Label style={styles.paidAmount}>
                {(() => {
                  const numAmount = Number(walletSummary.netRefundAmount) || 0;
                  const formatted = numAmount.toLocaleString('en-US', {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 0
                  });
                  return formatted.replace(/^0+/, '') || '0';
                })()} GNF {t('refundBalance')}
              </Label>
            </View>
          )}

        </View>
      </LinearGradient>

      {/* OWNER: Show withdraw earnings button | USER: Show withdraw refunds button */}
      {isWithdrawalEnabled && (
        <Button
          text={isOwner 
            ? `${t('withdrawEarnings')} (${(() => {
                const numAmount = Number(walletSummary.netAmount) || 0;
                const formatted = numAmount.toLocaleString('en-US', {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0
                });
                return formatted.replace(/^0+/, '') || '0';
              })()} GNF)`
            : `${t('withdrawRefund')} (${(() => {
                const numAmount = Number(walletSummary.netRefundAmount) || 0;
                const formatted = numAmount.toLocaleString('en-US', {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0
                });
                return formatted.replace(/^0+/, '') || '0';
              })()} GNF)`
          }
          style={styles.withdrawButton}
          onPress={handleWithdraw}
          isLoading={withdrawing}
          leftIcon={<VectorIcon name="download" type="Feather" size={hp(2)} color={COLORS.white} />}
        />
      )}


    </View>
  );

  const renderTransactionItem = ({ item }) => {
    const transactionDate = item.timestamp?.toDate?.() || new Date(item.timestamp || 0);
    const amount = Number(item.amount) || 0;
    const isPositive = ['owner_earning', 'payment_received', 'refund'].includes(item.type);
    const isWithdrawal = item.type === 'withdrawal_payment';
    const isPayment = item.type === 'payment_made';

    const getTransactionIcon = () => {
      switch (item.type) {
        case 'owner_earning':
        case 'payment_received':
          return 'trending-up';
        case 'payment_made':
          return 'credit-card';
        case 'withdrawal_payment':
          return 'download';
        case 'refund':
          return 'gift';
        default:
          return 'dollar-sign';
      }
    };

    const getTransactionColor = () => {
      if (isPositive) return COLORS.green;
      if (isWithdrawal) return COLORS.orange;
      if (isPayment) return COLORS.blue;
      return COLORS.gray;
    };

    const getTransactionTitle = () => {
      switch (item.type) {
        case 'owner_earning':
          return t('reservationEarning') || 'Reservation Earning';
        case 'payment_received':
          return t('paymentReceived') || 'Payment Received';
        case 'payment_made':
          return t('paymentMade') || 'Payment Made';
        case 'withdrawal_payment':
          return t('withdrawal') || 'Withdrawal';
        case 'refund':
          return t('refund') || 'Refund';
        default:
          return t('transaction') || 'Transaction';
      }
    };

    return (
      <LinearGradient
        colors={['#232526', '#414345']}
        style={styles.transactionCard}
      >
        <View style={styles.transactionHeader}>
          <View style={styles.transactionIconContainer}>
            <VectorIcon 
              name={getTransactionIcon()} 
              type="Feather" 
              size={hp(2.2)} 
              color={getTransactionColor()} 
            />
          </View>
          <View style={styles.transactionInfo}>
            <Label style={styles.transactionTitle} numberOfLines={1}>
              {getTransactionTitle()}
            </Label>
            <Label style={styles.transactionDescription}>
              {item.description || t('transaction')}
            </Label>
            <Label style={styles.transactionDate}>
              {transactionDate.toLocaleDateString()} {transactionDate.toLocaleTimeString()}
            </Label>
          </View>
          <View style={styles.transactionAmountContainer}>
            <Label style={[
              styles.transactionAmount,
              { color: isPositive ? COLORS.green : COLORS.red }
            ]}>
              GNF {amount.toLocaleString()}
            </Label>
            <View style={[
              styles.statusBadge, 
              { backgroundColor: getStatusColor(item.status) }
            ]}>
              <Label style={styles.statusText}>{t(item.status)}</Label>
            </View>
          </View>
        </View>
      </LinearGradient>
    );
  };

  const renderReservationItem = ({ item }) => {
    const reservationDate = item.startDate?.toDate?.() || new Date(item.startDate);
    const now = new Date();
    const hoursUntilReservation = (reservationDate - now) / (1000 * 60 * 60);
    const isUpcoming = reservationDate > now;

    const canCancel = !item.isOwner && 
                     (item.status === 'confirmed' || item.status === 'pending') &&
                     item.paymentCompleted &&
                     hoursUntilReservation > 0; // Allow cancellation up to reservation day

    return (
      <LinearGradient
        colors={['#232526', '#414345']}
        style={styles.reservationCard}
      >
        <View style={styles.reservationHeader}>
          <Label style={styles.reservationTitle}>
            {item.listing?.name || t('reservation')}
          </Label>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
            <Label style={styles.statusText}>{t(item.status)}</Label>
          </View>
        </View>

        <View style={styles.reservationDetails}>
          <View style={styles.detailRow}>
            <VectorIcon name="user" type="Feather" size={hp(1.8)} color={COLORS.white} />
            <Label style={styles.detailText}>
              {item.isOwner ? item.customer?.name || t('customer') : t('myReservation')}
            </Label>
          </View>

          <View style={styles.detailRow}>
            <VectorIcon name="calendar" type="Feather" size={hp(1.8)} color={COLORS.white} />
            <Label style={styles.detailText}>
              {reservationDate.toLocaleDateString()}
            </Label>
          </View>

          <View style={styles.detailRow}>
            <Label style={[styles.detailText, { marginLeft: 0 }]}>
              GNF {item.totalPrice?.toLocaleString() || '0'}
            </Label>
          </View>
        </View>

        {/* Cancel button for users */}
        {canCancel && isUpcoming && (
          <Button
            text={t('cancelReservation')}
            style={styles.cancelButton}
            onPress={() => handleCancelReservation(item)}
            leftIcon={<VectorIcon name="x" type="Feather" size={hp(1.8)} color={COLORS.white} />}
          />
        )}
      </LinearGradient>
    );
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'confirmed': return COLORS.green;
      case 'pending': return COLORS.orange;
      case 'cancelled_by_user':
      case 'cancelled': return COLORS.red;
      default: return COLORS.gray;
    }
  };

  if (loading && !refreshing) {
    return (
      <Layout>
        <AppHeader title={t('myWallet')} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </Layout>
    );
  }

  return (
    <Layout>
      <AppHeader 
        title={t('myWallet')} 
        rightComp={
          <VectorIcon 
            name="refresh" 
            type="MaterialIcons" 
            size={hp(2.5)} 
            color={COLORS.primary} 
            onPress={onRefresh}
          />
        }
      />
      <FlatList
        ListHeaderComponent={renderWalletHeader}
        data={walletTransactions.filter(tx => tx.type !== 'owner_deduction')}
        renderItem={renderTransactionItem}
        keyExtractor={(item, index) => `${item.documentId || 'transaction'}-${index}`}
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <VectorIcon name="wallet" type="Entypo" size={hp(8)} color={COLORS.lightGray} />
            <Label style={styles.emptyText}>{t('noTransactionsYet')}</Label>
          </View>
        }
      />
    </Layout>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: wp(4),
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  walletHeader: {
    marginBottom: hp(3),
  },
  balanceCard: {
    borderRadius: wp(4),
    marginBottom: hp(2),
    elevation: 8,
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  balanceCardOverlay: {
    padding: wp(5),
    borderRadius: wp(4),
  },
  balanceTitle: {
    ...TEXT_STYLE.textMedium,
    fontSize: 16,
    color: COLORS.white,
    marginBottom: hp(1),
    opacity: 0.9,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(0.5),
  },
  availableAmount: {
    ...TEXT_STYLE.bigTextBold,
    fontSize: 28,
    color: COLORS.white,
    marginLeft: wp(2),
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  balanceSubtitle: {
    ...TEXT_STYLE.text,
    fontSize: 12,
    color: COLORS.white,
    marginBottom: hp(1),
    opacity: 0.8,
  },
  pendingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: hp(1),
  },
  pendingAmount: {
    ...TEXT_STYLE.textMedium,
    fontSize: 14,
    color: COLORS.white,
    marginLeft: wp(2),
    opacity: 0.9,
  },
  paidRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: hp(0.5),
  },
  paidAmount: {
    ...TEXT_STYLE.textMedium,
    fontSize: 14,
    color: COLORS.white,
    marginLeft: wp(2),
    opacity: 0.9,
  },
  withdrawButton: {
    backgroundColor: COLORS.primary,
    borderRadius: wp(3),
    paddingVertical: hp(1.5),
  },
  transactionCard: {
    borderRadius: wp(3),
    padding: wp(4),
    marginBottom: hp(2),
    elevation: 8,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  transactionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  transactionIconContainer: {
    width: hp(4),
    height: hp(4),
    borderRadius: hp(2),
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: wp(3),
  },
  transactionInfo: {
    flex: 1,
  },
  transactionTitle: {
    ...TEXT_STYLE.textMedium,
    fontSize: 16,
    color: COLORS.white,
    marginBottom: hp(0.3),
    numberOfLines: 1,
  },
  transactionDescription: {
    ...TEXT_STYLE.text,
    fontSize: 12,
    color: COLORS.white,
    opacity: 0.7,
    marginBottom: hp(0.3),
  },
  transactionDate: {
    ...TEXT_STYLE.text,
    fontSize: 11,
    color: COLORS.white,
    opacity: 0.6,
  },
  transactionAmountContainer: {
    alignItems: 'flex-end',
  },
  transactionAmount: {
    ...TEXT_STYLE.textMedium,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: hp(0.5),
  },
  reservationCard: {
    borderRadius: wp(3),
    padding: wp(4),
    marginBottom: hp(2),
    elevation: 8,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  reservationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(1.5),
  },
  reservationTitle: {
    ...TEXT_STYLE.textMedium,
    fontSize: 16,
    color: COLORS.white,
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: wp(2),
    paddingVertical: hp(0.3),
    borderRadius: wp(1),
  },
  statusText: {
    ...TEXT_STYLE.text,
    fontSize: 11,
    color: COLORS.white,
  },
  reservationDetails: {
    marginBottom: hp(1.5),
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(0.5),
  },
  detailText: {
    ...TEXT_STYLE.text,
    fontSize: 13,
    color: COLORS.white,
    marginLeft: wp(2),
    opacity: 0.9,
  },
  cancelButton: {
    backgroundColor: COLORS.red,
    borderRadius: wp(2),
    paddingVertical: hp(1),
  },
  cancelButtonText: {
    fontSize: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: hp(5),
  },
  emptyText: {
    ...TEXT_STYLE.text,
    color: COLORS.gray,
    marginTop: hp(2),
  },
});

export default WalletScreen;
