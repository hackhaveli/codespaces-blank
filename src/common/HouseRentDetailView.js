import { StyleSheet, View } from 'react-native'
import React, { useEffect, useState } from 'react'
import Image from './Image'
import Label from './Label'
import Pressable from './Pressable'
import VectorIcon from './VectorIcon'
import { formatNumber, formatPrice } from '../helpers'
import { useAuth, useLanguage } from '../contexts'
import { useNavigation } from '@react-navigation/native'
import { addDocument, Delete, getCollectionDataDoubleWhere } from '../services'
import { COLORS, commonStyles, FIREBASE_COLLECTION, hp, SCREEN, TEXT_STYLE, wp } from '../enums'
import { ImageSlider } from '../components'
// import OptimizedImage from '../components/OptimizedImage'

const HouseRentDetailView = ({ item, ...props }) => {
    const navigation = useNavigation()
    const { t } = useLanguage()
    const { currentUser } = useAuth()
    const [savedOffer, setSavedOffer] = useState({})

    useEffect(() => {
        if (currentUser?.uid) {
            fetchSaved()
        }
    }, [currentUser?.uid])

    const fetchSaved = async () => {
        const saved = await getCollectionDataDoubleWhere(
            FIREBASE_COLLECTION.OFFERS,
            'userId',
            currentUser?.uid,
            'listingId',
            item?.documentId
        )
        setSavedOffer(saved?.[0] || {})
    }

    const checkUser = (callback) => {
        if (!currentUser?.uid) {
            navigation.navigate(SCREEN.LOGIN)
        } else {
            callback && callback()
        }
    }

    const toggleSave = () => {
        if (savedOffer?.documentId) {
            handleUnsave()
        } else {
            handleSave()
        }
    }

    const handleSave = async () => {
        const formattedOffer = {
            listingId: item.documentId,
            userId: currentUser?.uid,
            type: 'house',
        }

        await addDocument(FIREBASE_COLLECTION.OFFERS, formattedOffer)
        fetchSaved()
    }

    const handleUnsave = async () => {
        if (savedOffer?.documentId) {
            await Delete(FIREBASE_COLLECTION.OFFERS, savedOffer?.documentId)
            fetchSaved()
        }
    }

    return (
        <View style={[styles.container, props.style]}>

            <Pressable onPress={props?.onPress}   >
                <View style={styles.imageWrapper}>
                    <Pressable style={styles.saveIcon} onPress={() => checkUser(toggleSave)}>
                        <VectorIcon
                            name={savedOffer?.documentId ? 'bookmark' : 'bookmark-outline'}
                            type="Ionicons"
                            size={20}
                            color={COLORS.primary}
                        />
                    </Pressable>
                    <ImageSlider images={item?.images} />
                    {/* <OptimizedImage
                        imageData={
                            typeof item?.images?.[0] === 'string'
                                ? { fullUrl: item.images[0], lowResUrl: item.images[0] }
                                : item?.images?.[0]
                        }
                        style={styles.imageView}
                    /> */}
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

                <View style={styles.justifyView}>
                    <Label style={styles.nameText}>{t(item?.houseType)}</Label>
                </View>
                <Label>{item?.location}</Label>
                <Label style={styles.priceText}>
                    GNF {formatPrice(item?.price)}
                    <Label>{' / '}{t(item?.rentDuration)}</Label>
                </Label>
            </Pressable>
        </View>
    )
}

export default HouseRentDetailView

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: hp(2),
        paddingVertical: hp(2),
        backgroundColor: COLORS.white,
        ...commonStyles.shadow_3,
        borderRadius: hp(1),
        marginVertical: hp(1),
    },
    imageWrapper: {
        position: 'relative',
    },
    imageView: {
        height: hp(23),
        width: '100%',
        borderRadius: hp(2),
    },
    statusBadge: {
        position: 'absolute',
        top: hp(1),
        right: hp(1),
        paddingHorizontal: wp(3),
        paddingTop: hp(0.6),
        paddingBottom: hp(0.35),
        borderRadius: hp(1),
        backgroundColor: COLORS.green,
    },
    badgeText: {
        color: COLORS.white,
        ...TEXT_STYLE.textExtraSmallBold,
    },
    justifyView: {
        ...commonStyles.justifyView,
    },
    horizontalViewStyle: {
        ...commonStyles.horizontalView,
        gap: wp(1),
    },
    nameText: {
        color: COLORS.primary,
        ...TEXT_STYLE.bigTextBold,
        // marginTop: hp(1),
    },
    ratingText: {
        marginTop: hp(0.4),
        ...TEXT_STYLE.textSemiBold,
    },
    descText: {
        ...TEXT_STYLE.textMedium,
    },
    priceText: {
        ...TEXT_STYLE.textBold,
        textDecorationLine: 'underline',
    },
    saveIcon: {
        position: 'absolute',
        top: hp(1),
        left: hp(1),
        backgroundColor: COLORS.white,
        padding: hp(0.6),
        borderRadius: hp(1),
        zIndex: 1,
    },
})
