import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { AppHeader } from '../../components';
import { useLanguage } from '../../contexts';
import { COLORS, hp, wp, TEXT_STYLE, SCREEN, TAB } from '../../enums';
import { Button, Layout, VectorIcon } from '../../common';

const PaymentSuccessScreen = ({ route, navigation }) => {
  const { itemData, rentalDetails, paymentMethod } = route?.params || {};
  const { t } = useLanguage();

  const handleGoToReservations = () => {
    navigation.navigate(SCREEN.RESERVATIONS);
  };

  const handleGoHome = () => {
    navigation.navigate(TAB.BOTTOM, { screen: SCREEN.HOME });
  };

  return (
    <Layout style={styles.container}>
      <AppHeader
        title={t('paymentConfirmation')}
        leftComp={
          <VectorIcon
            size={hp(2.3)}
            name="arrowleft"
            type="AntDesign"
            color={COLORS.black}
            onPress={() => navigation.navigate(TAB.BOTTOM, { screen: SCREEN.HOME })}
          />
        }
      />

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {/* Success Icon */}
        <View style={styles.successIconContainer}>
          <View style={styles.successIcon}>
            <VectorIcon
              name="check"
              type="FontAwesome5"
              size={hp(4)}
              color={COLORS.white}
            />
          </View>
        </View>

        {/* Success Message */}
        <View style={styles.messageContainer}>
          <Text style={styles.successTitle}>{t('paymentSuccessful')}</Text>
          <Text style={styles.successSubtitle}>
            {t('reservationConfirmed')}
          </Text>
        </View>

        {/* Booking Details */}
        <View style={styles.detailsCard}>
          <Text style={styles.cardTitle}>{t('bookingDetails')}</Text>
          
          {/* Car Info */}
          <View style={styles.carSection}>
            <Text style={styles.carName}>{itemData?.name || itemData?.model}</Text>
            <Text style={styles.carDetails}>
              {itemData?.year} • {itemData?.transmission} • {itemData?.fuelType}
            </Text>
          </View>

          {/* Booking Info */}
          <View style={styles.infoRow}>
            <View style={styles.infoItem}>
              <VectorIcon
                name="calendar-alt"
                type="FontAwesome5"
                size={hp(2)}
                color={COLORS.primary}
              />
              <View style={styles.infoText}>
                <Text style={styles.infoLabel}>{t('rentalPeriod')}</Text>
                <Text style={styles.infoValue}>
                  {rentalDetails?.days} {rentalDetails?.days === 1 ? t('day') : t('days')}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.infoRow}>
            <View style={styles.infoItem}>
              <VectorIcon
                name="credit-card"
                type="FontAwesome5"
                size={hp(2)}
                color={COLORS.primary}
              />
              <View style={styles.infoText}>
                <Text style={styles.infoLabel}>{t('paymentMethod')}</Text>
                <Text style={styles.infoValue}>
                  {paymentMethod === 'card' ? t('creditDebitCard') : t('mobileMoney')}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.infoRow}>
            <View style={styles.infoItem}>
              <VectorIcon
                name="money-bill-wave"
                type="FontAwesome5"
                size={hp(2)}
                color={COLORS.primary}
              />
              <View style={styles.infoText}>
                <Text style={styles.infoLabel}>{t('totalPaid')}</Text>
                <Text style={styles.totalPaid}>
                  {rentalDetails?.total?.toFixed(0)} GNF
                </Text>
              </View>
            </View>
          </View>

          {/* Booking ID */}
          <View style={styles.bookingIdContainer}>
            <Text style={styles.bookingIdLabel}>{t('bookingId')}</Text>
            <View style={styles.bookingIdRow}>
              <Text style={styles.bookingId}>
                TRG{Date.now().toString().slice(-8)}
              </Text>
              <TouchableOpacity style={styles.copyButton}>
                <VectorIcon
                  name="copy"
                  type="FontAwesome5"
                  size={hp(1.8)}
                  color={COLORS.primary}
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Important Notes */}
        <View style={styles.notesCard}>
          <Text style={styles.notesTitle}>{t('importantNotes')}</Text>
          <View style={styles.noteItem}>
            <VectorIcon
              name="info-circle"
              type="FontAwesome5"
              size={hp(1.8)}
              color={COLORS.primary}
            />
            <Text style={styles.noteText}>
              {t('showBookingIdNote')}
            </Text>
          </View>
          <View style={styles.noteItem}>
            <VectorIcon
              name="clock"
              type="FontAwesome5"
              size={hp(1.8)}
              color={COLORS.primary}
            />
            <Text style={styles.noteText}>
              {t('arriveOnTimeNote')}
            </Text>
          </View>
          <View style={styles.noteItem}>
            <VectorIcon
              name="id-card"
              type="FontAwesome5"
              size={hp(1.8)}
              color={COLORS.primary}
            />
            <Text style={styles.noteText}>
              {t('bringIdNote')}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.footer}>
        <Button
          text={t('viewReservations')}
          onPress={handleGoToReservations}
          style={styles.secondaryButton}
          textStyle={styles.secondaryButtonText}
        />
        <Button
          text={t('backToHome')}
          onPress={handleGoHome}
          style={styles.primaryButton}
          textStyle={styles.primaryButtonText}
        />
      </View>
    </Layout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: wp(4),
    paddingBottom: hp(2),
  },

  // Success Section
  successIconContainer: {
    alignItems: 'center',
    marginTop: hp(3),
    marginBottom: hp(2),
  },
  successIcon: {
    width: hp(8),
    height: hp(8),
    borderRadius: hp(4),
    backgroundColor: COLORS.success,
    justifyContent: 'center',
    alignItems: 'center',
  },
  messageContainer: {
    alignItems: 'center',
    marginBottom: hp(3),
  },
  successTitle: {
    ...TEXT_STYLE.textSemiBold,
    fontSize: hp(2.5),
    color: COLORS.black,
    textAlign: 'center',
    marginBottom: hp(1),
  },
  successSubtitle: {
    ...TEXT_STYLE.textMedium,
    color: COLORS.grey,
    textAlign: 'center',
  },

  // Details Card
  detailsCard: {
    backgroundColor: COLORS.white,
    borderRadius: hp(2),
    padding: hp(2.5),
    marginBottom: hp(2),
    elevation: 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardTitle: {
    ...TEXT_STYLE.textSemiBold,
    fontSize: hp(2.2),
    color: COLORS.black,
    marginBottom: hp(2),
  },
  carSection: {
    marginBottom: hp(2),
    paddingBottom: hp(2),
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGrey,
  },
  carName: {
    ...TEXT_STYLE.textSemiBold,
    fontSize: hp(2),
    color: COLORS.black,
  },
  carDetails: {
    ...TEXT_STYLE.textMedium,
    color: COLORS.grey,
    marginTop: hp(0.5),
  },

  // Info Rows
  infoRow: {
    marginBottom: hp(2),
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoText: {
    marginLeft: wp(3),
    flex: 1,
  },
  infoLabel: {
    ...TEXT_STYLE.textMedium,
    color: COLORS.grey,
    fontSize: hp(1.6),
  },
  infoValue: {
    ...TEXT_STYLE.textSemiBold,
    color: COLORS.black,
    marginTop: hp(0.2),
  },
  totalPaid: {
    ...TEXT_STYLE.textSemiBold,
    color: COLORS.primary,
    fontSize: hp(2),
    marginTop: hp(0.2),
  },

  // Booking ID
  bookingIdContainer: {
    backgroundColor: COLORS.lightBackground,
    borderRadius: hp(1),
    padding: hp(1.5),
    marginTop: hp(1),
  },
  bookingIdLabel: {
    ...TEXT_STYLE.textMedium,
    color: COLORS.grey,
    fontSize: hp(1.6),
    marginBottom: hp(0.5),
  },
  bookingIdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bookingId: {
    ...TEXT_STYLE.textSemiBold,
    color: COLORS.black,
    fontSize: hp(2),
  },
  copyButton: {
    padding: hp(0.5),
  },

  // Notes Card
  notesCard: {
    backgroundColor: COLORS.white,
    borderRadius: hp(2),
    padding: hp(2.5),
    elevation: 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  notesTitle: {
    ...TEXT_STYLE.textSemiBold,
    fontSize: hp(2),
    color: COLORS.black,
    marginBottom: hp(2),
  },
  noteItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: hp(1.5),
  },
  noteText: {
    ...TEXT_STYLE.textMedium,
    color: COLORS.grey,
    marginLeft: wp(3),
    flex: 1,
    lineHeight: hp(2.5),
  },

  // Footer
  footer: {
    backgroundColor: COLORS.white,
    padding: hp(2),
    paddingBottom: hp(3),
    elevation: 8,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    flexDirection: 'row',
    gap: wp(3),
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: COLORS.lightGrey,
    borderRadius: hp(2),
    height: hp(6),
  },
  secondaryButtonText: {
    ...TEXT_STYLE.textSemiBold,
    color: COLORS.black,
  },
  primaryButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: hp(2),
    height: hp(6),
  },
  primaryButtonText: {
    ...TEXT_STYLE.textSemiBold,
    color: COLORS.white,
  },
});

export default PaymentSuccessScreen;

