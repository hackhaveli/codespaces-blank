import React, { useEffect, useState, useCallback } from 'react'
import { StyleSheet, View, ImageBackground } from 'react-native'
import Label from './Label'
import Pressable from './Pressable'
import VectorIcon from './VectorIcon'
import OptimizedImage from '../components/OptimizedImage'
import { formatNumber, formatPrice } from '../helpers'
import { useAuth, useLanguage } from '../contexts'
import { useNavigation } from '@react-navigation/native'
import { addDocument, Delete, getCollectionDataDoubleWhere } from '../services'
import { translateHouseType } from '../helpers/translationHelpers'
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
            <OptimizedImage
                imageData={item.images?.[0]}
                style={styles.backgroundImage}
                resizeMode="cover"
            >
                <View style={styles.overlay}>
                    <View style={styles.justifyViewStyle}>
                        <View
                            style={[styles.statusBadge, { backgroundColor: COLORS.green }]}>
                            <Label style={styles.badgeText}>
                                {t('available')}
                            </Label>
                        </View>

                        <Pressable
                            style={styles.saveOutline}
                            onPress={() => checkUser(toggleSave)}
                        >
                            <VectorIcon
                                name={savedOffer.documentId ? 'bookmark' : 'bookmark-outline'}
                                type="Ionicons"
                                size={18}
                                color={savedOffer.documentId ? COLORS.primary : COLORS.white}
                            />
                        </Pressable>
                    </View>

                    <View style={styles.textContainer}>
                        <Label style={styles.titleStyle} numberOfLines={1}>
                            {item?.name || translateHouseType(item?.houseType, t)} - <Label style={styles.titleStyle}>{item.model}</Label>
                        </Label>
                        {/* <Label style={styles.descStyle} numberOfLines={1}>
                            {item.description}
                        </Label> */}
                        <View style={{ flexDirection: "row", alignItems: 'flex-start', gap: wp(1) }}>
                            <VectorIcon size={hp(2.2)} type={"Ionicons"} color={COLORS.white} name="location-outline" />
                            <Label style={styles.descStyle} numberOfLines={1}>
                                {item?.location}
                            </Label>
                        </View>
                        <View style={styles.priceBox}>
                            <Label style={styles.textColor}>
                                GNF {formatPrice(item.price)} /{t(item.rentDuration)}
                            </Label>
                        </View>
                    </View>


                </View>
            </OptimizedImage>
        </Pressable>
    )
}

export default CarDataView

const styles = StyleSheet.create({
    container: {
        width: wp(65),
        borderRadius: hp(1.2),
        ...commonStyles.shadow_3,
        backgroundColor: COLORS.white,
        marginVertical: hp(0.8),
        overflow: 'hidden',
    },
    backgroundImage: {
        width: '100%',
        minHeight: hp(20), // reduced for square-ish card
    },
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.45)',
        paddingHorizontal: wp(3),
        paddingVertical: hp(1),
        justifyContent: 'space-between',
    },
    justifyViewStyle: {
        ...commonStyles.justifyView,
    },
    textContainer: {
        width: '100%',
    },
    statusBadge: {
        paddingHorizontal: wp(2.5),
        paddingVertical: hp(0.3),
        borderRadius: hp(2),
        alignSelf: "flex-start",
    },
    badgeText: {
        color: COLORS.white,
        fontSize: hp(1.3), // small
        fontWeight: "600",
        letterSpacing: 0.3,
    },
    titleStyle: {
        color: COLORS.white,
        fontSize: hp(1.6), // smaller for compact card
        fontWeight: "700",
        marginBottom: hp(0.2),
    },
    descStyle: {
        fontSize: hp(1.3), // compact
        fontWeight: "400",
        color: COLORS.white,
        opacity: 0.9,
    },
    priceBox: {
        marginTop: hp(0.5),
        alignSelf: 'flex-start',
        backgroundColor: "rgba(0,0,0,0.55)",
        paddingHorizontal: wp(2),
        paddingVertical: hp(0.3),
        borderRadius: hp(0.8),
    },
    textColor: {
        color: COLORS.white,
        fontSize: hp(1.4), // smaller
        fontWeight: "600",
    },
    horizontalView: {
        ...commonStyles.horizontalView,
        gap: wp(2),
    },
    saveOutline: {
        padding: hp(0.8),
        borderRadius: hp(2),
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        alignItems: "center",
        justifyContent: "center",
    },
})
