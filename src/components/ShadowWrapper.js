import { StyleSheet } from 'react-native'
import React from 'react'
import { Shadow } from 'react-native-shadow-2'
import { hp } from '../enums'

const ShadowWrapper = ({ children, ...props }) => {
    return (
        <Shadow
            distance={1}
            startColor="rgba(0,0,0,0.15)"
            offset={[0, 1.5]}
            sides={["bottom"]}
            radius={hp(1.2)}
            {...props}
        >
            {children}
        </Shadow>
    )
}

export default ShadowWrapper

const styles = StyleSheet.create({})