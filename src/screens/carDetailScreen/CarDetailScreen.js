import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { StyleSheet, View, Share, Alert } from 'react-native';
import firestore from '@react-native-firebase/firestore';
import { AppHeader, ImageSlider, Rating } from '../../components';
import UnavailableDatesCalendar from '../../components/UnavailableDatesCalendar';
import { Button, Label, Layout, Pressable, Scrollable, VectorIcon } from '../../common';
import { useAuth, useLanguage } from '../../contexts';
import { addDocument, saveData } from '../../services';
import { getOwnerUnavailableDates, saveOwnerUnavailableDates } from '../../services/unavailableDatesService';
import { formatNumber, openDialer, openWhatsApp } from '../../helpers';
import {
  COLORS,
  commonStyles,
  FIREBASE_COLLECTION,
  hp,
  SCREEN,
  TEXT_STYLE,
  wp,
} from '../../enums';

const CarDetailScreen = ({ navigation, route }) => {
  const itemData = route?.params?.item || {};
  const { t } = useLanguage();
  const { currentUser } = useAuth();

  const [averageRating, setAverageRating] = useState(0);
  const [numberOfReviews, setNumberOfReviews] = useState(0);
  const [ownerUnavailableDates, setOwnerUnavailableDates] = useState([]);

  /** Memoized User Check (robust like house screen) */
  const isOwner = useMemo(() => {
    const ownerId = itemData?.userId || itemData?.ownerId || itemData?.uid;
    if (!ownerId || !currentUser?.uid) return false;
    try {
      return ownerId.toString() === currentUser.uid.toString();
    } catch {
      return ownerId === currentUser?.uid;
    }
  }, [itemData?.userId, itemData?.ownerId, itemData?.uid, currentUser?.uid]);

  /** Fetch Reviews on Mount */
  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const snapshot = await firestore()
          .collection(FIREBASE_COLLECTION.REVIEWS)
          .where('postId', '==', itemData?.documentId)
          .get();

        const totalReviews = snapshot.size;
        let ratingSum = 0;

        snapshot.forEach(doc => {
          ratingSum += doc.data().rating || 0;
        });

        setAverageRating(totalReviews > 0 ? ratingSum / totalReviews : 0);
        setNumberOfReviews(totalReviews);
      } catch (error) {
        console.error('Error fetching reviews:', error);
      }
    };
    fetchReviews();
  }, [itemData?.documentId]);

  /** Owner unavailable dates (load & save) */
  useEffect(() => {
    const loadOwnerDates = async () => {
      if (!isOwner || !itemData?.documentId) return;
      const dates = await getOwnerUnavailableDates(FIREBASE_COLLECTION.CARS, itemData.documentId);
      setOwnerUnavailableDates(dates);
    };
    loadOwnerDates();
  }, [isOwner, itemData?.documentId]);

  const handleOwnerDatesChange = useCallback(async (dates) => {
    setOwnerUnavailableDates(dates);
    if (isOwner && itemData?.documentId) {
      await saveOwnerUnavailableDates(FIREBASE_COLLECTION.CARS, itemData.documentId, dates);
    }
  }, [isOwner, itemData?.documentId]);

  /** Common User Check */
  const checkUser = useCallback(() => {
    if (!currentUser?.uid) {
      navigation.navigate(SCREEN.LOGIN);
      return false;
    }
    return true;
  }, [currentUser?.uid, navigation]);

  /** Log Interaction */
  const logInteraction = useCallback(
    async type => {
      try {
        const field = type === 'call' ? 'callClicks' : 'whatsappClicks';
        await saveData(FIREBASE_COLLECTION.CARS, itemData?.documentId, {
          [field]: firestore.FieldValue.increment(1),
        });

        await addDocument(FIREBASE_COLLECTION.INTERACTION_LOGS, {
          postId: itemData?.documentId,
          userId: currentUser?.uid,
          type,
          productType: 'car',
        });
      } catch (error) {
        console.error(`Error logging ${type} interaction:`, error);
      }
    },
    [itemData?.documentId, currentUser?.uid]
  );

  /** Handlers */
  const handleWhatsapp = useCallback(() => {
    if (!checkUser()) return;
    openWhatsApp(itemData?.whatsapp);
    logInteraction('whatsapp');
  }, [checkUser, itemData?.whatsapp, logInteraction]);

  const handleCalls = useCallback(() => {
    if (!checkUser()) return;
    openDialer(itemData?.contactNumber);
    logInteraction('call');
  }, [checkUser, itemData?.contactNumber, logInteraction]);

  // Contact removed per requirements

  const handleOrder = useCallback(() => {
    if (!checkUser()) return;
    navigation.navigate('ReservationScreen', {
      id: itemData.documentId || itemData.id,
      ownerId: itemData.userId,
      dailyRate: Number(itemData.price) || 0,
      image: itemData.images?.[0] || '',
      title: itemData.title || itemData.name || '',
      listingType: 'car',
    });
  }, [checkUser, itemData]);

  const handleShare = useCallback(async () => {
    try {
      const shareUrl = `https://yourdomain.com/share-landing.html?type=car&id=${itemData?.documentId || itemData?.id}`;
      
      // Create beautiful, professional share message
      const shareMessage = `🚗✨ DISCOVER YOUR PERFECT RIDE ✨🚗

🔥 ${itemData?.name || itemData?.model}
💰 Only ${itemData?.price?.toLocaleString()} GNF per day
📍 Located in ${itemData?.location}

🏆 FEATURES:
${itemData?.transmission ? `• ${itemData.transmission} Transmission` : ''}
${itemData?.fuel ? `• ${itemData.fuel} Engine` : ''}
${itemData?.airConditioner ? '• Air Conditioning' : ''}
${itemData?.mileage ? `• ${itemData.mileage} km` : ''}

💎 BOOK NOW ON TREGO 💎
The #1 Car Rental Platform in Guinea!

📱 Download Trego App:
${shareUrl}

#TregoApp #CarRental #Guinea #Travel #Luxury`;
      
      const shareOptions = {
        message: shareMessage,
        url: shareUrl,
        title: `🚗 ${itemData?.name || itemData?.model} - Trego Car Rental`,
      };

      // Add image if available
      if (itemData?.images && itemData.images.length > 0) {
        const firstImage = itemData.images[0];
        if (firstImage?.fullUrl) {
          shareOptions.url = firstImage.fullUrl;
        } else if (firstImage?.lowUrl) {
          shareOptions.url = firstImage.lowUrl;
        }
      }
      
      await Share.share(shareOptions);
    } catch (error) {
      console.error('Error sharing:', error);
      Alert.alert('Error', 'Failed to share. Please try again.');
    }
  }, [itemData, t]);


  const handleReserve = useCallback(() => {
    if (!checkUser()) return;
    navigation.navigate('ReservationScreen', {
      id: itemData.documentId,
      ownerId: itemData.userId,
      dailyRate: Number(itemData.price) || 0,
      image: itemData.images?.[0] || '',
      title: itemData.title || itemData.name || '',
      listingType: 'car',
    });
  }, [checkUser, navigation, itemData]);

  const onReview = useCallback(() => {
    navigation.navigate(SCREEN.REVIEWS, { documentId: itemData?.documentId });
  }, [navigation, itemData?.documentId]);

  /** Render */
  return (
    <Layout style={styles.container}>
      <AppHeader
        title={t('detail')}
        leftComp={
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
            <VectorIcon
              size={hp(2.3)}
              name="arrowleft"
              type="AntDesign"
              color={COLORS.white}
            />
          </Pressable>
        }
      />

      <Scrollable>
        <View style={styles.detailContainer}>
        <View style={styles.detailCard}>
          {/* Image Full Width */}
          <View style={styles.imageContainer}>
            <ImageSlider images={itemData?.images} showOneImage />
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: COLORS.green },
              ]}
            >
              <Label style={styles.badgeText}>
                {t('available')}
              </Label>
            </View>
          </View>

          {/* Title + rating */}
          <View style={styles.nameStyle}>
            <Label style={styles.titleText}>
              {itemData?.name || itemData?.model || t('noTitle')}
            </Label>
            <Pressable style={styles.ratingRow} onPress={onReview}>
              <Rating value={averageRating} disabled />
              <Label style={styles.ratingLabel}>({numberOfReviews})</Label>
            </Pressable>
          </View>

          {/* Location with Share Button */}
          {itemData?.location && (
            <View style={styles.locationWrapper}>
              <VectorIcon size={hp(2.1)} name="location" type="Entypo" color={COLORS.primary} />
              <Label style={styles.locationText}>{itemData?.location}</Label>
              <Pressable style={styles.shareIconButton} onPress={handleShare}>
                <VectorIcon name="external-link" type="Feather" size={hp(2.5)} color={COLORS.white} />
                <Label style={styles.shareButtonText}>{t('share')}</Label>
              </Pressable>
            </View>
          )}

          {/* Key Features heading */}
          {/* Details */}
          {[
            { icon: 'car-shift-pattern', type: 'MaterialCommunityIcons', text: t(itemData?.transmission) },
            { icon: 'air-conditioner', type: 'MaterialCommunityIcons', text: t(itemData?.airConditioner) },
            { icon: 'car-sport', type: 'Ionicons', text: itemData?.model },
            { icon: 'car-brake-fluid-level', type: 'MaterialCommunityIcons', text: t(itemData?.fuel) },
          ].map((detail, idx) => (
            <View key={idx} style={styles.detailRow}>
              <VectorIcon size={hp(2.1)} name={detail.icon} type={detail.type} color={COLORS.primary} />
              <Label style={styles.detailText}>{detail.text}</Label>
            </View>
          ))}

          {/* Description */}
          <Label style={styles.descriptionText}>{itemData?.description}</Label>

          {/* Owner availability management */}
          {isOwner && (
            <View style={{ marginTop: hp(1) }}>
              <Label style={{ ...TEXT_STYLE.bigTextBold, color: COLORS.black }}>{t('manageAvailability')}</Label>
              <UnavailableDatesCalendar
                initialDates={ownerUnavailableDates}
                onDatesChange={handleOwnerDatesChange}
                style={{ marginHorizontal: wp(4) }}
              />
            </View>
          )}

          {/* Price pill removed here; shown in footer instead */}
        </View>
        </View>
      </Scrollable>

      {/* Footer Buttons - previous layout */}
      <View style={styles.buttonContainer}>
        <Button
          text={t('sellerProfile')}
          style={styles.buttonStyle}
          textStyle={styles.buttonText}
          onPress={() => navigation.navigate(SCREEN.SELLER_PROFILE, { sellerId: itemData?.userId })}
          color={COLORS.primary}
        />

        {!isOwner && (
          <Button
            text={t('reserve')}
            style={styles.buttonStyle}
            textStyle={[styles.buttonText, { color: COLORS.white }]}
            onPress={handleOrder}
            color={COLORS.primary}
          />
        )}

        {/* Temporary payment button removed */}
      </View>
    </Layout>
  );
};

