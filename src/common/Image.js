import { StyleSheet, Image as RNImage } from 'react-native'
import React from 'react'
import { hp } from '../enums'

const Image = ({ src, style, url, contain }) => {
    return (
        <RNImage
            style={[styles.image, style]}
            source={src ? src : { uri: url }}
            resizeMode={contain ? 'contain' : 'cover'}
        />
    )
}

export default Image

const styles = StyleSheet.create({
    image: {
        height: hp(5),
        width: hp(5),
    },
})