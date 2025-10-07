import { TouchableOpacity } from 'react-native'
import React from 'react'
import { ACTIVE_OPACITY } from '../enums'

const Pressable = (props) => {
    const { children, onPress = () => { }, style, opacity = ACTIVE_OPACITY } = props
    return (
        <TouchableOpacity
            {...props}
            style={style}
            activeOpacity={opacity}
            onPress={() => onPress()}
        >
            {children}
        </TouchableOpacity>
    )
}

export default Pressable
