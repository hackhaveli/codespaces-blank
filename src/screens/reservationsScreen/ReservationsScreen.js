// import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native'
// import React, { useEffect, useState } from 'react'
// import { filtersData } from '../../dummies'
// import { Label, Layout } from '../../common'
// import { paginateFirestoreCollection } from '../../services'
// import { useApp, useAuth, useLanguage } from '../../contexts'
// import { AppHeader, FiltersView, ReservationItem } from '../../components'
// import { COLORS, commonStyles, FIREBASE_COLLECTION, hp, TEXT_STYLE } from '../../enums'

// const ReservationsScreen = () => {
//     const { t } = useLanguage()
//     const { currentUser } = useAuth()
//     const { reservationRefreshTrigger } = useApp()

//     const [filter, setFilter] = useState(filtersData[0])

//     const [reservationData, setReservationData] = useState([])
//     const [loading, setLoading] = useState(true)
//     const [lastDoc, setLastDoc] = useState(null)
//     const [isListEnd, setIsListEnd] = useState(false)
//     const [paginationLoading, setPaginationLoading] = useState(false)
//     const [refreshing, setRefreshing] = useState(false)

//     useEffect(() => {
//         fetchReservations(false)
//     }, [reservationRefreshTrigger])

//     const fetchReservations = async (isPagination = false) => {
//         if (!currentUser?.uid) return

//         if (isPagination && (paginationLoading || isListEnd)) return

//         isPagination ? setPaginationLoading(true) : setLoading(true)

//         try {

//             const { data, lastVisible, isEnd } = await paginateFirestoreCollection({
//                 collectionPath: FIREBASE_COLLECTION.RESERVATIONS,
//                 whereField: 'userId',
//                 whereValue: currentUser?.uid,
//                 orderByField: 'createdAt',
//                 // pageSize: 18,
//                 lastDoc: isPagination ? lastDoc : null,
//             })

//             if (isPagination) {
//                 setReservationData(prev => [...prev, ...data])
//             } else {
//                 setReservationData(data)
//             }

//             setLastDoc(lastVisible)
//             setIsListEnd(isEnd)

//             isPagination ? setPaginationLoading(false) : setLoading(false)

//         } catch (error) {
//             console.log('Error in fetchNotifications():', error)
//         } finally {
//             isPagination ? setPaginationLoading(false) : setLoading(false)
//         }
//     }

//     const getFilteredData = () => {
//         if (filter?.value === 'all') return reservationData
//         return reservationData?.filter(x => x?.status === filter?.value)
//     }

//     const renderItem = ({ item }) => (
//         <ReservationItem item={item} />
//     )

//     const renderEmpty = () => (
//         <View style={styles.emptyView}>
//             <Label style={styles.emptyText}>{t('noReservationFound')}</Label>
//         </View>
//     )

//     const onRefresh = async () => {
//         setRefreshing(true)
//         try {
//         } catch (error) {
//             console.log('Refresh error:', error)
//         }
//         setRefreshing(false)
//     }

//     return (
//         <Layout>

//             <View style={styles.mainScreen}>

//                 <AppHeader title={t('reservations')} />

//                 <FiltersView selected={filter} onSelect={setFilter} />

//                 {loading ?
//                     <View style={styles.emptyView}>
//                         <ActivityIndicator color={COLORS.primary} />
//                     </View>
//                     :
//                     <FlatList
//                         onRefresh={onRefresh}
//                         refreshing={refreshing}
//                         overScrollMode='never'
//                         data={getFilteredData()}
//                         renderItem={renderItem}
//                         ListEmptyComponent={renderEmpty}
//                         showsVerticalScrollIndicator={false}
//                         contentContainerStyle={styles.listStyle}
//                         onEndReached={() => {
//                             fetchReservations(true)
//                         }}
//                         onEndReachedThreshold={0.5}
//                         ListFooterComponent={
//                             paginationLoading ? (
//                                 <ActivityIndicator color={COLORS.primary} style={{ marginVertical: hp(1) }} />
//                             ) : null
//                         }
//                     />
//                 }

//             </View>
//         </Layout>
//     )
// }

// export default ReservationsScreen

// const styles = StyleSheet.create({
//     mainScreen: {
//         flex: 1,
//         backgroundColor: COLORS.background,
//     },
//     listStyle: {
//         flexGrow: 1,
//         paddingHorizontal: '5%',
//     },
//     emptyView: {
//         flex: 1,
//         paddingTop: hp(2),
//         ...commonStyles.center,
//     },
//     emptyText: {
//         ...TEXT_STYLE.bigTextMedium,
//         color: COLORS.darkGrey,
//     },
// })
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
  Alert,
  ScrollView,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { Layout, Label, VectorIcon } from '../../common';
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
import firestore from '@react-native-firebase/firestore';
import { getDocumentData, addDocument, saveData } from '../../services';
import OptimizedImage from '../../components/OptimizedImage';
import FastImage from 'react-native-fast-image';

