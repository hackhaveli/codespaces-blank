import { Text, StyleSheet } from 'react-native'
import React from 'react'
import { COLORS, TEXT_STYLE } from '../enums'

 const Label = (props) => {
    const { children, style } = props
    return (
        <Text
            {...props}
            allowFontScaling={false}
            style={[styles.textStyle, style]}
        >{children}</Text>
    )
}

export default Label

const styles = StyleSheet.create({
    textStyle: {
        color: COLORS.black,
        ...TEXT_STYLE.text,
    },
})