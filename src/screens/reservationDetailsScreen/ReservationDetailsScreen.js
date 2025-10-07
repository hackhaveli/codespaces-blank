import React from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { Layout, Label, VectorIcon } from '../../common';
import { AppHeader } from '../../components';
import { useLanguage } from '../../contexts';
import {
  COLORS,
  TEXT_STYLE,
  hp,
  wp,
} from '../../enums';
import FastImage from 'react-native-fast-image';

const ReservationDetailsScreen = ({ route, navigation }) => {
  const { reservation, listingType } = route.params || {};
  const { t } = useLanguage();

  const startDate = reservation?.startDate?.toDate?.() || new Date(reservation?.startDate);
  const endDate = reservation?.endDate?.toDate?.() || new Date(reservation?.endDate);
  
  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Calculate number of days
  const timeDiff = endDate.getTime() - startDate.getTime();
  const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));

  // Extract image URL
  const getImageSource = (listing) => {
    if (!listing?.images?.[0]) return null;
    
    const firstImage = listing.images[0];
    if (typeof firstImage === 'string') return firstImage;
    if (typeof firstImage === 'object') {
      return firstImage.uri || firstImage.url || firstImage.fullUrl || null;
    }
    return null;
  };

  const imageSource = getImageSource(reservation?.listing);

  return (
    <Layout>
      <AppHeader 
        title={t('reservationDetails')} 
        onBack={() => navigation.goBack()} 
      />
      
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={['#0f0055', '#4b3cff', '#b4c3ff']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.detailsCard}
        >
          {/* Property Image */}
          <View style={styles.imageContainer}>
            {imageSource ? (
              <FastImage
                source={{ uri: imageSource }}
                style={styles.propertyImage}
                resizeMode={FastImage.resizeMode.cover}
              />
            ) : (
              <View style={[styles.propertyImage, styles.placeholderImage]}>
                <VectorIcon 
                  name={listingType === 'house' ? 'home' : 'car'} 
                  type={listingType === 'house' ? 'Entypo' : 'FontAwesome'} 
                  size={hp(6)} 
                  color="rgba(255,255,255,0.5)" 
                />
              </View>
            )}
          </View>

          {/* Property Details */}
          <View style={styles.detailsContainer}>
            <Label style={styles.propertyName}>
              {reservation?.listing?.name || `${t(listingType)} ${t('reservation')}`}
            </Label>
            
            <View style={styles.infoRow}>
              <VectorIcon name="map-pin" type="Feather" size={hp(1.8)} color={COLORS.white} />
              <Label style={styles.locationText}>
                {reservation?.listing?.location || reservation?.listing?.address || t('notSpecified')}
              </Label>
            </View>

            <View style={styles.infoRow}>
              <VectorIcon name="calendar" type="Feather" size={hp(1.8)} color={COLORS.white} />
              <Label style={styles.dateText}>
                {formatDate(startDate)} - {formatDate(endDate)}
              </Label>
            </View>

            <View style={styles.infoRow}>
              <VectorIcon name="clock" type="Feather" size={hp(1.8)} color={COLORS.white} />
              <Label style={styles.daysText}>
                {daysDiff} {daysDiff === 1 ? t('day') : t('days')}
              </Label>
            </View>

            <View style={styles.priceSection}>
              <Label style={styles.totalLabel}>{t('totalAmount')}</Label>
              <Label style={styles.priceText}>
                {reservation?.totalPrice?.toLocaleString() || '0'} GNF
              </Label>
            </View>

            {/* Status Badge */}
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(reservation?.status) }]}>
              <Label style={styles.statusText}>{t(reservation?.status || 'pending')}</Label>
            </View>
          </View>
        </LinearGradient>

        {/* Additional Details Section */}
        <View style={styles.additionalDetails}>
          <Label style={styles.sectionTitle}>{t('propertyDetails')}</Label>
          
          {reservation?.listing?.description && (
            <View style={styles.detailItem}>
              <Label style={styles.detailLabel}>{t('description')}:</Label>
              <Label style={styles.detailValue}>{reservation.listing.description}</Label>
            </View>
          )}

          {reservation?.listing?.capacity && (
            <View style={styles.detailItem}>
              <Label style={styles.detailLabel}>{t('capacity')}:</Label>
              <Label style={styles.detailValue}>{reservation.listing.capacity} {t('people')}</Label>
            </View>
          )}

          {reservation?.listing?.rooms && (
            <View style={styles.detailItem}>
              <Label style={styles.detailLabel}>{t('rooms')}:</Label>
              <Label style={styles.detailValue}>{reservation.listing.rooms}</Label>
            </View>
          )}

          {reservation?.listing?.perDay && (
            <View style={styles.detailItem}>
              <Label style={styles.detailLabel}>{t('pricePerDay')}:</Label>
              <Label style={styles.detailValue}>{reservation.listing.perDay?.toLocaleString()} GNF</Label>
            </View>
          )}

          {reservation?.note && (
            <View style={styles.detailItem}>
              <Label style={styles.detailLabel}>{t('note')}:</Label>
              <Label style={styles.detailValue}>{reservation.note}</Label>
            </View>
          )}
        </View>
      </ScrollView>
    </Layout>
  );
};