// Memoized reservation item component to prevent re-renders
const ReservationItem = React.memo(({ item, isOwner, t, onLeaveReview, onViewDetails, onCancelReservation, showUpcoming }) => {
  const startDate = item.startDate?.toDate?.() || new Date(item.startDate);
  const endDate = item.endDate?.toDate?.() || new Date(item.endDate);
  const isUpcomingReservation = startDate >= new Date();
  
  // Properly extract image URL - handle object or string format
  const imageSource = (() => {
    const firstImage = item.listing?.images?.[0];
    if (!firstImage) return null;
    
    console.log('Image data type:', typeof firstImage, 'Value:', firstImage);
    
    // If it's already a string, use it directly
    if (typeof firstImage === 'string') {
      return firstImage;
    }
    
    // If it's an object, extract the URL
    if (typeof firstImage === 'object') {
      const extractedUrl = firstImage.uri || firstImage.url || firstImage.fullUrl || null;
      console.log('Extracted URL from object:', extractedUrl);
      return extractedUrl;
    }
    
    return null;
  })();

  const getStatusColor = (status) => {
    switch (status) {
      case 'confirmed': return COLORS.green;
      case 'pending': return COLORS.orange;
      case 'cancelled_by_user':
      case 'cancelled': return COLORS.red;
      default: return COLORS.gray;
    }
  };

  return (
    <ScrollView>
    <LinearGradient
      colors={['hsla(206, 91%, 66%, 1)', 'hsla(190, 90%, 51%, 1)']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={styles.reservationCard}
    >
      <View style={styles.cardContent}>
        {/* Property Image */}
        <View style={styles.imageContainer}>
          {imageSource && typeof imageSource === 'string' ? (
            <FastImage
              source={{ uri: imageSource }}
              style={styles.propertyImage}
              resizeMode={FastImage.resizeMode.cover}
              onError={(error) => {
                console.log('Image load error:', error);
              }}
            />
          ) : (
            <View style={[styles.propertyImage, styles.placeholderImage]}>
              <VectorIcon 
                name="image" 
                type="Feather" 
                size={hp(4)} 
                color="rgba(255,255,255,0.5)" 
              />
            </View>
          )}
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
            <Label style={styles.statusText}>{t(item.status)}</Label>
          </View>
        </View>

        {/* Content Section */}
        <View style={styles.contentSection}>
          {/* Property/Renter Name */}
          <Label style={styles.primaryTitle}>
            {isOwner 
              ? item.renterDetails?.name || t('customer')
              : item.listing?.name || t('property')
            }
          </Label>

          {/* Secondary Info */}
          <Label style={styles.secondaryTitle}>
            {isOwner 
              ? item.listing?.name || t('property')
              : `${item.type === 'car' ? t('car') : t('house')} • ${item.listing?.location || ''}`
            }
          </Label>

          {/* Dates */}
          <View style={styles.dateRow}>
            <VectorIcon name="calendar" type="Feather" size={hp(1.8)} color={COLORS.white} />
            <Label style={styles.dateText}>
              {startDate.toLocaleDateString()} - {endDate.toLocaleDateString()}
            </Label>
          </View>

          {/* Price */}
          <View style={styles.priceRow}>
            <Label style={[styles.priceText, { marginLeft: 0 }]}>
              GNF {item.totalPrice?.toLocaleString() || '0'}
            </Label>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionSection}>
            {isUpcomingReservation && !isOwner && (
              <TouchableOpacity 
                style={styles.cancelButton}
                onPress={() => onCancelReservation(item)}
              >
                <VectorIcon name="x-circle" type="Feather" size={hp(2)} color={COLORS.white} />
                <Label style={styles.actionButtonText}>{t('cancelReservationFromTab')}</Label>
              </TouchableOpacity>
            )}
            
            {!showUpcoming && !isOwner && (
              <TouchableOpacity 
                style={styles.reviewButton}
                onPress={() => onLeaveReview(item)}
              >
                <VectorIcon name="star" type="Feather" size={hp(2)} color={COLORS.white} />
                <Label style={styles.actionButtonText}>{t('leaveReview')}</Label>
              </TouchableOpacity>
            )}
            
            <TouchableOpacity 
              style={styles.detailsButton}
              onPress={() => onViewDetails(item)}
            >
              <VectorIcon name="eye" type="Feather" size={hp(2)} color={COLORS.white} />
              <Label style={styles.actionButtonText}>{t('viewReservationDetails')}</Label>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </LinearGradient>
    </ScrollView>
  );
});