export default React.memo(CarDetailScreen);

/** -------------------------
 * Styles
 * ------------------------*/
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  detailContainer: {
    marginTop: hp(0.5),
    marginBottom: hp(2),
    borderRadius: hp(2),
    paddingVertical: hp(2),
    marginHorizontal: '5%',
    paddingHorizontal: '5%',
    ...commonStyles.shadow_10,
    backgroundColor: COLORS.white,
  },
  backButton: {
    backgroundColor: 'rgba(0,0,0,1)',
    borderRadius: hp(2),
    padding: hp(0.8),
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageContainer: {
    width: '100%',
    height: hp(35),
    borderRadius: hp(1),
    overflow: 'hidden',
    marginBottom: hp(1),
  },
  titleText: { ...TEXT_STYLE.bigTextBold, color: COLORS.black, flexShrink: 1, flexWrap: 'wrap' },
  nameStyle: { ...commonStyles.justifyView, marginTop: hp(-6) },
  locationWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: hp(0.5),
    marginBottom: hp(1),
  },
  locationText: {
    ...TEXT_STYLE.bigTextBold,
    color: COLORS.primary,
    paddingLeft: wp(2),
    flex: 1,
  },
  shareIconButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(3),
    paddingVertical: wp(2),
    borderRadius: hp(2),
    backgroundColor: COLORS.primary,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    gap: wp(1.5),
  },
  shareButtonText: {
    ...TEXT_STYLE.textSmallBold,
    color: COLORS.white,
    fontSize: 12,
  },
  detailRow: { ...commonStyles.horizontalView, gap: wp(2), marginVertical: hp(0.5) },
  detailText: { ...TEXT_STYLE.bigTextBold, color: COLORS.black },
  descriptionText: { ...TEXT_STYLE.bigText, marginTop: hp(0.5), color: COLORS.black, lineHeight: 20, flexWrap: 'wrap' },
  priceText: { color: COLORS.white, ...TEXT_STYLE.bigTextBold },
  priceContainer: {
    paddingHorizontal: wp(1.5),
    paddingVertical: hp(1),
    borderRadius: hp(1),
    backgroundColor: COLORS.primary,
    alignSelf: 'flex-start',
    marginTop: hp(0.7),
  },
  buttonStyle: {
    flex: 1,
    height: hp(5.7),
    marginHorizontal: wp(1),
    borderRadius: hp(1),
  },
  reserveBtn: { height: hp(5.7), marginLeft: wp(2), borderRadius: hp(1), paddingHorizontal: wp(6) },
  buttonText: { ...TEXT_STYLE.bigTextSemiBold, fontSize: 12, color: COLORS.white },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: wp(2), marginVertical: hp(0.5), alignSelf: 'flex-start' },
  ratingLabel: { ...TEXT_STYLE.bigTextBold, color: COLORS.primary, marginBottom: -4 },
  sectionHeading: { ...TEXT_STYLE.bigTextBold, color: COLORS.black, marginTop: hp(1), marginBottom: hp(0.5) },
  featureGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: wp(2) },
  featureChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primary, paddingHorizontal: wp(2.5), paddingVertical: hp(0.7), borderRadius: hp(1), gap: wp(1) },
  featureText: { ...TEXT_STYLE.textSmallBold, color: COLORS.white },
  statusBadge: {
    position: 'absolute',
    top: hp(1),
    right: hp(1),
    paddingHorizontal: wp(3),
    paddingTop: hp(0.6),
    paddingBottom: hp(0.35),
    borderRadius: hp(1),
  },
  badgeText: { color: COLORS.white, ...TEXT_STYLE.textExtraSmallBold },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: hp(1),
    paddingHorizontal: wp(5),
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
  },
});
