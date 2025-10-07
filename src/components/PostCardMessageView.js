import { View, Image, StyleSheet, Text } from 'react-native';
import React from 'react';
import { COLORS, hp, TEXT_STYLE, wp } from '../enums';
import { Label, VectorIcon, Pressable } from '../common';
import { useLanguage, useAuth } from '../contexts';
import OptimizedImage from './OptimizedImage';
import { translateHouseType } from '../helpers/translationHelpers';

const PostCardMessageView = ({ item, onAccept, onCancel }) => {
  console.log('🎨 PostCardMessageView rendering:', { 
    id: item?.id, 
    type: item?.type, 
    sender: item?.sender, 
    receiver: item?.receiver,
    hasReservationData: !!item?.reservationData,
    reservationData: item?.reservationData
  });
  
  const { currentUser } = useAuth();
  const { t } = useLanguage();

  const isSender = item?.sender === currentUser?.uid;
  const post = item?.postRef;
  const isReservation = item?.type === 'reservation';
  const isPaymentPrompt = item?.type === 'payment_prompt';
  const isReservationRequest = item?.type === 'reservation_request';
  const isReservationAccepted = item?.type === 'reservation_accepted';
  const isReservationCancelled = item?.type === 'reservation_cancelled';
  const isWithdrawalRequest = item?.type === 'withdrawal_request';
  const isPaymentConfirmation = item?.type === 'payment_confirmation';
  const rd = item?.reservationData || {};
  
  console.log('🎨 PostCardMessageView flags:', { 
    isSender, 
    isReservation, 
    isPaymentPrompt, 
    isReservationRequest, 
    isReservationAccepted 
  });
  
  console.log('🎨 PostCardMessageView colors:', { 
    blue_2: COLORS.blue_2, 
    primary: COLORS.primary, 
    black: COLORS.black, 
    white: COLORS.white 
  });


  console.log('🎨 PostCardMessageView about to render component');
  
  return (
    <View style={[styles.mainContainer, isSender && styles.senderContainer]}>
      <View style={[styles.cardContainer, isSender && styles.senderCard]}>
        {/* Post Image (hide for payment prompt) */}
        {((post?.images?.[0] && !isPaymentPrompt) || (isReservationRequest && item?.reservationData?.image)) && (
          <OptimizedImage
            imageData={isReservationRequest ? { fullUrl: item.reservationData.image } : post.images[0]}
            style={styles.image}
          />
        )}


        <View style={styles.textContent}>
          {/* Post Title (hide for payment prompt) */}
          {!isPaymentPrompt && (
            <Label numberOfLines={2} style={[styles.title, isSender && styles.senderText]}>
              {`${t('name')}: ${
                (isReservationRequest || isReservationAccepted)
                  ? (rd?.title || post?.name || translateHouseType(post?.houseType, t) || t('noTitle'))
                  : (post?.name || translateHouseType(post?.houseType, t) || t('noTitle'))
              }`}
            </Label>
          )}

          {/* Price per day (hide for payment prompt) */}
          {((post?.price !== undefined && !isPaymentPrompt) || isReservationRequest || isReservationAccepted) && (
            <Label style={[styles.price, isSender && styles.senderSubText]}>
              {`${t('price')}: ${
                (isReservationRequest || isReservationAccepted)
                  ? rd?.dailyRate
                  : post?.price
              } / ${t('day')}`}
            </Label>
          )}

          {/* Reservation summary if available */}
          {(isReservation || isReservationRequest || isReservationAccepted) && (
            <View>
              <Label style={[styles.price, isSender && styles.senderSubText]}>
                {`${t('days')}: ${
                  (isReservationRequest || isReservationAccepted)
                    ? rd?.days
                    : item?.days
                }`}
              </Label>
              <Label style={[styles.price, isSender && styles.senderSubText]}>
                {`${t('total')}: ${
                  (isReservationRequest || isReservationAccepted)
                    ? rd?.totalPrice
                    : item?.totalPrice
                } GNF`}
              </Label>
              {(isReservationRequest || isReservationAccepted) && (
                <>
                  <Label style={[styles.price, isSender && styles.senderSubText]}>
                    {`Reservation Amount: ${(rd?.reservationAmount ?? item?.reservationAmount) || 0} GNF`}
                  </Label>
                  <Label style={[styles.price, isSender && styles.senderSubText]}>
                    {`Platform Fee (5%): ${(rd?.platformFee ?? item?.platformFee) || 0} GNF`}
                  </Label>
                </>
              )}
            </View>
          )}

          {/* Rent Duration (hide for payment prompt and unknown values) */}
          {post?.rentDuration && !isPaymentPrompt && post.rentDuration !== 'day' && (
            <Label style={[styles.rentDuration, isSender && styles.senderSubText]}>
              {post.rentDuration === 'forSale'
                ? t('forSale')
                : post.rentDuration === 'forRent'
                  ? t('forRent')
                  : null}
            </Label>
          )}

          {/* Optional Message Below Card */}
          {item?.message && (
            <Label
              style={[
                styles.rentDuration,
                { fontSize: 16, paddingTop: hp(1) },
                isSender && styles.senderSubText,
              ]}
            >
              {item.message}
            </Label>
          )}

          {/* Owner actions for reservation messages */}
          {(isReservation || isReservationRequest) && !isSender && (
            <View style={styles.actionsRow}>
              <Pressable style={[styles.actionBtn, styles.acceptBtn]} onPress={() => onAccept?.(item)}>
                <Label style={styles.actionText}>{t('confirm')}</Label>
              </Pressable>
              <Pressable style={[styles.actionBtn, styles.declineBtn]} onPress={() => onCancel?.(item)}>
                <Label style={styles.actionText}>{t('cancel')}</Label>
              </Pressable>
            </View>
          )}

          {/* User actions for accepted reservation messages */}
          {isReservationAccepted && !isSender && (
            <View style={styles.actionsRow}>
              <Pressable style={[styles.actionBtn, styles.acceptBtn]} onPress={() => item?.onPay?.(item)}>
                <Label style={styles.actionText}>{t('pay')}</Label>
              </Pressable>
              <Pressable style={[styles.actionBtn, styles.declineBtn]} onPress={() => item?.onLater?.()}>
                <Label style={styles.actionText}>{t('later')}</Label>
              </Pressable>
            </View>
          )}

          {/* Payment Confirmation Message */}
          {isPaymentConfirmation && (
            <View style={styles.paymentConfirmationContainer}>
              <View style={styles.paymentConfirmationHeader}>
                <VectorIcon 
                  name="checkmark-circle" 
                  type="Ionicons" 
                  size={hp(2.5)} 
                  color={COLORS.green} 
                />
                <Label style={styles.paymentConfirmationTitle}>
                  {t('paymentConfirmed') || 'Payment Confirmed'}
                </Label>
              </View>
              {item?.amount && (
                <Label style={styles.paymentAmount}>
                  {t('amount') || 'Amount'}: GNF {item.amount.toLocaleString()}
                </Label>
              )}
              {item?.reservationId && (
                <Label style={styles.reservationId}>
                  {t('reservationId') || 'Reservation ID'}: {item.reservationId}
                </Label>
              )}
            </View>
          )}

          {/* Reservation Cancellation Message */}
          {isReservationCancelled && (
            <View style={styles.cancellationContainer}>
              <View style={styles.cancellationHeader}>
                <VectorIcon 
                  name="close-circle" 
                  type="Ionicons" 
                  size={hp(2.5)} 
                  color={COLORS.red} 
                />
                <Label style={styles.cancellationTitle}>
                  {t('reservationCancelled')}
                </Label>
              </View>
              <Label style={styles.cancellationMessage}>
                {t('refundProcessed', { amount: 'GNF ' + (rd?.amount || 0).toLocaleString() })}
              </Label>
            </View>
          )}

          {/* Withdrawal Request Message */}
          {isWithdrawalRequest && (
            <View style={styles.withdrawalContainer}>
              <View style={styles.withdrawalHeader}>
                <VectorIcon 
                  name="wallet" 
                  type="Entypo" 
                  size={hp(2.5)} 
                  color={COLORS.blue} 
                />
                <Label style={styles.withdrawalTitle}>
                  {t('withdrawalRequestSent') || 'Withdrawal Request Sent'}
                </Label>
              </View>
              <Label style={styles.withdrawalMessage}>
                {t('withdrawalRequestMessage') || 'Your withdrawal request has been sent to admin for processing.'}
              </Label>
              {item?.withdrawalData && (
                <View style={styles.withdrawalDetails}>
                  <Label style={styles.withdrawalDetailText}>
                    {t('amount')}: GNF {item.withdrawalData.amount?.toLocaleString()}
                  </Label>
                  <Label style={styles.withdrawalDetailText}>
                    {t('method')}: {item.withdrawalData.method}
                  </Label>
                  <Label style={styles.withdrawalDetailText}>
                    {t('phoneNumber')}: {item.withdrawalData.phoneNumber}
                  </Label>
                </View>
              )}
            </View>
          )}

          {/* Payment Prompt for user with Pay/Later buttons */}
          {isPaymentPrompt && isSender === false && (
            <View style={styles.actionsColumn}>
              {/* Removed duplicate payment text - message already shows in item.message */}
              <View style={styles.actionsRow}>
                <Pressable
                  style={[styles.actionBtn, styles.acceptBtn]}
                  onPress={() => item?.onPay?.()}
                >
                  <Label style={styles.actionText}>{t('pay') || 'Pay'}</Label>
                </Pressable>
                <Pressable
                  style={[styles.actionBtn, styles.laterBtn]}
                  onPress={() => item?.onLater?.()}
                >
                  <Label style={styles.actionText}>{t('later') || 'Later'}</Label>
                </Pressable>
              </View>
            </View>
          )}

          {/* Timestamp + Read Icon */}
          <View style={styles.metaContainer}>
            <Label style={[styles.smallLabel, isSender && styles.sendLabel]}>
              {item?.timestamp?.seconds
                ? new Date(item.timestamp.seconds * 1000).toLocaleTimeString()
                : ''}
            </Label>

            {isSender && (
              <VectorIcon
                size={hp(1.8)}
                type="Ionicons"
                color={COLORS.white}
                style={{ marginLeft: wp(1) }}
                name={item?.read ? 'checkmark-done' : 'checkmark'}
              />
            )}
          </View>
        </View>
      </View>
    </View>
  );
};

