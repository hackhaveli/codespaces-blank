import { StyleSheet, View } from 'react-native'
import React from 'react'
import { Label, VectorIcon } from '../common'
import { COLORS, commonStyles, hp, TEXT_STYLE, wp } from '../enums'

const StatView = ({ title, value, color = COLORS.primary, icon = { name: "bar-chart", type: "Feather" } }) => {
    return (
        <View style={styles.iconCard}>
            <View style={styles.iconBox(color)}>
                <VectorIcon {...icon} size={hp(2.5)} color={COLORS.white} />
            </View>
            <View style={styles.iconContent}>
                <Label style={styles.iconTitle}>{title}</Label>
                <Label style={styles.iconValue}>{value}</Label>
            </View>
        </View>
    )
}

export default StatView

const styles = StyleSheet.create({
    iconCard: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '48%',
        backgroundColor: COLORS.white,
        borderRadius: hp(1.5),
        padding: hp(1.5),
        ...commonStyles.shadow_5,
    },
    iconBox: (color) => ({
        width: hp(5),
        height: hp(5),
        borderRadius: hp(1),
        backgroundColor: color,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: wp(3),
    }),
    iconContent: {
        flex: 1,
    },
    iconTitle: {
        ...TEXT_STYLE.smallTitleRegular,
        color: COLORS.darkGrey,
    },
    iconValue: {
        ...TEXT_STYLE.bigTextBold,
        color: COLORS.primary,
        fontSize: hp(2.3),
    },
})
