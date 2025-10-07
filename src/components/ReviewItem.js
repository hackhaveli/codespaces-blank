import { StyleSheet, View } from 'react-native'
import React from 'react'
import Rating from './Rating'
import { Image, Label } from '../common'
import { IMAGES } from '../assets/images'
import { formatFirestoreTimestamp } from '../helpers'
import { COLORS, commonStyles, hp, TEXT_STYLE, wp } from '../enums'
import OptimizedImage from './OptimizedImage'

const ReviewItem = ({ item }) => {

    return (
        <View style={styles.reviewContainer}>
            <View style={styles.userInfo}>
                <OptimizedImage
                    imageData={item?.userImage || IMAGES.DUMMMY}
                    style={styles.userImage}
                />
                <Label style={styles.username}>{item?.username}</Label>
            </View>

            <View style={styles.ratingContainer}>
                <Rating value={item?.rating} disabled />
                <Label style={styles.date}>{formatFirestoreTimestamp(item?.createdAt)}</Label>
            </View>

            <Label style={styles.message}>{item?.message}</Label>
        </View>
    )
}

export default ReviewItem

const styles = StyleSheet.create({
    reviewContainer: {
        backgroundColor: COLORS.white,
        borderRadius: hp(0.8),
        paddingVertical: hp(1.5),
        paddingHorizontal: '5%',
        marginVertical: hp(1),
        ...commonStyles.shadow_3,
    },
    userInfo: {
        ...commonStyles.horizontalView,
        columnGap: wp(3),
    },
    userImage: {
        width: hp(5),
        height: hp(5),
        borderRadius: hp(2.5),
        backgroundColor: COLORS.lightGrey,
    },
    username: {
        ...TEXT_STYLE.textMedium,
        color: COLORS.black,
    },
    ratingContainer: {
        ...commonStyles.horizontalView,
        columnGap: wp(2),
        marginVertical: hp(1.2),
    },
    date: {
        fontSize: 12,
        color: COLORS.darkGrey,
    },
    message: {
        ...TEXT_STYLE.text,
        color: COLORS.black,
        lineHeight: 20,
    },
})