export default PostCardMessageView;

const styles = StyleSheet.create({
  mainContainer: {
    flexDirection: 'row',
    paddingVertical: hp(1),
  },
  senderContainer: {
    flexDirection: 'row-reverse',
  },
  cardContainer: {
    flex: 1,
    backgroundColor: '#E3F2FD', // Light blue instead of COLORS.blue_2
    borderRadius: hp(1.7),
    padding: wp(3),
    maxWidth: '75%',
    elevation: 1,
    borderTopLeftRadius: 0,
    borderWidth: 1,
    borderColor: '#2196F3', // Blue border to make it visible
  },
  senderCard: {
    backgroundColor: '#2196F3', // Blue instead of COLORS.primary
    borderTopRightRadius: 0,
    borderTopLeftRadius: hp(1.7),
    borderWidth: 1,
    borderColor: '#1976D2', // Darker blue border
  },
  image: {
    width: '100%',
    height: wp(40),
    borderRadius: 20,
  },
  textContent: {
    flex: 1,
    paddingTop: hp(2),
  },
  title: {
    ...TEXT_STYLE.textMedium,
    fontSize: 14,
    color: COLORS.black,
    marginBottom: hp(0.3),
  },
  price: {
    ...TEXT_STYLE.text,
    fontSize: 13,
    color: COLORS.black,
    marginBottom: hp(0.2),
  },
  rentDuration: {
    ...TEXT_STYLE.text,
    fontSize: 12,
    color: COLORS.black,
  },
  senderText: {
    color: COLORS.white,
  },
  senderSubText: {
    color: COLORS.light,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: hp(1),
    columnGap: wp(3),
  },
  actionsColumn: {
    marginTop: hp(1),
  },
  actionBtn: {
    paddingVertical: hp(0.8),
    paddingHorizontal: wp(3),
    borderRadius: hp(1.2),
  },
  acceptBtn: {
    backgroundColor: COLORS.green,
  },
  declineBtn: {
    backgroundColor: COLORS.red,
  },
  laterBtn: {
    backgroundColor: COLORS.grey,
  },
  actionText: {
    color: COLORS.white,
    ...TEXT_STYLE.textSmallBold,
  },
  paymentPromptText: {
    ...TEXT_STYLE.textMedium,
    color: COLORS.black,
    marginBottom: hp(0.7),
  },
  paymentConfirmationContainer: {
    backgroundColor: '#E8F5E8',
    borderRadius: hp(1),
    padding: wp(3),
    marginTop: hp(1),
    borderWidth: 1,
    borderColor: COLORS.green,
  },
  paymentConfirmationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(0.5),
  },
  paymentConfirmationTitle: {
    ...TEXT_STYLE.textMedium,
    fontSize: 16,
    color: COLORS.green,
    marginLeft: wp(2),
    fontWeight: 'bold',
  },
  paymentAmount: {
    ...TEXT_STYLE.textMedium,
    fontSize: 14,
    color: COLORS.black,
    marginBottom: hp(0.3),
  },
  reservationId: {
    ...TEXT_STYLE.text,
    fontSize: 12,
    color: COLORS.grey,
  },
  cancellationContainer: {
    backgroundColor: COLORS.lightRed || '#FFEBEE',
    borderRadius: hp(1),
    padding: wp(3),
    marginTop: hp(1),
    borderWidth: 1,
    borderColor: COLORS.red,
  },
  cancellationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(0.5),
  },
  cancellationTitle: {
    ...TEXT_STYLE.textMedium,
    fontSize: 16,
    color: COLORS.red,
    marginLeft: wp(2),
    fontWeight: 'bold',
  },
  cancellationMessage: {
    ...TEXT_STYLE.textMedium,
    fontSize: 14,
    color: COLORS.black,
  },
  withdrawalContainer: {
    backgroundColor: COLORS.lightBlue || '#E3F2FD',
    borderRadius: hp(1),
    padding: wp(3),
    marginTop: hp(1),
    borderWidth: 1,
    borderColor: COLORS.blue,
  },
  withdrawalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(0.5),
  },
  withdrawalTitle: {
    ...TEXT_STYLE.textMedium,
    fontSize: 16,
    color: COLORS.blue,
    marginLeft: wp(2),
    fontWeight: 'bold',
  },
  withdrawalMessage: {
    ...TEXT_STYLE.textMedium,
    fontSize: 14,
    color: COLORS.black,
    marginBottom: hp(0.5),
  },
  withdrawalDetails: {
    marginTop: hp(0.5),
  },
  withdrawalDetailText: {
    ...TEXT_STYLE.text,
    fontSize: 12,
    color: COLORS.grey,
    marginBottom: hp(0.2),
  },
  metaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: hp(0.5),
  },
  smallLabel: {
    color: COLORS.darkGrey,
    fontSize: 11.5,
  },
  sendLabel: {
    color: COLORS.light,
  },
});
