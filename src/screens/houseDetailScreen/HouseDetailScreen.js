import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Alert, StyleSheet, View, Share } from 'react-native';
import firestore from '@react-native-firebase/firestore';
import { useAuth, useLanguage } from '../../contexts';
import { addDocument, saveData } from '../../services';
import { getOwnerUnavailableDates, saveOwnerUnavailableDates } from '../../services/unavailableDatesService';
import { AppHeader, ImageSlider, Rating } from '../../components';
import UnavailableDatesCalendar from '../../components/UnavailableDatesCalendar';
import { formatNumber, openDialer, openWhatsApp } from '../../helpers';
import { translateHouseType } from '../../helpers/translationHelpers';
import {
  Button,
  Label,
  Layout,
  Pressable,
  Scrollable,
  VectorIcon,
} from '../../common';
import {
  COLORS,
  commonStyles,
  FIREBASE_COLLECTION,
  hp,
  SCREEN,
  TEXT_STYLE,
  wp,
} from '../../enums';

const HouseDetailScreen = ({ route, navigation }) => {
  const itemData = useMemo(() => route?.params?.item || {}, [route?.params?.item]);
  const { t } = useLanguage();
  const { currentUser } = useAuth();

  const [averageRating, setAverageRating] = useState(0);
  const [numberOfReviews, setNumberOfReviews] = useState(0);
  const [ownerUnavailableDates, setOwnerUnavailableDates] = useState([]);

  /** -------------------------
   * Fetch reviews from Firestore
   * ------------------------*/
  const fetchReviews = useCallback(async () => {
    try {
      const snapshot = await firestore()
        .collection(FIREBASE_COLLECTION.REVIEWS)
        .where('postId', '==', itemData.documentId)
        .get();

      const totalReviews = snapshot.size;
      if (totalReviews === 0) {
        setAverageRating(0);
        setNumberOfReviews(0);
        return;
      }

      let ratingSum = 0;
      snapshot.forEach(doc => {
        ratingSum += doc.data()?.rating || 0;
      });

      setAverageRating(ratingSum / totalReviews);
      setNumberOfReviews(totalReviews);
    } catch (error) {
      console.error('Error fetching reviews:', error);
    }
  }, [itemData?.documentId]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const isOwner = useMemo(() => itemData?.userId === currentUser?.uid, [itemData?.userId, currentUser?.uid])
  // More robust ownership check (fallbacks for different field names)
  const computedIsOwner = useMemo(() => {
    const ownerId = itemData?.userId || itemData?.ownerId || itemData?.uid;
    if (!ownerId || !currentUser?.uid) return false;
    try {
      return ownerId.toString() === currentUser.uid.toString();
    } catch {
      return ownerId === currentUser?.uid;
    }
  }, [itemData?.userId, itemData?.ownerId, itemData?.uid, currentUser?.uid]);
  useEffect(() => {
    const loadOwnerDates = async () => {
      if (!isOwner || !itemData?.documentId) return;
      const dates = await getOwnerUnavailableDates(FIREBASE_COLLECTION.HOUSES, itemData.documentId);
      setOwnerUnavailableDates(dates);
    };
    loadOwnerDates();
  }, [isOwner, itemData?.documentId]);

  const handleOwnerDatesChange = useCallback(async (dates) => {
    setOwnerUnavailableDates(dates);
    if (computedIsOwner && itemData?.documentId) {
      await saveOwnerUnavailableDates(FIREBASE_COLLECTION.HOUSES, itemData.documentId, dates);
    }
  }, [computedIsOwner, itemData?.documentId]);

  /** -------------------------
   * Log user interactions (call/whatsapp)
   * ------------------------*/
  const logInteraction = useCallback(
    async type => {
      try {
        const field = type === 'call' ? 'callClicks' : 'whatsappClicks';

        await saveData(FIREBASE_COLLECTION.HOUSES, itemData.documentId, {
          [field]: firestore.FieldValue.increment(1),
        });

        await addDocument(FIREBASE_COLLECTION.INTERACTION_LOGS, {
          postId: itemData.documentId,
          userId: currentUser?.uid,
          type,
          productType: 'house',
        });
      } catch (error) {
        console.error(`Error logging ${type} interaction:`, error);
      }
    },
    [currentUser?.uid, itemData?.documentId]
  );

  /** -------------------------
   * User check helper
   * ------------------------*/
  const checkUser = useCallback(() => {
    if (!currentUser?.uid) {
      navigation.navigate(SCREEN.LOGIN);
      return false;
    }
    return true;
  }, [currentUser?.uid, navigation]);

  /** -------------------------
   * Contact actions
   * ------------------------*/
  const handleWhatsapp = useCallback(() => {
    if (!checkUser()) return;
    openWhatsApp(itemData.whatsapp);
    logInteraction('whatsapp');
  }, [checkUser, itemData?.whatsapp, logInteraction]);

  const handleCalls = useCallback(() => {
    if (!checkUser()) return;
    openDialer(itemData.contactNumber);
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
      listingType: 'house',
    });
  }, [checkUser, itemData]);

  const handleShare = useCallback(async () => {
    try {
      const shareUrl = `https://yourdomain.com/share-landing.html?type=house&id=${itemData?.documentId || itemData?.id}`;
      
      // Create beautiful, professional share message
      const shareMessage = `🏠✨ FIND YOUR DREAM HOME ✨🏠

🔥 ${itemData?.name || itemData?.houseType}
💰 Only ${itemData?.price?.toLocaleString()} GNF per day
📍 Located in ${itemData?.location}

🏆 PROPERTY FEATURES:
🏘️ ${itemData?.bedroom || 0} Bedrooms
🚿 ${itemData?.bathroom || 0} Bathrooms
🍳 ${itemData?.kitchen || 0} Kitchen
${itemData?.rentDuration === 'forSale' ? '🏷️ FOR SALE' : '🏠 FOR RENT'}

💎 BOOK NOW ON TREGO 💎
The #1 Property Rental Platform in Guinea!

📱 Download Trego App:
${shareUrl}

#TregoApp #PropertyRental #Guinea #Home #RealEstate`;
      
      const shareOptions = {
        message: shareMessage,
        url: shareUrl,
        title: `🏠 ${itemData?.name || itemData?.houseType} - Trego Property Rental`,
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

  /** -------------------------
   * UI Rendering
   * ------------------------*/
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
          {/* Image Slider with Status Badge */}
          <View>
            <ImageSlider images={itemData.images} />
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
            <Label style={styles.titleText}>{translateHouseType(itemData.houseType, t) || t('noTitle')}</Label>
            <Pressable
              style={styles.ratingRow}
              onPress={() => navigation.navigate(SCREEN.REVIEWS, { documentId: itemData.documentId })}
            >
              <Rating value={averageRating} disabled />
              <Label style={styles.ratingLabel}>({numberOfReviews})</Label>
            </Pressable>
          </View>

          {/* Location row with Share Button */}
          {itemData?.location && (
            <View style={styles.locationWrapper}>
              <VectorIcon
                size={hp(2.1)}
                name="location"
                type="Entypo"
                color={COLORS.primary}
              />
              <Label style={styles.locationText}>{itemData.location}</Label>
              <Pressable style={styles.shareIconButton} onPress={handleShare}>
                <VectorIcon name="external-link" type="Feather" size={hp(2.5)} color={COLORS.white} />
                <Label style={styles.shareButtonText}>{t('share')}</Label>
              </Pressable>
            </View>
          )}

          {/* Description bullets (key features) */}
          <Label style={styles.sectionHeading}>{t('description')}</Label>
          <View style={{ marginBottom: hp(1) }}>
            {[
              itemData?.bedroom >= 1 && `${itemData.bedroom} ${t('bedRooms')}`,
              itemData?.bathroom >= 1 && `${itemData.bathroom} ${t('bathRooms')}`,
              itemData?.kitchen >= 1 && `${itemData.kitchen} ${t('kitchen')}`,
              itemData?.terrace && `2 ${t('terraces') || 'Terraces'}`,
              itemData?.swimmingPool && t('swimmingPool'),
              itemData?.garden && t('garden'),
            ].filter(Boolean).map((text, idx) => (
              <View key={idx} style={styles.bulletRow}>
                <View style={styles.bulletDot} />
                <Label style={styles.bulletText}>{text}</Label>
              </View>
            ))}
          </View>

          {/* Description */}
          <Label style={styles.descriptionText}>{itemData.description}</Label>

          {/* Owner availability management - visible only to owner */}
          {computedIsOwner && (
            <View style={{ marginTop: hp(1) }}>
              <Label style={{ ...TEXT_STYLE.bigTextBold, color: COLORS.black }}>{t('manageAvailability')}</Label>
              <UnavailableDatesCalendar
                initialDates={ownerUnavailableDates}
                onDatesChange={handleOwnerDatesChange}
                readOnly={false}
                style={{ marginHorizontal: wp(4) }}
              />
            </View>
          )}

          {/* Price pill removed here; shown in footer instead */}
        </View>
      </Scrollable>

      {/* Footer Buttons - previous layout */}
      <View style={styles.buttonContainer}>
        <Button
          text={t('sellerProfile')}
          style={styles.buttonStyle}
          textStyle={styles.buttonText}
          onPress={() =>
            navigation.navigate(SCREEN.SELLER_PROFILE, { sellerId: itemData.userId })
          }
        />

        {itemData?.userId !== currentUser?.uid && (
          <Button
            text={itemData.rentDuration !== 'forSale' ? t('reserve') : t('buy')}
            style={styles.buttonStyle}
            textStyle={styles.buttonText}
            onPress={handleOrder}
          />
        )}
      </View>
    </Layout>
  );
};

export default React.memo(HouseDetailScreen);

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
  detailCard: undefined,
  backButton: {
    backgroundColor: 'rgba(0,0,0,1)', // solid black
    borderRadius: hp(2),
    padding: hp(0.8),
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleText: { ...TEXT_STYLE.bigTextBold, color: COLORS.black, flexShrink: 1, flexWrap: 'wrap' },
  nameStyle: { ...commonStyles.justifyView, marginTop: hp(2), alignItems: 'flex-start', rowGap: hp(0.5) },

  locationWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: hp(0.5),
    marginBottom: hp(1),
  },
  locationText: {
    ...TEXT_STYLE.bigText,
    color: COLORS.primary,
    marginLeft: wp(2), // 👈 consistent gap from icon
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

  horizontalDetailView: { ...commonStyles.horizontalView, gap: wp(2), marginVertical: hp(0.5) },
  bedText: { ...TEXT_STYLE.bigTextBold, color: COLORS.black, fontSize: 17 },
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
  buttonContainer: { ...commonStyles.justifyView, paddingHorizontal: '5%', columnGap: wp(2) },
  buttonStyle: { height: hp(5.7), marginVertical: hp(2), paddingHorizontal: '6%' },
  buttonText: { ...TEXT_STYLE.bigTextSemiBold, fontSize: 12 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: wp(2), marginVertical: hp(0.5), alignSelf: 'flex-start' },
  ratingLabel: { ...TEXT_STYLE.bigTextBold, color: COLORS.primary, marginBottom: -4 },
  sectionHeading: { ...TEXT_STYLE.bigTextBold, color: COLORS.black, marginTop: hp(1) },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: wp(2), marginVertical: hp(0.3) },
  bulletDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.primary, marginTop: hp(0.7) },
  bulletText: { ...TEXT_STYLE.bigText, color: COLORS.black, flex: 1 },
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
});
