import React from 'react'
import { COLORS } from '../enums'
import { SafeAreaView } from 'react-native-safe-area-context'

const Layout = ({ children, style }) => {
    return (
        <SafeAreaView style={[{ flex: 1, backgroundColor: COLORS.white }, style]}>
            {children}
        </SafeAreaView>
    )
}

export default Layout
