import { StyleSheet, View } from 'react-native'
import React, { memo } from 'react'
import Label from './Label'
import Pressable from './Pressable'
import { useLanguage } from '../contexts'
import { hp, COLORS, commonStyles, TEXT_STYLE, wp } from '../enums'

const ToggleView = ({ active, setActive, data }) => {
    const { t } = useLanguage()

    return (
        <View style={styles.container}>

            {data?.map((item, index) => {
                const isSelected = active === index
                return (
                    <Pressable style={styles.tabStyle} key={index} onPress={() => setActive(index)}>
                        <Label style={styles.textStyle(isSelected)}>{t(item)}</Label>
                        <View style={styles.absoluteLine(isSelected)} />
                    </Pressable>
                )
            })}

        </View>
    )
}

export default memo(ToggleView)

const styles = StyleSheet.create({
    container: {
        ...commonStyles.justifyView,
        borderBottomWidth: 2,
        borderColor: COLORS.grey,
        marginBottom: hp(1.5),
    },
    tabStyle: {
        flex: 1,
        height: hp(5.58),
        borderRadius: hp(0.5),
        ...commonStyles.center,
        paddingHorizontal: wp(1.2),
    },
    textStyle: (isSelected) => ({
        color: isSelected ? COLORS.primary : COLORS.lightGrey3,
        ...TEXT_STYLE.smallTitleSemiBold,
    }),
    absoluteLine: (isSelected) => ({
        height: hp(0.7),
        width: wp(14),
        position: 'absolute',
        bottom: 0,
        borderTopLeftRadius: hp(1),
        borderTopRightRadius: hp(1),
        backgroundColor: isSelected ? COLORS.primary : COLORS.grey,
    }),
})