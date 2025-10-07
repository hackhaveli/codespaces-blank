import { StyleSheet, View } from 'react-native'
import React, { useState } from 'react'
import Label from './Label'
import VectorIcon from './VectorIcon'
import { useLanguage } from '../contexts'
import { Dropdown } from 'react-native-element-dropdown'
import { hp, commonStyles, TEXT_STYLE, wp, COLORS } from '../enums'

const DropDown = (props) => {
    const { t } = useLanguage()

    const {
        data = [],
        placeholder = t('select'),
        value,
        onChange,
        style,
        title,
        titleStyle,
    } = props

    const [isFocus, setIsFocus] = useState(false)

    const handleValueChange = (item) => {
        if (onChange) {
            onChange(item.value)
        }
    }

    const renderItem = (item) => {
        const isChecked = item.value === value
        return (
            <View style={styles.itemContainer}>
                <View style={styles.horizontalView}>
                    <Label style={styles.dropDownText}>{item.label}</Label>
                </View>
                {isChecked ? (
                    <VectorIcon size={hp(2)} name='checkcircle' type='AntDesign' color={COLORS.primary} />
                ) : (
                    <VectorIcon size={hp(2)} name='checkcircleo' type='AntDesign' color={COLORS.grey} />
                )}
            </View>
        )
    }

    return (
        <View>
            {title && (
                <View style={[styles.labelContainer, titleStyle]}>
                    <Label style={styles.label}>{title}</Label>
                </View>
            )}
            <Dropdown
                data={data}
                labelField="label"
                valueField="value"
                placeholder={placeholder}
                value={value}
                onChange={handleValueChange}
                onFocus={() => setIsFocus(true)}
                onBlur={() => setIsFocus(false)}
                style={[styles.dropButton, style]}
                itemTextStyle={styles.dropDownText}
                containerStyle={styles.dropContainer}
                placeholderStyle={styles.placeholderStyle}
                selectedTextStyle={styles.selectedTextStyle}
                renderItem={(item) => renderItem(item)}
                renderRightIcon={() =>
                    <VectorIcon
                        size={hp(2)}
                        type='Octicons'
                        color={COLORS.primary}
                        name={isFocus ? 'chevron-down' : 'chevron-right'}
                    />
                }
            />
        </View>
    )
}

export default DropDown

const styles = StyleSheet.create({
    dropButton: {
        height: hp(6),
        width: '100%',
        borderRadius: hp(1),
        paddingHorizontal: '5%',
        ...commonStyles.horizontalView,
        borderWidth: 1,
        borderColor: COLORS.primary,
        backgroundColor: COLORS.white,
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
        color: COLORS.darkGrey,
        paddingTop: hp(0.3),
    },
    selectedTextStyle: {
        ...TEXT_STYLE.textMedium,
        color: COLORS.black,
        marginTop: hp(0.3),
        paddingTop: hp(0.3),
    },
    dropDownText: {
        ...TEXT_STYLE.textMedium,
        color: COLORS.darkGrey,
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
