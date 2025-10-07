import { StyleSheet, View } from 'react-native'
import React, { useEffect, useState } from 'react'
import Label from './Label'
import Pressable from './Pressable'
import VectorIcon from './VectorIcon'
import { formatDate, isIOS } from '../helpers'
import DateTimePickerModal from 'react-native-modal-datetime-picker'
import { commonStyles, hp, COLORS, TEXT_STYLE } from '../enums/StyleGuide'

const DatePicker = (props) => {

    const {
        placeholder = 'MM/DD/YYYY',
        value,
        onChange,
        style,
        title,
        titleStyle,
        mode = 'date',
    } = props

    const [pickerDate, setPickerDate] = useState(value || new Date())
    const [isDatePickerVisible, setDatePickerVisibility] = useState(false)

    useEffect(() => {
        if (value) setPickerDate(value)
    }, [value])

    const handleConfirm = (date) => {
        setDatePickerVisibility(false)
        setPickerDate(date)
        onChange?.(date)
    }

    const getDisplayValue = () => {
        if (!value) return placeholder
        if (mode === 'time') {
            return value.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        } else if (mode === 'datetime') {
            return `${formatDate(value)} ${value.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
        }
        return formatDate(value)
    }

    return (
        <View>
            {title && (
                <View style={[styles.labelContainer, titleStyle]}>
                    <Label style={styles.label}>{title}</Label>
                </View>
            )}
            <Pressable
                style={[styles.dateButton, style]}
                onPress={() => setDatePickerVisibility(true)}
            >
                <Label style={styles.dateText}>{getDisplayValue()}</Label>
                <VectorIcon size={hp(2)} name='chevron-down' type='Octicons' color={COLORS.primary} />
            </Pressable>

            <DateTimePickerModal
            minimumDate={new Date()}
                isVisible={isDatePickerVisible}
                mode={mode}
                date={pickerDate}
                onConfirm={handleConfirm}
                onCancel={() => setDatePickerVisibility(false)}
                display={isIOS() ? 'spinner' : 'default'}
            />
        </View>
    )
}

export default DatePicker

const styles = StyleSheet.create({
    dateButton: {
        height: hp(6.5),
        width: '100%',
        borderRadius: hp(1),
        paddingHorizontal: '5%',
        ...commonStyles.justifyView,
        borderWidth: 1,
        borderColor: COLORS.primary,
        backgroundColor: COLORS.white,
        marginBottom: hp(0.5),
        marginTop: hp(0.6),
        ...commonStyles.shadow_5,
    },
    dateText: {
        ...TEXT_STYLE.textMedium,
        fontSize: 13,
        color: COLORS.darkGrey,
    },
    labelContainer: {
        ...commonStyles.horizontalView,
        marginTop: hp(0.8),
    },
    label: {
        ...TEXT_STYLE.bigTextMedium,
        fontSize: 13,
        color: COLORS.black,
    },


    // placeholderStyle: {
    //     ...TEXT_STYLE.textMedium,
    //     color: COLORS.darkGrey,
    //     paddingTop: hp(0.3),
    // },
    // buttonText: {
    //     ...TEXT_STYLE.text,
    //     color: COLORS.black,
    //     marginBottom: -3,
    //     fontSize: 14,
    // },
    // arrowStyle: {
    //     marginLeft: wp(2.5),
    // },
})
