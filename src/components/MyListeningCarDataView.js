import { StyleSheet, View } from 'react-native'
import React from 'react'
import { useLanguage } from '../contexts'
import { formatNumber, formatPrice } from '../helpers'
import { Image, Label, Pressable } from '../common'
import { useNavigation } from '@react-navigation/native'
import { hp, commonStyles, TEXT_STYLE, wp, COLORS, SCREEN } from '../enums'
import OptimizedImage from './OptimizedImage'

const MyListeningCarDataView = ({ item, sellerProfile }) => {
    const { t } = useLanguage()
    const { navigate } = useNavigation()

    const handlePress = () => {
        if (sellerProfile) {
            navigate(SCREEN.CAR_DETAILS, { item })
        } else {
            navigate(SCREEN.ADD_CAR, { isEdit: true, item })
        }

    }

    return (
        <Pressable style={styles.container} onPress={handlePress}>
            <View style={styles.justifyViewStyle}>
                <View style={{ flex: 1 }}>
                    <Label style={styles.titleStyle}>
                        {item?.name} - <Label style={styles.titleStyle}>{item?.model}</Label>
                    </Label>
                    <Label style={styles.descStyle}>{t(item?.transmission)}</Label>
                    <Label style={styles.descStyle}>{t(item?.fuel)}</Label>
                    <Label style={styles.descStyle}>{item?.year}</Label>
                </View>

                <View style={styles.imageWrapper}>
                    {item?.images?.length >= 1 && (
                        <OptimizedImage
                            imageData={item.images[0]}
                            style={styles.imageView}
                        />
                    )}

                </View>

                <View style={[styles.statusBadge, { backgroundColor: item?.isRented ? COLORS.red : COLORS.green }]}>
                    <Label style={styles.badgeText}>
                        {item?.isRented ? t('rented') : t('available')}
                    </Label>
                </View>

            </View>

            <View style={styles.horizontalView}>
                <View style={styles.priceBox}>
                    <Label style={styles.textColor}>
                        GNF {formatPrice(item?.price)}{item?.rentDuration && '/' + t(item?.rentDuration)}
                    </Label>
                </View>
            </View>
        </Pressable>
    )
}

export default MyListeningCarDataView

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
    imageView: {
        height: hp(12),
        width: hp(12),
        borderRadius: hp(1.5),
        backgroundColor: COLORS.light,
    },
    titleStyle: {
        color: COLORS.primary,
        ...TEXT_STYLE.bigTextBold,
    },
    descStyle: {
        ...TEXT_STYLE.textMedium
    },
    priceBox: {
        paddingHorizontal: '4%',
        paddingVertical: hp(0.8),
        borderRadius: hp(1),
        backgroundColor: COLORS.primary,
        alignSelf: 'flex-start',
        ...commonStyles.horizontalView,
        gap: wp(5)
    },
    textColor: {
        color: COLORS.white,
        ...TEXT_STYLE.textBold,
    },
    horizontalView: {
        ...commonStyles.horizontalView,
        gap: wp(3)
    },
    monthBox: {
        marginTop: hp(1.5),
        paddingHorizontal: '5%',
        paddingVertical: hp(1.5),
        borderRadius: hp(1),
        backgroundColor: COLORS.primary,
        alignSelf: 'flex-start',
        ...commonStyles.horizontalView,
        gap: wp(5)
    },

    imageWrapper: {
        position: 'relative',
    },

    statusBadge: {
        position: 'absolute',
        top: hp(0.5),
        right: hp(0.5),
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

})