import { StyleSheet, View } from 'react-native'
import React from 'react'
import Image from './Image'
import Label from './Label'
import Pressable from './Pressable'
import { formatNumber, formatPrice } from '../helpers'
import { useNavigation } from '@react-navigation/native'
import { COLORS, commonStyles, hp, SCREEN, TEXT_STYLE, wp } from '../enums'
import OptimizedImage from '../components/OptimizedImage'

const HouseSaleDetailView = ({ item }) => {
    const navigation = useNavigation()

    return (
        <Pressable style={styles.container} onPress={() => navigation.navigate(SCREEN.HOUSE_DETAILS, { item })}>
{item?.images?.[0] && (
  <OptimizedImage
    imageData={item.images[0]}
    style={styles.imageView}
  />
)}
            <View style={styles.justifyView}>
                <Label style={styles.nameText}>{item?.name}</Label>
            </View>
            <Label style={styles.descText}>{item?.location}</Label>
            <Label style={styles.priceText}>GNF {formatPrice(item?.price)}</Label>
        </Pressable>
    )
}

export default HouseSaleDetailView

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: hp(2),
        paddingVertical: hp(2),
        backgroundColor: COLORS.white,
        ...commonStyles.shadow_3,
        borderRadius: hp(1),
        marginVertical: hp(1)
    },
    imageView: {
        height: hp(23),
        width: '100%',
        borderRadius: hp(2),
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
    }
})