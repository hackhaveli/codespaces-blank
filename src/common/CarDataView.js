import React, { useEffect, useState, useCallback } from 'react'
import { StyleSheet, View } from 'react-native'
import Label from './Label'
import Pressable from './Pressable'
import VectorIcon from './VectorIcon'
import OptimizedImage from '../components/OptimizedImage'
import { formatNumber, formatPrice } from '../helpers'
import { useAuth, useLanguage } from '../contexts'
import { useNavigation } from '@react-navigation/native'
import { addDocument, Delete, getCollectionDataDoubleWhere } from '../services'
import {
  hp,
  wp,
  commonStyles,
  TEXT_STYLE,
  COLORS,
  SCREEN,
  FIREBASE_COLLECTION,
} from '../enums'

const CarDataView = ({ item, ...props }) => {
  const { t } = useLanguage()
  const navigation = useNavigation()
  const { currentUser } = useAuth()
  const [savedOffer, setSavedOffer] = useState({})

  const fetchSaved = useCallback(async () => {
    if (!currentUser?.uid) return

    const saved = await getCollectionDataDoubleWhere(
      FIREBASE_COLLECTION.OFFERS,
      'userId',
      currentUser.uid,
      'listingId',
      item.documentId
    )
    setSavedOffer(saved?.[0] || {})
  }, [currentUser?.uid, item.documentId])

  useEffect(() => {
    fetchSaved()
  }, [fetchSaved])

  const checkUser = (callback) => {
    if (!currentUser?.uid) {
      navigation.navigate(SCREEN.LOGIN)
      return
    }
    callback && callback()
  }

  const handleSave = async () => {
    const formattedOffer = {
      listingId: item.documentId,
      userId: currentUser.uid,
      type: 'car',
    }
    await addDocument(FIREBASE_COLLECTION.OFFERS, formattedOffer)
    fetchSaved()
  }

  const handleUnsave = async () => {
    if (!savedOffer.documentId) return
    await Delete(FIREBASE_COLLECTION.OFFERS, savedOffer.documentId)
    fetchSaved()
  }

  const toggleSave = () => {
    savedOffer.documentId ? handleUnsave() : handleSave()
  }

  return (
    <Pressable
      style={styles.container}
      onPress={props?.onPress}
    >
      <View style={styles.justifyViewStyle}>
        <View style={styles.textContainer}>
          <Label style={styles.titleStyle} numberOfLines={1}>
            {item.name} - <Label style={styles.titleStyle}>{item.model}</Label>
          </Label>
          <Label style={styles.descStyle} numberOfLines={2}>
            {item.description}
          </Label>
          <Label style={styles.descStyle} numberOfLines={1}>
            {t(item.fuel)}
          </Label>
          <Label style={styles.descStyle} numberOfLines={1}>
            {item.year}
          </Label>
        </View>

        <View style={styles.imageWrapper}>
          {item.images?.[0] && (
            <OptimizedImage imageData={item.images[0]} style={styles.imageView} />
          )}
        </View>

        <View
          style={[
            styles.statusBadge,
            { backgroundColor: item.isRented ? COLORS.red : COLORS.green },
          ]}
        >
          <Label style={styles.badgeText}>
            {item.isRented ? t('rented') : t('available')}
          </Label>
        </View>
      </View>

      <View style={styles.horizontalView}>
        <View style={styles.priceBox}>
          <Label style={styles.textColor}>
            GNF {formatPrice(item.price)} /{t(item.rentDuration)}
          </Label>
        </View>

        <Pressable
          style={[styles.saveOutline, savedOffer.documentId && styles.saveFilled]}
          onPress={() => checkUser(toggleSave)}
        >
          <VectorIcon
            name={savedOffer.documentId ? 'bookmark' : 'bookmark-outline'}
            type="Ionicons"
            size={20}
            color={savedOffer.documentId ? COLORS.white : COLORS.primary}
          />
        </Pressable>
      </View>
    </Pressable>
  )
}

export default CarDataView

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: '4%',
    paddingVertical: hp(1),
    borderRadius: hp(1),
    ...commonStyles.shadow_3,
    backgroundColor: COLORS.white,
    marginVertical: hp(1),
  },
  justifyViewStyle: {
    ...commonStyles.justifyView,
  },
  textContainer: {
    width: '67%',
  },
  imageWrapper: {
    position: 'relative',
  },
  imageView: {
    height: hp(12),
    width: hp(12),
    borderRadius: hp(1.5),
  },
  statusBadge: {
    position: 'absolute',
    top: hp(0.5),
    right: hp(0.5),
    paddingHorizontal: wp(3),
    paddingTop: hp(0.6),
    paddingBottom: hp(0.35),
    borderRadius: hp(1),
  },
  badgeText: {
    color: COLORS.white,
    ...TEXT_STYLE.textExtraSmallBold,
  },
  titleStyle: {
    color: COLORS.primary,
    ...TEXT_STYLE.bigTextBold,
  },
  descStyle: {
    ...TEXT_STYLE.textMedium,
  },
  priceBox: {
    paddingHorizontal: '4%',
    paddingVertical: hp(0.8),
    borderRadius: hp(1),
    backgroundColor: COLORS.primary,
    alignSelf: 'flex-start',
    ...commonStyles.horizontalView,
    gap: wp(5),
  },
  textColor: {
    color: COLORS.white,
    ...TEXT_STYLE.textBold,
  },
  horizontalView: {
    ...commonStyles.horizontalView,
    gap: wp(3),
  },
  saveOutline: {
    padding: hp(0.8),
    borderRadius: hp(1),
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
  },
  saveFilled: {
    backgroundColor: COLORS.primary,
  },
})
