import { StyleSheet, View } from 'react-native'
import React, { memo } from 'react'
import ShortBtn from './ShortBtn'
import { hp, wp, COLORS, TEXT_STYLE, commonStyles } from '../enums'

const NewToggleView = ({ active, setActive, firstText, secondText, style }) => {
    return (
        <View style={[styles.container, style]}>
            <ShortBtn
                text={firstText}
                style={[styles.buttonStyle, active == 0 && styles.activeButton]}
                textStyle={[styles.textStyle, active == 0 && styles.activeText]}
                onPress={() => setActive(0)}
            />
            <ShortBtn
                text={secondText}
                style={[styles.buttonStyle, active == 1 && styles.activeButton]}
                textStyle={[styles.textStyle, active == 1 && styles.activeText]}
                onPress={() => setActive(1)}
            />
        </View>
    )
}

export default memo(NewToggleView)

const styles = StyleSheet.create({
    container: {
        height: hp(6.7),
        ...commonStyles.horizontalView,
        justifyContent: 'space-evenly',
        borderRadius: hp(1.7),
        ...commonStyles.borderStyle,
    },
    buttonStyle: {
        height: hp(4.5),
        paddingHorizontal: 0,
        width: wp('40%'),
        paddingBottom: hp(0.1),
        borderRadius: hp(0.8),
        borderWidth: 0,
        backgroundColor: null,
        paddingTop: hp(0.5),

    },
    activeButton: {
        paddingTop: hp(0.5),
        backgroundColor: COLORS.primary,
        width: wp('40%'),
        borderRadius: hp(1.2),
    },
    textStyle: {
        ...TEXT_STYLE.textMedium,
        fontSize: 15,
        color: COLORS.black,
    },
    activeText: {
        color: COLORS.white,
    },
})