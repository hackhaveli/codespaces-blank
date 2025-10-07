import { StyleSheet, View } from 'react-native'
import React from 'react'
import Label from './Label'
import Image from './Image'
import Pressable from './Pressable'
import { useLanguage } from '../contexts'
import { formatNumber, formatPrice } from '../helpers'
import { useNavigation } from '@react-navigation/native'
import { hp, commonStyles, TEXT_STYLE, wp, COLORS, SCREEN } from '../enums'
import OptimizedImage from '../components/OptimizedImage'

const CarSaleDataView = ({ item }) => {
    const { t } = useLanguage()
    const navigation = useNavigation()

    return (
        <Pressable style={styles.container} onPress={() => navigation.navigate(SCREEN.CAR_DETAILS, { item })}>
            <View style={styles.justifyViewStyle}>
                <View style={{ width: '67%' }}>
                    <Label style={styles.titleStyle} numberOfLines={1}>{item?.name} - <Label style={styles.titleStyle}>{item?.model}</Label></Label>
                    <Label style={styles.descStyle} numberOfLines={2}>{item?.description}</Label>
                    <Label style={styles.descStyle} numberOfLines={1}>{t(item?.fuel)}</Label>
                    <Label style={styles.descStyle} numberOfLines={1}>{item?.year}</Label>
                </View>
{item?.images?.[0] && (
  <OptimizedImage
    imageData={item.images[0]}
    style={styles.imageView}
  />
)}
            </View>
            <View style={styles.priceBox}>
                <Label style={styles.textColor}>{'GNF '}{formatPrice(item?.price)}</Label>
            </View>
        </Pressable>
    )
}

export default CarSaleDataView

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: '4%',
        paddingVertical: hp(1),
        borderRadius: hp(1),
        ...commonStyles.shadow_3,
        backgroundColor: COLORS.white,
        marginVertical: hp(1)
    },
    justifyViewStyle: {
        ...commonStyles.justifyView,
    },
    imageView: {
        height: hp(12),
        width: hp(12),
        borderRadius: hp(1.5),
    },
    titleStyle: {
        color: COLORS.primary,
        ...TEXT_STYLE.bigTextBold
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
        ...TEXT_STYLE.textBold
    }

})