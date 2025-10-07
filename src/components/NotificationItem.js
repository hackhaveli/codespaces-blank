import { StyleSheet, View } from 'react-native'
import React from 'react'
import { getRelativeTime } from '../helpers'
import { Label, VectorIcon } from '../common'
import { COLORS, commonStyles, hp, TEXT_STYLE } from '../enums'

const NotificationItem = ({ item, noBorder }) => {
    const formattedData = getRelativeTime(item?.createdAt)

    return (
        <View style={[styles.container, noBorder && { borderBottomWidth: 0 }]}>
            <VectorIcon
                size={hp(4)}
                type='Ionicons'
                style={styles.iconStyle}
                color={COLORS.primary}
                name='notifications-circle'
            />
            <View style={styles.mainContent}>
                <Label numberOfLines={1} style={styles.titleStyle}>{item?.title}</Label>
                <Label style={styles.message}>{item?.body}</Label>
            </View>

            <Label style={styles.time}>{formattedData}</Label>
        </View>
    )
}

export default NotificationItem

export const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        paddingHorizontal: '1%',
        marginHorizontal: '5%',
        paddingVertical: hp(1.5),
        ...commonStyles.justifyView,
        borderBottomColor: COLORS.grey,
    },
    mainContent: {
        flex: 1,
    },
    titleStyle: {
        ...TEXT_STYLE.textSemiBold,
        fontSize: 14,
        color: COLORS.black,
        // marginBottom: hp(0.3),
    },
    message: {
        color: COLORS.black_60,
    },
    iconStyle: {
        marginRight: '3%',
        marginTop: hp(0.2),
    },
    time: {
        ...TEXT_STYLE.smallText,
        color: COLORS.darkGrey,
    },
})