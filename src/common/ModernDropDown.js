import { StyleSheet, View } from 'react-native'
import React, { useState } from 'react'
import Label from './Label'
import VectorIcon from './VectorIcon'
import { useLanguage } from '../contexts'
import { Dropdown } from 'react-native-element-dropdown'
import { hp, commonStyles, TEXT_STYLE, wp, COLORS } from '../enums'

const ModernDropDown = (props) => {
    const { t } = useLanguage()

    const {
        data = [],
        placeholder = t('select'),
        value,
        onChange,
        style,
        title,
        dropDownContainerWidth = 80,
        titleStyle,
        returnObject = false, 
        ...rest
    } = props

    const [isFocus, setIsFocus] = useState(false)

    const handleValueChange = (item) => {
        if (onChange) {
            onChange(returnObject ? item : item.value)
        }
    }

    const renderItem = (item) => {
        const isChecked = item.value === value
        return (
            <View style={styles.itemContainer}>
                <View style={styles.horizontalView}>
                    <Label style={styles.dropDownText}>{item.label}</Label>
                </View>
                <VectorIcon
                    size={hp(2)}
                    name={isChecked ? 'checkcircle' : 'checkcircleo'}
                    type="AntDesign"
                    color={isChecked ? COLORS.primary : COLORS.grey}
                />
            </View>
        )
    }

    return (
        <View style={{ width: (value?.length || title.length) * 7 + 50 }}>
            <Dropdown
                data={data}
                labelField="label"
                valueField="value"
                placeholder={title || placeholder}
                value={value}
                onChange={handleValueChange}
                onFocus={() => setIsFocus(true)}
                onBlur={() => setIsFocus(false)}
                style={[styles.dropButton, style]}
                itemTextStyle={styles.dropDownText}
                containerStyle={[styles.dropContainer, dropDownContainerWidth && { width: dropDownContainerWidth }]}
                placeholderStyle={styles.placeholderStyle}
                selectedTextStyle={styles.selectedTextStyle}
                renderItem={renderItem}
                renderRightIcon={() => (
                    <VectorIcon
                        size={hp(2)}
                        type="Octicons"
                        color={COLORS.black}
                        name={isFocus ? 'chevron-down' : 'chevron-right'}
                    />
                )}
                {...rest} 
            />
        </View>
    )
}

export default ModernDropDown

const styles = StyleSheet.create({
    dropButton: {
        height: hp(6),
        // width: '100%',
        borderRadius: hp(1),
        paddingHorizontal: '8%',
        ...commonStyles.horizontalView,
        borderWidth: 1,
        borderColor: COLORS.primary,
        backgroundColor: COLORS.primary,
        marginBottom: hp(0.5),
        marginTop: hp(0.6),
        ...commonStyles.shadow_5,
    },
    labelContainer: {
        ...commonStyles.horizontalView,
        marginTop: hp(0.8),
    },
    label: {
        ...TEXT_STYLE.textMedium,
        fontSize: 14,
        color: COLORS.black,
    },
    placeholderStyle: {
        ...TEXT_STYLE.textMedium,
        color: COLORS.black,
        paddingTop: hp(0.3),
        paddingLeft: wp(1),
    },
    selectedTextStyle: {
        ...TEXT_STYLE.textMedium,
        color: COLORS.black,
        marginTop: hp(0.3),
        paddingTop: hp(0.3),
    },
    dropDownText: {
        ...TEXT_STYLE.textMedium,
        color: COLORS.black,
    },
    itemContainer: {
        ...commonStyles.justifyView,
        height: hp(5),
        paddingHorizontal: wp(5),
    },
    dropContainer: {
        borderRadius: hp(1.5),
        backgroundColor: COLORS.white,
        marginTop: hp(1),
    },
    horizontalView: {
        ...commonStyles.horizontalView,
        gap: 5,
    },
})