// Helper function for status colors
const getStatusColor = (status) => {
  switch (status) {
    case 'confirmed':
      return COLORS.green;
    case 'pending':
      return COLORS.orange;
    case 'cancelled_by_user':
    case 'cancelled_by_owner':
      return COLORS.red;
    case 'completed':
      return COLORS.blue;
    default:
      return COLORS.gray;
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  detailsCard: {
    margin: wp(4),
    borderRadius: wp(4),
    overflow: 'hidden',
  },
  imageContainer: {
    height: hp(25),
    width: '100%',
  },
  propertyImage: {
    width: '100%',
    height: '100%',
    borderTopLeftRadius: wp(4),
    borderTopRightRadius: wp(4),
  },
  placeholderImage: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  detailsContainer: {
    padding: wp(4),
  },
  propertyName: {
    ...TEXT_STYLE.bigTextBold,
    fontSize: 20,
    color: COLORS.white,
    marginBottom: hp(1),
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(0.8),
  },
  locationText: {
    ...TEXT_STYLE.text,
    fontSize: 14,
    color: COLORS.white,
    marginLeft: wp(2),
    opacity: 0.9,
  },
  dateText: {
    ...TEXT_STYLE.textMedium,
    fontSize: 14,
    color: COLORS.white,
    marginLeft: wp(2),
  },
  daysText: {
    ...TEXT_STYLE.text,
    fontSize: 14,
    color: COLORS.white,
    marginLeft: wp(2),
    opacity: 0.9,
  },
  priceSection: {
    marginTop: hp(2),
    marginBottom: hp(1),
  },
  totalLabel: {
    ...TEXT_STYLE.text,
    fontSize: 14,
    color: COLORS.white,
    opacity: 0.8,
  },
  priceText: {
    ...TEXT_STYLE.bigTextBold,
    fontSize: 24,
    color: COLORS.white,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.8),
    borderRadius: wp(2),
    marginTop: hp(1),
  },
  statusText: {
    ...TEXT_STYLE.textMedium,
    fontSize: 12,
    color: COLORS.white,
  },
  additionalDetails: {
    margin: wp(4),
    backgroundColor: COLORS.lightGray,
    borderRadius: wp(3),
    padding: wp(4),
  },
  sectionTitle: {
    ...TEXT_STYLE.bigTextMedium,
    fontSize: 18,
    color: COLORS.black,
    marginBottom: hp(2),
  },
  detailItem: {
    marginBottom: hp(1.5),
  },
  detailLabel: {
    ...TEXT_STYLE.textMedium,
    fontSize: 14,
    color: COLORS.darkGray,
    marginBottom: hp(0.3),
  },
  detailValue: {
    ...TEXT_STYLE.text,
    fontSize: 14,
    color: COLORS.black,
  },
});

export default ReservationDetailsScreen;
