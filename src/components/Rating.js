import { StyleSheet, View } from 'react-native'
import React from 'react'
import { SVG } from '../assets/svgs'
import { Pressable } from '../common'
import { hp, commonStyles } from '../enums'

const Rating = ({ value, setValue, size = hp(1.7), disabled, style }) => {
    const stars = []


    for (let i = 0; i < 5; i++) {
        if (Math.round(value) > i) {
            stars.push(
                <Pressable disabled={disabled} key={i} onPress={() => setValue(i + 1)}>
                    <SVG.Star height={size} width={size} />
                </Pressable>
            )
        } else {
            stars.push(
                <Pressable disabled={disabled} key={i} onPress={() => setValue(i + 1)}>
                    <SVG.StarOutline height={size} width={size} />
                </Pressable>
            )
        }
    }
    return (
        <View style={[styles.container, style]}>
            {stars}
        </View>
    )
}

export default Rating

const styles = StyleSheet.create({
    container: {
        ...commonStyles.horizontalView,
        columnGap: 2,
    },
})