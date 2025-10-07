
import { StyleSheet, View } from 'react-native'
import React from 'react'
import { useLanguage } from '../contexts'
import { formatNumber, formatPrice } from '../helpers'
import { Image, Label, Pressable } from '../common'
import { useNavigation } from '@react-navigation/native'
import { COLORS, commonStyles, hp, SCREEN, TEXT_STYLE, wp } from '../enums'
import OptimizedImage from './OptimizedImage'
import { translateHouseType } from '../helpers/translationHelpers'

const MyListeningHouseDataView = ({ item, sellerProfile }) => {
    const { navigate } = useNavigation()
    const { t } = useLanguage()

    const handlePress = () => {
        if (sellerProfile) {
            navigate(SCREEN.HOUSE_DETAILS, { item })
        } else {
            navigate(SCREEN.ADD_HOUSE, { isEdit: true, item })
        }
    }

    return (
        <Pressable style={styles.container} onPress={handlePress}>
            <View style={styles.imageWrapper}>
                {item?.images?.length >= 1 && (
                    <OptimizedImage
                        imageData={item.images[0]}
                        style={styles.imageView}
                    />
                )}
                <View style={[styles.statusBadge, { backgroundColor: item.isRented ? COLORS.red : COLORS.green }]}>
                    <Label style={styles.badgeText}>
                        {item.isRented ? t('rented') : t('available')}
                    </Label>
                </View>
            </View>

            <View style={styles.justifyView}>
                <Label style={styles.nameText}>{item?.name}</Label>
            </View>

            <Label style={styles.descText} numberOfLines={2}>{item?.description}</Label>

            <Label style={styles.priceText}>
                GNF {formatPrice(item?.price)}
                {item?.rentDuration && <Label> / {t(item?.rentDuration)}</Label>}
            </Label>
        </Pressable>
    )
}

export default MyListeningHouseDataView

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: hp(2),
        paddingVertical: hp(2),
        backgroundColor: COLORS.white,
        ...commonStyles.shadow_3,
        borderRadius: hp(1),
        marginVertical: hp(1),
    },
    imageView: {
        height: hp(23),
        width: '100%',
        borderRadius: hp(2),
        backgroundColor: COLORS.light,
    },
    justifyView: {
        ...commonStyles.justifyView
    },
    horizontalViewStyle: {
        ...commonStyles.horizontalView,
        gap: wp(1)
    },
    nameText: {
        color: COLORS.primary,
        ...TEXT_STYLE.bigTextBold,
        marginTop: hp(1)
    },
    ratingText: {
        marginTop: hp(0.4),
        ...TEXT_STYLE.textSemiBold
    },
    descText: {
        ...TEXT_STYLE.textMedium
    },
    priceText: {
        ...TEXT_STYLE.textBold,
        textDecorationLine: 'underline',
    },

    imageWrapper: {
        position: 'relative',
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
        ...TEXT_STYLE.textExtraSmallBold,
        color: COLORS.white,
    },

})