const ReservationsScreen = ({ navigation }) => {
  const { currentUser } = useAuth();
  const { t } = useLanguage();
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [reservations, setReservations] = useState([]);
  const [isOwner, setIsOwner] = useState(false);
  const [showUpcoming, setShowUpcoming] = useState(true);

  useEffect(() => {
    const initializeScreen = async () => {
      console.log('=== INITIALIZING RESERVATIONS SCREEN ===');
      console.log('👤 User Details:');
      console.log('  - User ID:', currentUser?.uid);
      console.log('  - User Name:', currentUser?.name);
      console.log('  - User Email:', currentUser?.email);
      setLoading(true);
      
      try {
        // First check if user is owner
        const ownerStatus = await checkIfUserIsOwner();
        console.log('🏠 Owner status determined:', ownerStatus);
        
        // Check if user has any wallet transactions (indicates they made payments)
        console.log('💰 Checking for wallet transactions...');
        const walletSnapshot = await firestore()
          .collection(FIREBASE_COLLECTION.WALLET_TRANSACTIONS)
          .where('userId', '==', currentUser.uid)
          .where('type', '==', 'payment_made')
          .get();
        
        console.log('💳 Wallet transactions found:', walletSnapshot.docs.length);
        if (walletSnapshot.docs.length > 0) {
          console.log('📋 Wallet transaction details:');
          walletSnapshot.docs.forEach((doc, index) => {
            const data = doc.data();
            console.log(`  Transaction ${index + 1}:`, {
              id: doc.id,
              type: data.type,
              amount: data.amount,
              status: data.status,
              reservationId: data.reservationId,
              description: data.description,
              timestamp: data.timestamp
            });
          });
          
          // Try to find reservations by reservationId from wallet transactions
          console.log('🔍 Trying to find reservations by reservationId from wallet transactions...');
          for (const doc of walletSnapshot.docs) {
            const data = doc.data();
            console.log('🔍 Wallet transaction data:', {
              reservationId: data.reservationId,
              type: data.type,
              amount: data.amount,
              description: data.description
            });
            
            if (data.reservationId && data.reservationId !== 'unknown') {
              console.log('🔍 Looking for reservation:', data.reservationId);
              try {
                const reservationDoc = await firestore()
                  .collection(FIREBASE_COLLECTION.RESERVATIONS)
                  .doc(data.reservationId)
                  .get();
                
                if (reservationDoc.exists) {
                  console.log('✅ Found reservation by ID:', data.reservationId);
                  const reservationData = reservationDoc.data();
                  console.log('📋 Reservation data:', {
                    id: reservationDoc.id,
                    status: reservationData.status,
                    paymentCompleted: reservationData.paymentCompleted,
                    userId: reservationData.userId,
                    sellerId: reservationData.sellerId,
                    listingId: reservationData.listingId,
                    type: reservationData.type
                  });
                } else {
                  console.log('❌ Reservation not found:', data.reservationId);
                }
              } catch (error) {
                console.log('❌ Error fetching reservation:', data.reservationId, error);
              }
            } else {
              console.log('⚠️ Invalid or missing reservationId in wallet transaction:', data.reservationId);
              
              // If we have a payment transaction but no valid reservationId, 
              // try to find any reservation for this user that might match
              console.log('🔍 Searching for any reservations for this user...');
              try {
                const anyReservationSnapshot = await firestore()
                  .collection(FIREBASE_COLLECTION.RESERVATIONS)
                  .where('userId', '==', currentUser.uid)
                  .get();
                
                console.log('📊 Found any reservations for user:', anyReservationSnapshot.docs.length);
                anyReservationSnapshot.docs.forEach((doc, index) => {
                  const resData = doc.data();
                  console.log(`  Reservation ${index + 1}:`, {
                    id: doc.id,
                    status: resData.status,
                    paymentCompleted: resData.paymentCompleted,
                    totalPrice: resData.totalPrice,
                    timestamp: resData.timestamp
                  });
                });
              } catch (error) {
                console.log('❌ Error searching for any reservations:', error);
              }
            }
          }
        }
        
        // Fix any existing reservations that are missing critical fields
        await fixMissingReservationFields();
        
        // Create missing reservations from wallet transactions
        await createMissingReservationsFromWallet();
        
        // Fix existing reservations to have correct sellerId and userId
        await fixExistingReservationsSellerId();
        
        // Then fetch reservations with the owner status
        await fetchReservations(ownerStatus);
      } catch (error) {
        console.error('❌ Error initializing screen:', error);
        setLoading(false);
      }
    };
    
    if (currentUser?.uid) {
      initializeScreen();
    } else {
      console.log('❌ No current user, setting loading to false');
      setLoading(false);
    }
  }, [currentUser?.uid]);

  // Fix reservations that are missing critical fields
  const fixMissingReservationFields = async () => {
    try {
      console.log('🔧 Checking for reservations with missing fields...');
      
      // Get ALL reservations (not just confirmed ones) to fix them
      const allReservationsSnapshot = await firestore()
        .collection(FIREBASE_COLLECTION.RESERVATIONS)
        .get();
      
      console.log('📊 Found reservations to check:', allReservationsSnapshot.docs.length);
      
      // First, let's see what reservations exist and their structure
      console.log('🔍 ALL RESERVATIONS IN DATABASE:');
      allReservationsSnapshot.docs.forEach((doc, index) => {
        const data = doc.data();
        console.log(`  Reservation ${index + 1}:`, {
          id: doc.id,
          userId: data.userId,
          sellerId: data.sellerId,
          status: data.status,
          paymentCompleted: data.paymentCompleted,
          listingId: data.listingId,
          type: data.type,
          title: data.title,
          totalPrice: data.totalPrice,
          createdAt: data.createdAt,
          updatedAt: data.updatedAt
        });
      });
      
      // Also check wallet transactions to see what reservationIds they reference
      console.log('🔍 WALLET TRANSACTIONS FOR CURRENT USER:');
      const walletSnapshot = await firestore()
        .collection(FIREBASE_COLLECTION.WALLET_TRANSACTIONS)
        .where('userId', '==', currentUser?.uid)
        .get();
      
      console.log('📊 Wallet transactions found:', walletSnapshot.docs.length);
      walletSnapshot.docs.forEach((doc, index) => {
        const data = doc.data();
        console.log(`  Wallet Transaction ${index + 1}:`, {
          id: doc.id,
          type: data.type,
          reservationId: data.reservationId,
          amount: data.amount,
          status: data.status,
          description: data.description
        });
      });
      
      for (const doc of allReservationsSnapshot.docs) {
        const data = doc.data();
        const needsUpdate = !data.userId || !data.sellerId || !data.status || !data.type || !data.startDate || !data.title;
        
        if (needsUpdate) {
          console.log('🔧 Fixing reservation with missing fields:', doc.id);
          console.log('  Current data:', {
            userId: data.userId,
            sellerId: data.sellerId,
            listingId: data.listingId,
            type: data.type,
            status: data.status,
            startDate: data.startDate,
            title: data.title,
            paymentCompleted: data.paymentCompleted
          });
          
          const updateData = {};
          
          // Try to determine userId and sellerId from wallet transactions
          const walletSnapshot = await firestore()
            .collection(FIREBASE_COLLECTION.WALLET_TRANSACTIONS)
            .where('reservationId', '==', doc.id)
            .get();
          
          if (walletSnapshot.docs.length > 0) {
            const walletData = walletSnapshot.docs[0].data();
            
            if (!data.userId && walletData.userId) {
              updateData.userId = walletData.userId;
            }
            
            // For sellerId, we need to find the owner_earning transaction
            const ownerEarningSnapshot = await firestore()
              .collection(FIREBASE_COLLECTION.WALLET_TRANSACTIONS)
              .where('reservationId', '==', doc.id)
              .where('type', '==', 'owner_earning')
              .get();
            
            if (ownerEarningSnapshot.docs.length > 0) {
              const ownerData = ownerEarningSnapshot.docs[0].data();
              if (!data.sellerId && ownerData.userId) {
                updateData.sellerId = ownerData.userId;
              }
            }
          }
          
          // Set default status if missing
          if (!data.status) {
            updateData.status = data.paymentCompleted ? 'confirmed' : 'pending';
          }
          
          // Try to determine type from listingId
          if (!data.type && data.listingId) {
            try {
              // Try to find in Cars collection
              const carDoc = await firestore()
                .collection(FIREBASE_COLLECTION.CARS)
                .doc(data.listingId)
                .get();
              
              if (carDoc.exists) {
                updateData.type = 'car';
                // Try to get title from car data
                if (!data.title) {
                  const carData = carDoc.data();
                  updateData.title = carData.name || carData.model || 'Car Reservation';
                }
              } else {
                // Try Houses collection
                const houseDoc = await firestore()
                  .collection(FIREBASE_COLLECTION.HOUSES)
                  .doc(data.listingId)
                  .get();
                
                if (houseDoc.exists) {
                  updateData.type = 'house';
                  // Try to get title from house data
                  if (!data.title) {
                    const houseData = houseDoc.data();
                    updateData.title = houseData.name || houseData.title || 'House Reservation';
                  }
                }
              }
            } catch (error) {
              console.warn('  ⚠️ Error determining type for listingId:', data.listingId, error);
            }
          }
          
          // Calculate startDate from endDate and numDays
          if (!data.startDate && data.endDate && data.numDays) {
            try {
              const endDate = new Date(data.endDate);
              const startDate = new Date(endDate);
              startDate.setDate(endDate.getDate() - data.numDays);
              updateData.startDate = startDate.toISOString();
            } catch (error) {
              console.warn('  ⚠️ Error calculating startDate:', error);
            }
          }
          
          // Calculate totalPrice from dailyRate and numDays
          if (!data.totalPrice && data.dailyRate && data.numDays) {
            updateData.totalPrice = data.dailyRate * data.numDays;
          }
          
          // Set default title if still missing
          if (!data.title) {
            updateData.title = updateData.type === 'car' ? 'Car Reservation' : 'House Reservation';
          }
          
          // Add timestamps if missing
          if (!data.createdAt) {
            updateData.createdAt = firestore.FieldValue.serverTimestamp();
          }
          updateData.updatedAt = firestore.FieldValue.serverTimestamp();
          
          if (Object.keys(updateData).length > 0) {
            await firestore()
              .collection(FIREBASE_COLLECTION.RESERVATIONS)
              .doc(doc.id)
              .update(updateData);
            console.log('  ✅ Updated reservation with:', updateData);
          } else {
            console.log('  ℹ️ No updates needed for reservation:', doc.id);
          }
        }
      }
    } catch (error) {
      console.error('Error fixing missing reservation fields:', error);
    }
  };

  // Create missing reservations from wallet transactions
  const createMissingReservationsFromWallet = async () => {
    try {
      console.log('🔧 Creating missing reservations from wallet transactions...');
      
      // Get all payment_made transactions for current user
      const paymentTransactionsSnapshot = await firestore()
        .collection(FIREBASE_COLLECTION.WALLET_TRANSACTIONS)
        .where('userId', '==', currentUser?.uid)
        .where('type', '==', 'payment_made')
        .get();
      
      console.log('📊 Found payment_made transactions:', paymentTransactionsSnapshot.docs.length);
      
      for (const doc of paymentTransactionsSnapshot.docs) {
        const transactionData = doc.data();
        const reservationId = transactionData.reservationId;
        
        if (!reservationId || reservationId === 'unknown') {
          console.log('⚠️ Skipping transaction with invalid reservationId:', doc.id);
          continue;
        }
        
        // Check if reservation already exists
        const reservationDoc = await firestore()
          .collection(FIREBASE_COLLECTION.RESERVATIONS)
          .doc(reservationId)
          .get();
        
        if (reservationDoc.exists) {
          console.log('✅ Reservation already exists:', reservationId);
          continue;
        }
        
        console.log('🔧 Creating missing reservation for transaction:', doc.id, 'reservationId:', reservationId);
        
        // Get owner_earning transaction to find sellerId
        const ownerEarningSnapshot = await firestore()
          .collection(FIREBASE_COLLECTION.WALLET_TRANSACTIONS)
          .where('reservationId', '==', reservationId)
          .where('type', '==', 'owner_earning')
          .get();
        
        let sellerId = null;
        if (ownerEarningSnapshot.docs.length > 0) {
          sellerId = ownerEarningSnapshot.docs[0].data().userId;
        }
        
        // Create basic reservation document
        const reservationData = {
          userId: currentUser.uid,
          sellerId: sellerId || 'unknown',
          status: 'confirmed',
          paymentCompleted: true,
          paymentDate: transactionData.timestamp?.toDate?.() || new Date().toISOString(),
          transactionId: transactionData.reference || 'unknown',
          type: 'car', // Default to car
          totalPrice: transactionData.amount,
          title: 'Reservation', // Will be updated when we have more info
          createdAt: firestore.FieldValue.serverTimestamp(),
          updatedAt: firestore.FieldValue.serverTimestamp(),
          // Add some basic dates
          startDate: new Date().toISOString(),
          endDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // Tomorrow
          numDays: 1,
          dailyRate: transactionData.amount
        };
        
        await firestore()
          .collection(FIREBASE_COLLECTION.RESERVATIONS)
          .doc(reservationId)
          .set(reservationData);
        
        console.log('✅ Created reservation:', reservationId, 'with data:', reservationData);
      }
    } catch (error) {
      console.error('Error creating missing reservations from wallet:', error);
    }
  };

  // Fix existing reservations to have correct sellerId
  const fixExistingReservationsSellerId = async () => {
    try {
      console.log('🔧 Fixing existing reservations with correct sellerId...');
      
      // Get all reservations
      const allReservationsSnapshot = await firestore()
        .collection(FIREBASE_COLLECTION.RESERVATIONS)
        .get();
      
      console.log('📊 Found reservations to check for sellerId:', allReservationsSnapshot.docs.length);
      
      for (const doc of allReservationsSnapshot.docs) {
        const data = doc.data();
        
        // Check if this reservation should belong to current user as owner
        // Look for owner_earning transactions with this reservationId
        const ownerEarningSnapshot = await firestore()
          .collection(FIREBASE_COLLECTION.WALLET_TRANSACTIONS)
          .where('reservationId', '==', doc.id)
          .where('type', '==', 'owner_earning')
          .get();
        
        if (ownerEarningSnapshot.docs.length > 0) {
          const ownerData = ownerEarningSnapshot.docs[0].data();
          const correctSellerId = ownerData.userId;
          
          // Check if sellerId needs to be updated
          if (data.sellerId !== correctSellerId) {
            console.log('🔧 Updating reservation sellerId:', doc.id, 'from', data.sellerId, 'to', correctSellerId);
            
            await firestore()
              .collection(FIREBASE_COLLECTION.RESERVATIONS)
              .doc(doc.id)
              .update({
                sellerId: correctSellerId,
                updatedAt: firestore.FieldValue.serverTimestamp()
              });
            
            console.log('✅ Updated reservation sellerId:', doc.id);
          }
        }
        
        // Also check if this reservation should belong to current user as customer
        // Look for payment_made transactions with this reservationId
        const paymentMadeSnapshot = await firestore()
          .collection(FIREBASE_COLLECTION.WALLET_TRANSACTIONS)
          .where('reservationId', '==', doc.id)
          .where('type', '==', 'payment_made')
          .get();
        
        if (paymentMadeSnapshot.docs.length > 0) {
          const paymentData = paymentMadeSnapshot.docs[0].data();
          const correctUserId = paymentData.userId;
          
          // Check if userId needs to be updated
          if (data.userId !== correctUserId) {
            console.log('🔧 Updating reservation userId:', doc.id, 'from', data.userId, 'to', correctUserId);
            
            await firestore()
              .collection(FIREBASE_COLLECTION.RESERVATIONS)
              .doc(doc.id)
              .update({
                userId: correctUserId,
                updatedAt: firestore.FieldValue.serverTimestamp()
              });
            
            console.log('✅ Updated reservation userId:', doc.id);
          }
        }
      }
    } catch (error) {
      console.error('Error fixing existing reservations sellerId:', error);
    }
  };

  // Check if user is an owner by looking for any listings
  const checkIfUserIsOwner = async () => {
    if (!currentUser?.uid) {
      console.log('No current user, setting isOwner to false');
      setIsOwner(false);
      return false;
    }

    try {
      console.log('Checking owner status for user:', currentUser.uid);
      
      const carSnapshot = await firestore()
        .collection(FIREBASE_COLLECTION.CARS)
        .where('userId', '==', currentUser.uid)
        .limit(1)
        .get();

      const houseSnapshot = await firestore()
        .collection(FIREBASE_COLLECTION.HOUSES)
        .where('userId', '==', currentUser.uid)
        .limit(1)
        .get();

      const hasListings = !carSnapshot.empty || !houseSnapshot.empty;
      console.log('User has listings:', hasListings, 'Cars:', carSnapshot.docs.length, 'Houses:', houseSnapshot.docs.length);
      
      setIsOwner(hasListings);
      return hasListings;
    } catch (error) {
      console.error('Error checking owner status:', error);
      setIsOwner(false);
      return false;
    }
  };

  const fetchReservations = async (ownerStatus = null) => {
    if (!currentUser?.uid) return;

    try {
      // Use passed ownerStatus or current isOwner state
      const currentIsOwner = ownerStatus !== null ? ownerStatus : isOwner;
      
      let reservationsSnapshot;
      
      console.log('=== FETCHING RESERVATIONS ===');
      console.log('📋 Reservation Query Details:');
      console.log('  - User ID:', currentUser.uid);
      console.log('  - User Name:', currentUser?.name);
      console.log('  - User Email:', currentUser?.email);
      console.log('  - Is Owner:', currentIsOwner);
      console.log('  - Owner Status Passed:', ownerStatus);
      
      if (currentIsOwner) {
        // For owners: get reservations where they are the seller AND payment is completed
        console.log('🔍 Querying as OWNER - looking for reservations where sellerId =', currentUser.uid);
        
        // First, let's see what reservations exist for this user as owner
        console.log('🔍 Checking all reservations where sellerId =', currentUser.uid);
        const allOwnerReservationsSnapshot = await firestore()
          .collection(FIREBASE_COLLECTION.RESERVATIONS)
          .where('sellerId', '==', currentUser.uid)
          .get();
        
        console.log('📊 All owner reservations found:', allOwnerReservationsSnapshot.docs.length);
        allOwnerReservationsSnapshot.docs.forEach((doc, index) => {
          const data = doc.data();
          console.log(`  Owner Reservation ${index + 1}:`, {
            id: doc.id,
            status: data.status,
            paymentCompleted: data.paymentCompleted,
            userId: data.userId,
            sellerId: data.sellerId,
            listingId: data.listingId,
            type: data.type,
            totalPrice: data.totalPrice,
            timestamp: data.timestamp,
            title: data.title,
            startDate: data.startDate,
            endDate: data.endDate
          });
        });
        
        // Now try the strict query
        reservationsSnapshot = await firestore()
          .collection(FIREBASE_COLLECTION.RESERVATIONS)
          .where('sellerId', '==', currentUser.uid)
          .where('paymentCompleted', '==', true)
          .get();
        
        console.log('📊 Strict owner query results:', reservationsSnapshot.docs.length);
        
        // If no results with strict query, try without paymentCompleted filter
        if (reservationsSnapshot.docs.length === 0) {
          console.log('🔍 Trying owner query without paymentCompleted filter...');
          const noPaymentFilterSnapshot = await firestore()
            .collection(FIREBASE_COLLECTION.RESERVATIONS)
            .where('sellerId', '==', currentUser.uid)
            .where('status', '==', 'confirmed')
            .get();
          console.log('📊 Owner query without paymentCompleted filter:', noPaymentFilterSnapshot.docs.length);
          
          if (noPaymentFilterSnapshot.docs.length > 0) {
            console.log('✅ Using owner reservations without paymentCompleted filter');
            reservationsSnapshot = noPaymentFilterSnapshot;
          } else {
            // Try with any status
            console.log('🔍 Trying owner query with any status...');
            const anyStatusSnapshot = await firestore()
              .collection(FIREBASE_COLLECTION.RESERVATIONS)
              .where('sellerId', '==', currentUser.uid)
              .get();
            console.log('📊 Owner query with any status:', anyStatusSnapshot.docs.length);
            
            if (anyStatusSnapshot.docs.length > 0) {
              console.log('✅ Using owner reservations with any status');
              reservationsSnapshot = anyStatusSnapshot;
            } else {
              // Try to find reservations by looking up reservationIds from owner_earning wallet transactions
              console.log('🔍 Trying to find owner reservations by wallet transaction reservationIds...');
              const ownerEarningSnapshot = await firestore()
                .collection(FIREBASE_COLLECTION.WALLET_TRANSACTIONS)
                .where('userId', '==', currentUser.uid)
                .where('type', '==', 'owner_earning')
                .get();
              
              console.log('📊 Found owner_earning wallet transactions:', ownerEarningSnapshot.docs.length);
              
              const reservationIds = ownerEarningSnapshot.docs
                .map(doc => doc.data().reservationId)
                .filter(id => id && id !== 'unknown');
              
              console.log('📊 Owner Reservation IDs from wallet transactions:', reservationIds);
              
              if (reservationIds.length > 0) {
                // Try to get reservations by these IDs
                const reservationPromises = reservationIds.map(id => 
                  firestore()
                    .collection(FIREBASE_COLLECTION.RESERVATIONS)
                    .doc(id)
                    .get()
                );
                
                const reservationDocs = await Promise.all(reservationPromises);
                const existingReservations = reservationDocs
                  .filter(doc => doc.exists)
                  .map(doc => ({ id: doc.id, ...doc.data() }));
                
                console.log('📊 Found existing owner reservations by ID lookup:', existingReservations.length);
                
                if (existingReservations.length > 0) {
                  // Create a mock snapshot-like object
                  reservationsSnapshot = {
                    docs: existingReservations.map(data => ({
                      id: data.id,
                      data: () => data
                    }))
                  };
                  console.log('✅ Using owner reservations found by ID lookup');
                }
              }
            }
          }
        }
      } else {
        // For users: get reservations where they are the customer AND payment is completed
        console.log('🔍 Querying as USER - looking for reservations where userId =', currentUser.uid);
        console.log('🔍 Current user email:', currentUser.email);
        console.log('🔍 Current user name:', currentUser.name);
        
        // First try the strict query
        reservationsSnapshot = await firestore()
          .collection(FIREBASE_COLLECTION.RESERVATIONS)
          .where('userId', '==', currentUser.uid)
          .where('paymentCompleted', '==', true)
          .get();
        
        console.log('📊 Strict query results:', reservationsSnapshot.docs.length);
        
        // If no results, try a broader query to see what reservations exist
        if (reservationsSnapshot.docs.length === 0) {
          console.log('🔍 No results with strict query, trying broader query...');
          const broaderSnapshot = await firestore()
            .collection(FIREBASE_COLLECTION.RESERVATIONS)
            .where('userId', '==', currentUser.uid)
            .get();
          
          console.log('📊 Broader query results:', broaderSnapshot.docs.length);
          console.log('📋 All user reservations:');
          broaderSnapshot.docs.forEach((doc, index) => {
            const data = doc.data();
            console.log(`  Reservation ${index + 1}:`, {
              id: doc.id,
              status: data.status,
              paymentCompleted: data.paymentCompleted,
              userId: data.userId,
              sellerId: data.sellerId,
              listingId: data.listingId,
              type: data.type,
              totalPrice: data.totalPrice,
              timestamp: data.timestamp
            });
          });
          
          // Try query without paymentCompleted filter
          console.log('🔍 Trying query without paymentCompleted filter...');
          const noPaymentFilterSnapshot = await firestore()
            .collection(FIREBASE_COLLECTION.RESERVATIONS)
            .where('userId', '==', currentUser.uid)
          .where('status', '==', 'confirmed')
          .get();
          
          console.log('📊 Query without paymentCompleted filter:', noPaymentFilterSnapshot.docs.length);
          
          // Use the broader results if we found any
          if (noPaymentFilterSnapshot.docs.length > 0) {
            console.log('✅ Using reservations without paymentCompleted filter');
            reservationsSnapshot = noPaymentFilterSnapshot;
          } else {
            // If still no results, try with just userId and any status
            console.log('🔍 Trying query with any status...');
            const anyStatusSnapshot = await firestore()
              .collection(FIREBASE_COLLECTION.RESERVATIONS)
              .where('userId', '==', currentUser.uid)
              .get();
            
            console.log('📊 Query with any status:', anyStatusSnapshot.docs.length);
            
            if (anyStatusSnapshot.docs.length > 0) {
              console.log('✅ Using reservations with any status');
              reservationsSnapshot = anyStatusSnapshot;
            } else {
              // Try to find reservations by looking up reservationIds from wallet transactions
              console.log('🔍 Trying to find reservations by wallet transaction reservationIds...');
              const walletSnapshot = await firestore()
                .collection(FIREBASE_COLLECTION.WALLET_TRANSACTIONS)
                .where('userId', '==', currentUser.uid)
                .where('type', '==', 'payment_made')
                .get();
              
              console.log('📊 Found payment_made wallet transactions:', walletSnapshot.docs.length);
              
              const reservationIds = walletSnapshot.docs
                .map(doc => doc.data().reservationId)
                .filter(id => id && id !== 'unknown');
              
              console.log('📊 Reservation IDs from wallet transactions:', reservationIds);
              
              if (reservationIds.length > 0) {
                // Try to get reservations by these IDs
                const reservationPromises = reservationIds.map(id => 
                  firestore()
                    .collection(FIREBASE_COLLECTION.RESERVATIONS)
                    .doc(id)
                    .get()
                );
                
                const reservationDocs = await Promise.all(reservationPromises);
                const existingReservations = reservationDocs
                  .filter(doc => doc.exists)
                  .map(doc => ({ id: doc.id, ...doc.data() }));
                
                console.log('📊 Found existing reservations by ID lookup:', existingReservations.length);
                
                if (existingReservations.length > 0) {
                  // Create a mock snapshot-like object
                  reservationsSnapshot = {
                    docs: existingReservations.map(data => ({
                      id: data.id,
                      data: () => data
                    }))
                  };
                  console.log('✅ Using reservations found by ID lookup');
                }
              }
              
              // Last resort: get ALL reservations to see what's in the database
              if (reservationsSnapshot.docs.length === 0) {
                console.log('🔍 No user reservations found, checking ALL reservations in database...');
                const allReservationsSnapshot = await firestore()
                  .collection(FIREBASE_COLLECTION.RESERVATIONS)
                  .get();
                
                console.log('📊 Total reservations in database:', allReservationsSnapshot.docs.length);
                console.log('📋 All reservations in database:');
                allReservationsSnapshot.docs.forEach((doc, index) => {
                  const data = doc.data();
                  console.log(`  Reservation ${index + 1}:`, {
                    id: doc.id,
                    status: data.status,
                    paymentCompleted: data.paymentCompleted,
                    userId: data.userId,
                    sellerId: data.sellerId,
                    listingId: data.listingId,
                    type: data.type,
                    totalPrice: data.totalPrice,
                    title: data.title
                  });
                });
              }
            }
          }
        }
      }
      
      console.log('📊 Query Results:');
      console.log('  - Total reservations found:', reservationsSnapshot.docs.length);
      console.log('  - Query type:', currentIsOwner ? 'OWNER' : 'USER');

      console.log('🔄 Processing reservations data...');
      const reservationsDataWithNulls = await Promise.all(
        reservationsSnapshot.docs.map(async (doc, index) => {
          const data = doc.data();
          console.log(`📋 Processing reservation ${index + 1}/${reservationsSnapshot.docs.length}:`);
          console.log('  - Reservation ID:', doc.id);
          console.log('  - Listing ID:', data.listingId);
          console.log('  - Type:', data.type);
          console.log('  - Status:', data.status);
          console.log('  - Payment Completed:', data.paymentCompleted);
          console.log('  - User ID:', data.userId);
          console.log('  - Seller ID:', data.sellerId);
          
          // Skip reservations that are not confirmed or payment not completed
          if (data.status !== 'confirmed' || !data.paymentCompleted) {
            console.log('  ⚠️ Skipping reservation - not confirmed or payment not completed');
            return null;
          }
          
          // Get listing details - handle missing type field
          let listing = null;
          
          // Validate listingId before using it
          const isValidListingId = data.listingId && 
            typeof data.listingId === 'string' && 
            data.listingId.trim() !== '' && 
            data.listingId !== 'null' && 
            data.listingId !== 'undefined';
          
          console.log('  🔍 ListingId validation:', {
            listingId: data.listingId,
            type: typeof data.listingId,
            isValid: isValidListingId
          });
          
          if (isValidListingId) {
            try {
          if (data.type === 'car') {
                console.log('  🚗 Fetching car listing with ID:', data.listingId);
            listing = await getDocumentData(FIREBASE_COLLECTION.CARS, data.listingId);
          } else if (data.type === 'house') {
                console.log('  🏠 Fetching house listing with ID:', data.listingId);
            listing = await getDocumentData(FIREBASE_COLLECTION.HOUSES, data.listingId);
          } else {
            // Type is undefined - try both collections
                console.log('  ❓ Type undefined, trying both collections for ID:', data.listingId);
            
            // Try Cars first
            listing = await getDocumentData(FIREBASE_COLLECTION.CARS, data.listingId);
            
            if (!listing) {
              // If not found in Cars, try Houses
              listing = await getDocumentData(FIREBASE_COLLECTION.HOUSES, data.listingId);
              if (listing) {
                // Update the data with the correct type for future use
                data.type = 'house';
                    console.log('  ✅ Found in Houses collection, setting type to house');
              }
            } else {
              // Found in Cars, set the type
              data.type = 'car';
                  console.log('  ✅ Found in Cars collection, setting type to car');
                }
              }
            } catch (error) {
              console.error('  ❌ Error fetching listing data:', error);
              listing = null;
            }
          } else {
            // No listingId - create a fallback listing object
            console.log('  ⚠️ No listingId found, creating fallback listing object');
            listing = {
              id: 'unknown',
              name: data.title || 'Unknown Property',
              images: [],
              location: 'Unknown Location',
              price: data.totalPrice || 0,
              type: data.type || 'car'
            };
            console.log('  ✅ Created fallback listing:', listing);
          }
          
          // Get renter/customer details (for owner view)
          let renterDetails = null;
          if (currentIsOwner && data.userId) {
            // Validate userId before using it
            const isValidUserId = data.userId && 
              typeof data.userId === 'string' && 
              data.userId.trim() !== '' && 
              data.userId !== 'null' && 
              data.userId !== 'undefined';
            
            console.log('  👤 UserId validation:', {
              userId: data.userId,
              type: typeof data.userId,
              isValid: isValidUserId
            });
            
            if (isValidUserId) {
              try {
                console.log('  👤 Fetching renter details for user ID:', data.userId);
            renterDetails = await getDocumentData(FIREBASE_COLLECTION.USERS, data.userId);
              } catch (error) {
                console.error('  ❌ Error fetching renter details:', error);
                renterDetails = null;
              }
            } else {
              console.log('  ⚠️ Invalid userId, skipping renter details fetch');
            }
          }
          
          console.log('  📊 Reservation processing result:');
          console.log('    - Listing found:', !!listing);
          console.log('    - Listing name:', listing?.name);
          console.log('    - Final type:', data.type);
          console.log('    - Renter name:', renterDetails?.name);
          
          // Skip this reservation only if we can't create any listing object
          if (!listing) {
            console.warn('  ⚠️ Skipping reservation with missing listing:', doc.id);
            return null;
          }
          
          console.log('  ✅ Reservation processed successfully');
          return {
            ...data,
            documentId: doc.id,
            listing,
            renterDetails,
          };
        })
      );

      // Filter out null values (reservations with missing listings)
      const reservationsData = reservationsDataWithNulls.filter(reservation => reservation !== null);
      console.log('📊 Filtering Results:');
      console.log('  - Valid reservations after filtering:', reservationsData.length);
      console.log('  - Skipped reservations:', reservationsSnapshot.docs.length - reservationsData.length);

      // Sort by timestamp (newest first)
      console.log('🔄 Sorting reservations by timestamp...');
      const sortedReservations = reservationsData.sort((a, b) => {
        const aTime = a.timestamp?.toDate?.() || new Date(a.timestamp || 0);
        const bTime = b.timestamp?.toDate?.() || new Date(b.timestamp || 0);
        return bTime - aTime;
      });

      console.log('✅ Final Results:');
      console.log('  - Final reservations set:', sortedReservations.length);
      console.log('  - User type:', currentIsOwner ? 'OWNER' : 'USER');
      console.log('  - Reservations loaded successfully');
      setReservations(sortedReservations);
    } catch (error) {
      console.error('Error fetching reservations:', error.message || error);
      // Check if it's a permission issue vs network issue
      if (error.message?.includes('permission') || error.message?.includes('denied')) {
        showFlash(t('permissionDenied'), 'error');
      } else if (error.message?.includes('network') || error.message?.includes('offline')) {
        showFlash(t('networkError'), 'error');
      } else {
        showFlash(t('errorFetchingData'), 'error');
      }
      setReservations([]); // Set empty array on error
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      // Re-check owner status on refresh
      const ownerStatus = await checkIfUserIsOwner();
      await fetchReservations(ownerStatus);
    } catch (error) {
      console.error('Error refreshing:', error);
      setRefreshing(false);
    }
  };

  // Filter reservations based on upcoming/past toggle
  const filteredReservations = useMemo(() => {
    const today = new Date();
    
    const filtered = reservations.filter(reservation => {
      const startDate = reservation.startDate?.toDate?.() || new Date(reservation.startDate);
      const isUpcomingReservation = startDate >= today;
      
      return showUpcoming ? isUpcomingReservation : !isUpcomingReservation;
    });
    
    console.log('Filtered reservations:', filtered.length, 'showUpcoming:', showUpcoming);
    return filtered;
  }, [reservations, showUpcoming]);

  // Callback functions for the memoized component
  const handleLeaveReview = useCallback((reservation) => {
    navigation.navigate(SCREEN.REVIEWS, { 
      reservation,
      listingType: reservation.type 
    });
  }, [navigation]);

  const handleViewDetails = useCallback((reservation) => {
    // Navigate to reservation details screen
    navigation.navigate(SCREEN.RESERVATION_DETAILS, { 
      reservation: reservation,
      listingType: reservation.type 
    });
  }, [navigation]);

  const handleCancelReservation = useCallback((reservation) => {
    const now = new Date();
    const reservationDate = reservation.startDate?.toDate?.() || new Date(reservation.startDate);
    const paymentDate = reservation.paymentDate?.toDate?.() || new Date(reservation.timestamp);
    
    const hoursSincePayment = (now - paymentDate) / (1000 * 60 * 60);
    const daysTilReservation = (reservationDate - now) / (1000 * 60 * 60 * 24);

    let refundPercentage = 0;
    let message = '';

    if (daysTilReservation <= 0) {
      message = t('noCancellationOnReservationDay');
      showFlash(message, 'error');
      return;
    } else if (hoursSincePayment <= 24) {
      refundPercentage = 100;
      message = t('fullRefundAvailable');
    } else {
      refundPercentage = 75;
      message = t('partialRefundAvailable', { percentage: refundPercentage });
    }

    // Show confirmation popup using Alert
    Alert.alert(
      t('cancelReservation'),
      `${message}\n\n${t('cancelConfirmation')}`,
      [
        { text: t('keepReservation'), style: 'cancel' },
        { text: t('cancelReservation'), onPress: () => processCancellation(reservation, refundPercentage) },
      ]
    );
  }, [t]);

  // Helper function to format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  // Create refund transaction for user
  const createUserRefundTransaction = async (reservation, refundAmount, refundPercentage) => {
    try {
      console.log('💰 Creating refund transaction for user...');
      
      const transactionTitle = reservation.title || reservation.listingTitle || 'Reservation';
      const transactionDescription = `Refund for cancelled ${transactionTitle}`;
      
      const refundTransaction = {
        userId: currentUser.uid,
        reservationId: reservation.documentId || reservation.id,
        type: 'refund',
        amount: refundAmount,
        status: 'available',
        description: transactionDescription,
        title: transactionTitle,
        timestamp: firestore.FieldValue.serverTimestamp(),
        refundPercentage: refundPercentage,
        originalAmount: reservation.totalPrice || 0,
        platformFee: (reservation.totalPrice || 0) - refundAmount
      };
      
      await addDocument(FIREBASE_COLLECTION.WALLET_TRANSACTIONS, refundTransaction);
      console.log('✅ Refund transaction created for user');
    } catch (error) {
      console.error('❌ Error creating refund transaction:', error);
    }
  };

  const deductFromOwnerWallet = async (reservation, totalAmount, feeAmount) => {
    try {
      console.log('💰 Resetting owner wallet to 0 after user cancellation...');
      
      const ownerId = reservation.sellerId || reservation.ownerId;
      if (!ownerId) {
        console.error('❌ No owner ID found for reservation');
        return;
      }
      
      // Reset owner's wallet balance to 0 when user cancels
      await saveData(FIREBASE_COLLECTION.USERS, ownerId, {
        walletBalance: 0,
        availableBalance: 0,
        pendingBalance: 0,
        totalEarnings: 0,
        lastBalanceUpdate: firestore.FieldValue.serverTimestamp()
      });
      console.log(`✅ Owner wallet reset to 0 after user cancellation`);
    } catch (error) {
      console.error('❌ Error resetting owner wallet:', error);
    }
  };

  const processCancellation = async (reservation, refundPercentage) => {
    try {
      setLoading(true);

      // Calculate refund details with 5% platform fee deduction
      const totalAmount = reservation.totalPrice || 0;
      const platformFee = Math.round(totalAmount * 0.05); // 5% platform fee
      const refundAmount = totalAmount - platformFee; // User gets 95% after platform fee
      const feeAmount = platformFee;

      // Use the new backend cancellation API
      const response = await fetch(`${BASE_URL}reservation/${reservation.documentId}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: currentUser.uid,
          reason: 'User cancelled reservation',
          totalAmount,
          refundPercentage,
          tregoFeePercent: 5,
        }),
      });

      const result = await response.json();

      if (result.success) {
        // Create refund transaction for user
        await createUserRefundTransaction(reservation, refundAmount, refundPercentage);
        
        // Deduct amount from owner's wallet immediately
        await deductFromOwnerWallet(reservation, totalAmount, feeAmount);
        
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
        
        // Refresh the reservations list
        const ownerStatus = await checkIfUserIsOwner();
        await fetchReservations(ownerStatus);
      } else {
        showFlash(result.message || t('cancellationError'), 'error');
      }
    } catch (error) {
      console.error('Error cancelling reservation:', error);
      showFlash(t('cancellationError'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const renderReservationItem = useCallback(({ item }) => (
    <ReservationItem
      item={item}
      isOwner={isOwner}
      t={t}
      onLeaveReview={handleLeaveReview}
      onViewDetails={handleViewDetails}
      onCancelReservation={handleCancelReservation}
      showUpcoming={showUpcoming}
    />
  ), [isOwner, t, handleLeaveReview, handleViewDetails, handleCancelReservation, showUpcoming]);

  const renderToggleSection = () => {
    // Always show toggle buttons for past/future reservations
    return (
      <LinearGradient
        colors={['#3d4052', '#09090c']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.toggleContainer}
      >
        <TouchableOpacity
          style={[styles.toggleButton, showUpcoming && styles.activeToggle]}
          onPress={() => setShowUpcoming(true)}
        >
          <Label style={[styles.toggleText, showUpcoming && styles.activeToggleText]}>
            {t('upcoming')}
          </Label>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.toggleButton, !showUpcoming && styles.activeToggle]}
          onPress={() => setShowUpcoming(false)}
        >
          <Label style={[styles.toggleText, !showUpcoming && styles.activeToggleText]}>
            {t('past')}
          </Label>
        </TouchableOpacity>
      </LinearGradient>
    );
  };


  if (loading && !refreshing) {
    console.log('Showing loading screen...');
    return (
      <Layout>
        <AppHeader title={t('myReservations')} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
    </View>
   </Layout>
    );
  }

  console.log('Rendering main screen - isOwner:', isOwner, 'reservations:', reservations.length, 'filtered:', filteredReservations.length);

  return (
    <Layout style={styles.mainContainer}>
      <AppHeader title={isOwner ? t('reservationRequests') : t('myReservations')} />
      
      {renderToggleSection()}
      
      <View style={styles.listContainer}>
        <FlatList
          data={filteredReservations}
          renderItem={renderReservationItem}
          keyExtractor={(item, index) => `${item.documentId || 'reservation'}-${index}-${showUpcoming ? 'upcoming' : 'past'}`}
          contentContainerStyle={styles.container}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          removeClippedSubviews={false}
          maxToRenderPerBatch={10}
          windowSize={10}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <LinearGradient
                colors={['#0f0055', '#4b3cff', '#b4c3ff']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.emptyCard}
              >
                <VectorIcon 
                  name="calendar" 
                  type="Feather" 
                  size={hp(8)} 
                  color={COLORS.white} 
                />
                <Label style={styles.emptyText}>
                  {showUpcoming ? t('noUpcomingReservations') : t('noPastReservations')}
                </Label>
              </LinearGradient>
            </View>
          }
        />
      </View>
    </Layout>
  );
};

export default ReservationsScreen;

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  listContainer: {
    flex: 1,
  },
  container: {
    padding: wp(4),
    flexGrow: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  toggleContainer: {
    flexDirection: 'row',
    borderRadius: wp(2),
    margin: wp(4),
    padding: wp(1),
    elevation: 4,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: hp(1.5),
    alignItems: 'center',
    borderRadius: wp(1.5),
  },
  activeToggle: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    elevation: 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  toggleText: {
    ...TEXT_STYLE.textMedium,
    fontSize: 14,
    color: COLORS.white,
    opacity: 0.7,
  },
  activeToggleText: {
    color: COLORS.white,
    opacity: 1,
  },
  reservationCard: {
    borderRadius: wp(4),
    marginBottom: hp(2),
    elevation: 8,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  cardContent: {
    padding: wp(4),
    borderRadius: wp(4),
  },
  imageContainer: {
    position: 'relative',
    marginBottom: hp(2),
  },
  propertyImage: {
    width: '100%',
    height: hp(20),
    borderRadius: wp(3),
  },
  placeholderImage: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBadge: {
    position: 'absolute',
    top: wp(2),
    right: wp(2),
    paddingHorizontal: wp(2),
    paddingVertical: hp(0.5),
    borderRadius: wp(1),
  },
  statusText: {
    ...TEXT_STYLE.text,
    fontSize: 11,
    color: COLORS.white,
  },
  contentSection: {
    flex: 1,
  },
  primaryTitle: {
    ...TEXT_STYLE.bigTextBold,
    fontSize: 18,
    color: COLORS.white,
    marginBottom: hp(0.5),
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  secondaryTitle: {
    ...TEXT_STYLE.textMedium,
    fontSize: 14,
    color: COLORS.white,
    opacity: 0.9,
    marginBottom: hp(1.5),
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(1),
  },
  dateText: {
    ...TEXT_STYLE.text,
    fontSize: 13,
    color: COLORS.white,
    marginLeft: wp(2),
    opacity: 0.9,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(2),
  },
  priceText: {
    ...TEXT_STYLE.textMedium,
    fontSize: 16,
    color: COLORS.white,
    marginLeft: wp(2),
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  actionSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,77,77,0.8)',
    paddingHorizontal: wp(3),
    paddingVertical: hp(1),
    borderRadius: wp(2),
    marginRight: wp(2),
  },
  reviewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: wp(3),
    paddingVertical: hp(1),
    borderRadius: wp(2),
    marginRight: wp(2),
  },
  detailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: wp(3),
    paddingVertical: hp(1),
    borderRadius: wp(2),
  },
  actionButtonText: {
    ...TEXT_STYLE.text,
    fontSize: 12,
    color: COLORS.white,
    marginLeft: wp(1),
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: hp(5),
  },
  emptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: wp(8),
    borderRadius: wp(4),
    width: wp(80),
  },
  emptyText: {
    ...TEXT_STYLE.textMedium,
    fontSize: 16,
    color: COLORS.white,
    marginTop: hp(2),
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
});