import { StyleSheet, View } from 'react-native'
import React from 'react'
import { filtersData } from '../dummies'
import { useLanguage } from '../contexts'
import { COLORS, commonStyles, hp, wp } from '../enums'
import { Label, Pressable, Scrollable } from '../common'

const FiltersView = ({ selected, onSelect }) => {
    const { t } = useLanguage()

    return (
        <View style={styles.filterContainer}>

            <Scrollable horizontal containerStyle={{ columnGap: wp(3), paddingHorizontal: '5%' }}>
                {filtersData?.map((item, index) => {
                    const isSelected = item?.value === selected?.value
                    const color = isSelected ? COLORS.white : COLORS.darkGrey

                    return (
                        <Pressable style={styles.itemStyle(isSelected)} key={index} onPress={() => onSelect(item)}>
                            <Label color={color} style={{ color, }} variant='h6s'>{t(item?.key)}</Label>
                        </Pressable>
                    )
                })}
            </Scrollable>

        </View>
    )
}

export default FiltersView

const styles = StyleSheet.create({
    filterContainer: {
        ...commonStyles.horizontalView,
        paddingVertical: hp(1),
        columnGap: wp(10),
    },
    itemStyle: (isSelected) => ({
        paddingVertical: hp(0.8),
        paddingBottom: hp(0.65),
        paddingHorizontal: wp(5),
        borderRadius: hp(10),
        backgroundColor: isSelected ? COLORS.primary : COLORS.blue_2,
    }),
})