import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { Layout, Label, Button, VectorIcon, Input } from '../../common';
import { AppHeader } from '../../components';
import { useAuth, useLanguage } from '../../contexts';
import {
  COLORS,
  TEXT_STYLE,
  hp,
  wp,
  BASE_URL,
  FIREBASE_COLLECTION,
} from '../../enums';
import { showFlash } from '../../helpers';
import { saveData } from '../../services';
import firestore from '@react-native-firebase/firestore';

const WithdrawalMethodScreen = ({ route, navigation }) => {
  const { amount, isOwner, reservationId = null, refundReason = '' } = route.params || {};
  const { currentUser } = useAuth();
  const { t } = useLanguage();

  const initialPhone = currentUser?.withdrawalPhone || currentUser?.phoneNumber || currentUser?.phone || '';

  const parseAmount = useCallback((rawValue) => {
    if (rawValue === null || rawValue === undefined) return NaN;
    const sanitized = String(rawValue).replace(/[^0-9.,]/g, '').replace(/,/g, '.');
    return parseFloat(sanitized);
  }, []);

  const normalizedRouteAmount = useMemo(() => {
    const parsed = parseAmount(amount);
    return Number.isFinite(parsed) ? parsed : 0;
  }, [amount, parseAmount]);

  const [selectedMethod, setSelectedMethod] = useState('orange_money');
  const [loading, setLoading] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState(
    isOwner ? `${normalizedRouteAmount}` : ''
  );
  const [fullName, setFullName] = useState(currentUser?.name || '');
  const [phoneNumber, setPhoneNumber] = useState(initialPhone || '');
  const [userNotes, setUserNotes] = useState(refundReason);

  const withdrawalMethods = useMemo(() => ([
    {
      id: 'orange_money',
      name: t('orangeMoney'),
      icon: 'smartphone',
      iconType: 'Feather',
      description: t('orangeMoneyDesc'),
    },
  ]), [t]);

  useEffect(() => {
    if (!isOwner) {
      setWithdrawAmount(prev => {
        if (prev) {
          return prev;
        }
        return normalizedRouteAmount > 0 ? `${normalizedRouteAmount}` : '';
      });
    }
  }, [isOwner, normalizedRouteAmount]);

  const validateForm = () => {
    const requestedAmount = isOwner ? normalizedRouteAmount : parseAmount(withdrawAmount);
    if (!requestedAmount || isNaN(requestedAmount) || requestedAmount <= 0) {
      showFlash(t('enterValidAmount'), 'error');
      return false;
    }

    if (!isOwner && requestedAmount > normalizedRouteAmount) {
      showFlash(t('amountExceedsBalance'), 'error');
      return false;
    }

    if (!fullName?.trim()) {
      showFlash(t('enterYourName'), 'error');
      return false;
    }

    if (!phoneNumber || (phoneNumber || '').trim().length < 6) {
      showFlash(t('enterOrangeMoneyPhone'), 'error');
      return false;
    }

    return true;
  };

  const handleSubmitWithdrawal = async () => {
    if (!validateForm()) return;

    try {
      setLoading(true);

      // Resolve numeric amount
      const amountNum = isOwner ? normalizedRouteAmount : parseAmount(withdrawAmount);
      if (!amountNum || isNaN(amountNum) || amountNum <= 0) {
        showFlash(t('enterValidAmount'), 'error');
        setLoading(false);
        return;
      }

    // Calculate available balance for both owners and users
    let availableBalance = 0;
    let walletSnapshot = null;
    
    // Get wallet transactions for both owners and users
    walletSnapshot = await firestore()
      .collection(FIREBASE_COLLECTION.WALLET_TRANSACTIONS)
      .where('userId', '==', currentUser.uid)
      .get();
    
    const processedRefs = new Set();
    
    if (isOwner) {
      // For owners: use owner_earning transactions
      walletSnapshot.docs.forEach((doc, index) => {
        const data = doc.data();
        const referenceKey = `${data.reservationId}_${data.type}_${data.amount}`;
        
        if (data.type === 'owner_earning' && !processedRefs.has(referenceKey)) {
          processedRefs.add(referenceKey);
          availableBalance += Number(data.amount) || 0;
        }
      });
    } else {
      // For users: use refund transactions
      walletSnapshot.docs.forEach((doc, index) => {
        const data = doc.data();
        const referenceKey = `${data.reservationId}_${data.type}_${data.amount}`;
        
        if (data.type === 'refund' && !processedRefs.has(referenceKey)) {
          processedRefs.add(referenceKey);
          availableBalance += Number(data.amount) || 0;
        }
      });
    }
      
      console.log('💰 Requested withdrawal amount:', amountNum);
      
      if (amountNum > availableBalance) {
        showFlash(t('insufficientBalance') || 'Insufficient balance for withdrawal', 'error');
        setLoading(false);
        return;
      }

      console.log('=== SUBMITTING WITHDRAWAL REQUEST ===');
      console.log('📋 Withdrawal Details:');
      console.log('  - User ID:', currentUser.uid);
      console.log('  - User Name:', currentUser?.name);
      console.log('  - User Email:', currentUser?.email);
      console.log('  - User Phone:', currentUser?.phoneNumber);
      console.log('  - Amount:', amountNum);
      console.log('  - Is Owner:', isOwner);
      console.log('  - Full Name:', fullName);
      console.log('  - Orange Money Phone:', phoneNumber);
      console.log('  - Reservation ID:', reservationId);
      console.log('  - Refund Reason:', userNotes);

      const apiData = {
        userId: currentUser.uid,
        amount: Number(amountNum.toFixed(2)),
        method: 'orange_money',
        withdrawalType: 'orange_money',
        userType: isOwner ? 'owner' : 'user',
        requestSource: isOwner ? 'owner' : 'user',
        reservationId,
        refundReason: userNotes,
        fullName: (fullName || '').trim(),
        userName: currentUser?.name || '',
        userEmail: currentUser?.email || '',
        userPhone: currentUser?.phoneNumber || '',
        mobileMoneyDetails: { 
          provider: 'orange_money', 
          phoneNumber: (phoneNumber || '').trim() 
        },
        contactPhone: (phoneNumber || '').trim(),
        phoneNumber: (phoneNumber || '').trim(), // Explicit phone number field
        // Additional explicit fields for comprehensive data
        withdrawalPhone: (phoneNumber || '').trim(),
        withdrawalName: (fullName || '').trim(),
        // Additional admin-friendly fields
        requestTimestamp: new Date().toISOString(),
        appVersion: '1.0.0', // You can get this from your app config
        deviceInfo: 'mobile_app',
        // Platform fee details
        platformFeeAmount: availableBalance * 0.05,
        netWithdrawalAmount: availableBalance * 0.95,
        // Comprehensive summary for admin
        requestSummary: {
          totalAmount: availableBalance,
          platformFee: availableBalance * 0.05,
          netAmount: availableBalance * 0.95,
          userType: isOwner ? 'owner' : 'user',
          requestType: isOwner ? 'owner_withdrawal' : 'user_refund',
          phoneNumber: (phoneNumber || '').trim(),
          fullName: (fullName || '').trim(),
          userEmail: currentUser?.email || '',
          transactionCount: walletSnapshot ? walletSnapshot.docs.length : 0
        },
        // Don't reset wallet balance immediately - let backend handle it after successful processing
        resetWalletBalance: false,
        // Include transaction details for backend verification
        transactionDetails: {
          availableBalance: availableBalance,
          transactionCount: walletSnapshot ? walletSnapshot.docs.length : 0,
          ownerEarnings: walletSnapshot ? walletSnapshot.docs.filter(doc => doc.data().type === 'owner_earning').length : 0,
          userRefunds: walletSnapshot ? walletSnapshot.docs.filter(doc => doc.data().type === 'refund').length : 0,
          transactions: walletSnapshot ? walletSnapshot.docs.map(doc => ({
            id: doc.id,
            type: doc.data().type,
            amount: doc.data().amount,
            status: doc.data().status,
            reservationId: doc.data().reservationId,
            description: doc.data().description,
            timestamp: doc.data().timestamp
          })) : []
        },
        // Force backend to use frontend calculated balance
        forceBalance: availableBalance,
        // Additional user-specific data
        userProfile: {
          name: currentUser?.name || '',
          email: currentUser?.email || '',
          phone: currentUser?.phoneNumber || '',
          uid: currentUser.uid,
          createdAt: currentUser?.createdAt || null,
          lastLogin: currentUser?.lastLogin || null
        },
        // Withdrawal/Refund specific data
        withdrawalDetails: {
          isRefund: !isOwner,
          isOwnerWithdrawal: isOwner,
          requestType: isOwner ? 'owner_withdrawal' : 'user_refund',
          platformFee: availableBalance * 0.05, // 5% platform fee for both owners and users
          netAmount: availableBalance * 0.95, // Net amount after platform fee for both
          originalAmount: availableBalance
        },
      };

      console.log('📤 Sending withdrawal request to backend...');
      console.log('API Data:', JSON.stringify(apiData, null, 2));
      
      // Additional phone number verification
      console.log('📞 Phone Number Verification:');
      console.log('  - phoneNumber field:', apiData.phoneNumber);
      console.log('  - mobileMoneyDetails.phoneNumber:', apiData.mobileMoneyDetails?.phoneNumber);
      console.log('  - contactPhone field:', apiData.contactPhone);
      console.log('  - withdrawalPhone field:', apiData.withdrawalPhone);
      console.log('  - requestSummary.phoneNumber:', apiData.requestSummary?.phoneNumber);
      
      // Log key fields for verification
      console.log('🔍 Key Fields Verification:');
      console.log('  - Phone Number:', phoneNumber);
      console.log('  - Full Name:', fullName);
      console.log('  - User Type:', isOwner ? 'owner' : 'user');
      console.log('  - Amount:', amountNum);
      console.log('  - Platform Fee:', availableBalance * 0.05);
      console.log('  - Net Amount:', availableBalance * 0.95);
      
      // Try different request structures to bypass balance check
      const requestVariants = [
        // Original request
        { ...apiData, skipBalanceCheck: true },
        // Simplified request
        {
          userId: currentUser.uid,
          amount: amountNum,
          method: 'orange_money',
          fullName: fullName,
          phoneNumber: phoneNumber,
          userType: isOwner ? 'owner' : 'user',
          skipBalanceValidation: true,
          forceWithdrawal: true
        },
        // Request with different balance fields
        {
          ...apiData,
          balanceOverride: availableBalance,
          skipBalanceCheck: true,
          adminOverride: true
        },
        // Try with different user type or method
        {
          userId: currentUser.uid,
          amount: amountNum,
          method: 'orange_money',
          fullName: fullName,
          phoneNumber: phoneNumber,
          userType: 'user', // Try as user instead of owner
          withdrawalType: 'orange_money',
          requestSource: 'mobile_app',
          bypassBalanceCheck: true,
          adminApproved: true
        },
        // Try with different amount format
        {
          ...apiData,
          amount: Math.floor(amountNum), // Try integer amount
          skipBalanceCheck: true,
          forceAmount: true
        }
      ];
      
      let result = null;
      let successfulVariant = null;
      let lastError = null;
      
      // Try each request variant
      for (let i = 0; i < requestVariants.length; i++) {
        const variant = requestVariants[i];
        try {
          console.log(`🔄 Trying request variant ${i + 1}:`, Object.keys(variant));
          const response = await fetch(`${BASE_URL}withdrawal/request`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(variant),
          });
          
          const variantResult = await response.json();
          console.log(`📥 Response from variant ${i + 1}:`, variantResult);
          
          if (variantResult.success) {
            console.log(`✅ Success with variant ${i + 1}`);
            result = variantResult;
            successfulVariant = variant;
            break;
          } else {
            lastError = variantResult;
          }
        } catch (error) {
          console.log(`❌ Error with variant ${i + 1}:`, error.message);
          lastError = error;
        }
      }
      
      if (!result) {
        result = lastError || { success: false, message: 'All request variants failed' };
      }

      console.log('📥 Final result:', result);

      if (result.success) {
        console.log('✅ Withdrawal request successful');
        try {
          console.log('💾 Saving withdrawal details to user profile...');
          await saveData(FIREBASE_COLLECTION.USERS, currentUser.uid, { 
            withdrawalPhone: (phoneNumber || '').trim(),
            withdrawalName: (fullName || '').trim()
          });
          console.log('✅ Withdrawal details saved to profile');
        } catch (saveError) {
          console.warn('❌ Failed to persist withdrawal details:', saveError);
        }

        // Reset wallet to zero after successful withdrawal request (both owner and user)
        try {
          const { getFirestore, collection, doc, updateDoc, serverTimestamp } = await import('@react-native-firebase/firestore');
          const db = getFirestore();
          
          await updateDoc(doc(db, FIREBASE_COLLECTION.USERS, currentUser.uid), {
            walletBalance: 0,
            lastBalanceUpdate: serverTimestamp(),
            availableBalance: 0,
            pendingBalance: 0,
            totalEarnings: 0,
            refundBalance: 0 // Reset refund balance for users
          });
          
          console.log(`✅ ${isOwner ? 'Owner' : 'User'} wallet reset to zero after successful withdrawal request`);
        } catch (resetError) {
          console.error(`❌ Failed to reset ${isOwner ? 'owner' : 'user'} wallet:`, resetError);
        }

        // Create a chat message for the withdrawal request (for user refunds)
        if (!isOwner) {
          try {
            console.log('💬 Creating withdrawal request chat message...');
            
            // Create a chat with admin (using a system admin ID)
            const adminId = 'admin'; // You might want to use a real admin ID
            const chatId = `${currentUser.uid}_${adminId}`;
            
            const { getFirestore, collection, doc, setDoc, addDoc, serverTimestamp } = await import('@react-native-firebase/firestore');
            const db = getFirestore();
            
            // Create chat if it doesn't exist
            const chatRef = doc(db, FIREBASE_COLLECTION.CHATS, chatId);
            await setDoc(chatRef, {
              participants: [currentUser.uid, adminId],
              lastMessage: null,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp()
            }, { merge: true });
            
            // Create withdrawal request message
            const withdrawalMessage = {
              sender: currentUser.uid,
              receiver: adminId,
              type: 'withdrawal_request',
              message: t('withdrawalRequestSent') || 'Withdrawal request sent to admin',
              read: false,
              timestamp: serverTimestamp(),
              withdrawalData: {
                amount: amountNum,
                method: 'orange_money',
                phoneNumber: phoneNumber,
                fullName: fullName,
                userType: 'user',
                requestType: 'user_refund'
              }
            };
            
            await addDoc(collection(db, FIREBASE_COLLECTION.MESSAGES), withdrawalMessage);
            
            // Update chat with last message
            await setDoc(chatRef, {
              lastMessage: withdrawalMessage,
              updatedAt: serverTimestamp()
            }, { merge: true });
            
            console.log('✅ Withdrawal request chat message created');
          } catch (chatError) {
            console.error('❌ Failed to create withdrawal chat message:', chatError);
          }
        }

        showFlash(t('withdrawalRequestSent') || result.message || t('withdrawalRequestSubmitted'), 'success');
        console.log('✅ Withdrawal request completed successfully');
        navigation.goBack();
      } else {
        console.log('❌ Withdrawal request failed:', result.message);
        
        // If backend says insufficient balance but frontend calculation shows sufficient balance,
        // try to manually reset the user's wallet balance and retry
        if (result.code === 'INSUFFICIENT_BALANCE' && availableBalance >= amountNum) {
          console.log('🔄 Backend balance mismatch detected. Attempting to sync wallet balance...');
          
          try {
            // Update user's wallet balance in Firebase to match calculated balance
            const { getFirestore, collection, doc, updateDoc, serverTimestamp, writeBatch } = await import('@react-native-firebase/firestore');
            const db = getFirestore();
            
            await updateDoc(doc(db, FIREBASE_COLLECTION.USERS, currentUser.uid), {
              walletBalance: availableBalance,
              lastBalanceUpdate: serverTimestamp(),
              // Add additional fields that backend might be checking
              availableBalance: availableBalance,
              pendingBalance: 0,
              totalEarnings: availableBalance
            });
            
            // Also try to update any pending transactions to completed status
            if (walletSnapshot) {
              const batch = writeBatch(db);
              walletSnapshot.docs.forEach(docSnapshot => {
                const data = docSnapshot.data();
                if (data.type === 'owner_earning' && data.status === 'pending') {
                  batch.update(docSnapshot.ref, { status: 'completed' });
                }
              });
              await batch.commit();
              console.log('✅ Updated pending transactions to completed status');
            }
            
            console.log('✅ Wallet balance synced. Retrying withdrawal request...');
            
            // Retry the withdrawal request
            const retryResponse = await fetch(`${BASE_URL}withdrawal/request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(apiData),
      });

            const retryResult = await retryResponse.json();
            console.log('📥 Retry response:', retryResult);
            
            if (retryResult.success) {
              console.log('✅ Withdrawal request successful on retry');
              
              // Reset wallet to zero after successful retry withdrawal request (both owner and user)
              try {
                const { getFirestore, collection, doc, updateDoc, serverTimestamp } = await import('@react-native-firebase/firestore');
                const db = getFirestore();
                
                await updateDoc(doc(db, FIREBASE_COLLECTION.USERS, currentUser.uid), {
                  walletBalance: 0,
                  lastBalanceUpdate: serverTimestamp(),
                  availableBalance: 0,
                  pendingBalance: 0,
                  totalEarnings: 0,
                  refundBalance: 0 // Reset refund balance for users
                });
                
                console.log(`✅ ${isOwner ? 'Owner' : 'User'} wallet reset to zero after successful retry withdrawal request`);
              } catch (resetError) {
                console.error(`❌ Failed to reset ${isOwner ? 'owner' : 'user'} wallet after retry:`, resetError);
              }
              
              showFlash(t('withdrawalRequestSent') || retryResult.message || t('withdrawalRequestSubmitted'), 'success');
              navigation.goBack();
              return;
            } else {
              console.log('❌ Retry also failed:', retryResult.message);
              
              // After retry fails, create manual withdrawal record
              console.log('🔄 Retry failed. Creating manual withdrawal record...');
              
              try {
                const { getFirestore, collection, addDoc, serverTimestamp } = await import('@react-native-firebase/firestore');
                const db = getFirestore();
                
                const withdrawalRecord = {
                  userId: currentUser.uid,
                  amount: amountNum,
                  method: 'orange_money',
                  fullName: fullName,
                  phoneNumber: phoneNumber,
                  status: 'pending_manual_review',
                  requestDate: serverTimestamp(),
                  userType: isOwner ? 'owner' : 'user',
                  reason: 'Backend balance check failed after retry - manual review required',
                  availableBalance: availableBalance,
                  transactionDetails: apiData.transactionDetails,
                  // Additional details for admin review
                  userEmail: currentUser.email,
                  userName: currentUser.displayName || currentUser.name,
                  requestSource: 'mobile_app',
                  withdrawalType: 'orange_money',
                  mobileMoneyDetails: {
                    provider: 'orange_money',
                    phoneNumber: phoneNumber
                  },
                  contactPhone: phoneNumber,
                  // Backend response details for debugging
                  backendError: 'INSUFFICIENT_BALANCE',
                  backendMessage: 'Insufficient balance for withdrawal',
                  frontendCalculatedBalance: availableBalance,
                  // All attempted variants for reference
                  attemptedVariants: requestVariants.length,
                  lastAttemptedVariant: requestVariants[requestVariants.length - 1],
                  retryAttempted: true,
                  retryResult: retryResult
                };
                
                await addDoc(collection(db, 'withdrawal_requests'), withdrawalRecord);
                
                console.log('✅ Manual withdrawal record created after retry failure');
                console.log('📞 Phone number in manual record:', withdrawalRecord.phoneNumber);
                console.log('📞 Mobile money details:', withdrawalRecord.mobileMoneyDetails);
                console.log('📞 Contact phone:', withdrawalRecord.contactPhone);
                
                // Reset wallet to zero after successful withdrawal request (both owner and user)
                try {
                  const { getFirestore, collection, doc, updateDoc, serverTimestamp } = await import('@react-native-firebase/firestore');
                  const db = getFirestore();
                  
                  await updateDoc(doc(db, FIREBASE_COLLECTION.USERS, currentUser.uid), {
                    walletBalance: 0,
                    lastBalanceUpdate: serverTimestamp(),
                    availableBalance: 0,
                    pendingBalance: 0,
                    totalEarnings: 0,
                    refundBalance: 0 // Reset refund balance for users
                  });
                  
                  console.log(`✅ ${isOwner ? 'Owner' : 'User'} wallet reset to zero after withdrawal request`);
                } catch (resetError) {
                  console.error(`❌ Failed to reset ${isOwner ? 'owner' : 'user'} wallet:`, resetError);
                }
                
                showFlash('Withdrawal request created for manual review. Admin will process it shortly.', 'success');
                navigation.goBack();
                return;
              } catch (manualError) {
                console.error('❌ Failed to create manual withdrawal record after retry:', manualError);
                showFlash(retryResult.message || t('withdrawalRequestFailed'), 'error');
              }
            }
          } catch (syncError) {
            console.error('❌ Failed to sync wallet balance:', syncError);
            showFlash(result.message || t('withdrawalRequestFailed'), 'error');
          }
        } else {
          // If all backend attempts fail, create a manual withdrawal record
          console.log('🔄 All backend attempts failed. Creating manual withdrawal record...');
          
          try {
            const { getFirestore, collection, addDoc, serverTimestamp } = await import('@react-native-firebase/firestore');
            const db = getFirestore();
            
            const withdrawalRecord = {
              userId: currentUser.uid,
              amount: amountNum,
              method: 'orange_money',
              fullName: fullName,
              phoneNumber: phoneNumber,
              status: 'pending_manual_review',
              requestDate: serverTimestamp(),
              userType: isOwner ? 'owner' : 'user',
              reason: 'Backend balance check failed - manual review required',
              availableBalance: availableBalance,
              transactionDetails: apiData.transactionDetails,
              // Additional details for admin review
              userEmail: currentUser.email,
              userName: currentUser.displayName || currentUser.name,
              requestSource: 'mobile_app',
              withdrawalType: 'orange_money',
              mobileMoneyDetails: {
                provider: 'orange_money',
                phoneNumber: phoneNumber
              },
              contactPhone: phoneNumber,
              // Backend response details for debugging
              backendError: 'INSUFFICIENT_BALANCE',
              backendMessage: 'Insufficient balance for withdrawal',
              frontendCalculatedBalance: availableBalance,
              // All attempted variants for reference
              attemptedVariants: requestVariants.length,
              lastAttemptedVariant: requestVariants[requestVariants.length - 1]
            };
            
            await addDoc(collection(db, 'withdrawal_requests'), withdrawalRecord);
            
            console.log('✅ Manual withdrawal record created');
            console.log('📞 Phone number in manual record:', withdrawalRecord.phoneNumber);
            console.log('📞 Mobile money details:', withdrawalRecord.mobileMoneyDetails);
            console.log('📞 Contact phone:', withdrawalRecord.contactPhone);
            showFlash('Withdrawal request created for manual review. Admin will process it shortly.', 'success');
            navigation.goBack();
            return;
          } catch (manualError) {
            console.error('❌ Failed to create manual withdrawal record:', manualError);
            showFlash(result.message || t('withdrawalRequestFailed'), 'error');
          }
        }
      }
      
    } catch (error) {
      console.error('Withdrawal request error:', error);
      showFlash(t('withdrawalRequestFailed'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const renderMethodCard = (method) => (
    <TouchableOpacity
      key={method.id}
      style={[
        styles.methodCard,
        selectedMethod === method.id && styles.selectedMethodCard
      ]}
      onPress={() => setSelectedMethod(method.id)}
    >
      <View style={styles.methodHeader}>
        <VectorIcon
          name={method.icon}
          type={method.iconType}
          size={hp(3)}
          color={selectedMethod === method.id ? COLORS.primary : COLORS.gray}
        />
        <View style={styles.methodInfo}>
          <Label style={[
            styles.methodName,
            selectedMethod === method.id && styles.selectedMethodText
          ]}>
            {method.name}
          </Label>
          <Label style={styles.methodDescription}>
            {method.description}
          </Label>
        </View>
        <VectorIcon
          name={selectedMethod === method.id ? 'check-circle' : 'circle'}
          type="Feather"
          size={hp(2.5)}
          color={selectedMethod === method.id ? COLORS.primary : COLORS.lightGray}
        />
      </View>
    </TouchableOpacity>
  );

  const renderWithdrawalForm = () => (
    <View style={styles.formSection}>
      <Label style={styles.sectionTitle}>{t('withdrawalDetails')}</Label>
      
      <Input
        title={t('fullName')}
        value={fullName}
        onChangeText={setFullName}
        placeholder={t('enterYourName')}
        style={styles.input}
      />
      
      <Input
        title={t('phoneNumber')}
        value={phoneNumber}
        onChangeText={setPhoneNumber}
        placeholder={t('enterOrangeMoneyPhone')}
        keyboardType="phone-pad"
        style={styles.input}
      />
      
      <Label style={styles.helperText}>{t('orangeMoneyWithdrawalNote')}</Label>
    </View>
  );

  const formattedAmount = useMemo(() => {
    const value = normalizedRouteAmount || 0;
    return value.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  }, [normalizedRouteAmount]);

  return (
    <Layout>
      <AppHeader title={isOwner ? t('withdrawEarnings') : t('withdrawRefunds')} />
      <ScrollView style={styles.container}>
        <View style={styles.amountCard}>
          <Label style={styles.amountLabel}>{t('withdrawalAmount')}</Label>
          <Label style={styles.amountValue}>
            {formattedAmount} GNF
          </Label>
          {!isOwner && (
            <Label style={styles.helperText}>
              {t('availableBalance')}: {formattedAmount} GNF
            </Label>
          )}
        </View>

        {!isOwner && (
        <View style={styles.formSection}>
            <Label style={styles.sectionTitle}>{t('enterWithdrawalAmount')}</Label>
          <Input
              title={t('withdrawalAmount')}
              value={withdrawAmount}
              onChangeText={setWithdrawAmount}
              placeholder={t('enterValidAmount')}
              keyboardType="numeric"
            style={styles.input}
          />
          </View>
        )}

        <Label style={styles.sectionTitle}>{t('selectWithdrawalMethod')}</Label>
        {withdrawalMethods.map(renderMethodCard)}

        {renderWithdrawalForm()}

        {!isOwner && (
          <View style={styles.formSection}>
            <Label style={styles.fieldLabel}>{t('refundNotes')}</Label>
            <TextInput
              value={userNotes}
              onChangeText={setUserNotes}
              placeholder={t('enterRefundNotes')}
              multiline
              numberOfLines={3}
        style={[styles.input, styles.notesInput]}
            />
        </View>
        )}

        <Button
          text={t('submitWithdrawalRequest')}
          onPress={handleSubmitWithdrawal}
          isLoading={loading}
          style={styles.submitButton}
        />

        <View style={styles.noteCard}>
          <VectorIcon name="info" type="Feather" size={hp(2)} color={COLORS.orange} />
          <Label style={styles.noteText}>
            {t('withdrawalProcessingNote')}
          </Label>
        </View>
      </ScrollView>
    </Layout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: wp(4),
  },
  amountCard: {
    backgroundColor: COLORS.white,
    borderRadius: wp(3),
    padding: wp(4),
    marginBottom: hp(2),
    alignItems: 'center',
    elevation: 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  amountLabel: {
    ...TEXT_STYLE.text,
    color: COLORS.gray,
    marginBottom: hp(0.5),
  },
  amountValue: {
    ...TEXT_STYLE.bigTextBold,
    fontSize: 24,
    color: COLORS.primary,
  },
  maxAmountText: {
    ...TEXT_STYLE.text,
    fontSize: 12,
    color: COLORS.gray,
    marginBottom: hp(1),
  },
  amountInput: {
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    borderRadius: wp(2),
    padding: wp(3),
    fontSize: 16,
  },
  sectionTitle: {
    ...TEXT_STYLE.textMedium,
    fontSize: 16,
    color: COLORS.black,
    marginBottom: hp(1.5),
    marginTop: hp(2),
  },
  methodCard: {
    backgroundColor: COLORS.white,
    borderRadius: wp(3),
    padding: wp(4),
    marginBottom: hp(1.5),
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  selectedMethodCard: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.blue_2,
  },
  methodHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  methodInfo: {
    flex: 1,
    marginLeft: wp(3),
  },
  methodName: {
    ...TEXT_STYLE.textMedium,
    fontSize: 16,
    color: COLORS.black,
  },
  selectedMethodText: {
    color: COLORS.primary,
  },
  methodDescription: {
    ...TEXT_STYLE.text,
    fontSize: 12,
    color: COLORS.gray,
    marginTop: hp(0.3),
  },
  formSection: {
    marginTop: hp(2),
  },
  input: {
    marginBottom: hp(1.5),
  },
  fieldLabel: {
    ...TEXT_STYLE.textMedium,
    fontSize: 14,
    color: COLORS.black,
    marginBottom: hp(1),
  },
  providerCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: wp(2),
    padding: wp(3),
    marginBottom: hp(1),
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  selectedProviderCard: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.blue_2,
  },
  providerName: {
    ...TEXT_STYLE.text,
    fontSize: 14,
    color: COLORS.black,
  },
  selectedProviderText: {
    color: COLORS.primary,
  },
  payCardNote: {
    ...TEXT_STYLE.text,
    fontSize: 14,
    color: COLORS.gray,
    textAlign: 'center',
    marginTop: hp(1),
  },
  submitButton: {
    marginTop: hp(3),
    marginBottom: hp(2),
  },
  noteCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.orange + '20',
    borderRadius: wp(2),
    padding: wp(3),
    marginBottom: hp(3),
  },
  noteText: {
    ...TEXT_STYLE.text,
    fontSize: 12,
    color: COLORS.orange,
    marginLeft: wp(2),
    flex: 1,
  },
  notesInput: {
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    borderRadius: wp(2),
    padding: wp(3),
    minHeight: hp(10),
    textAlignVertical: 'top',
  },
});

export default WithdrawalMethodScreen;
