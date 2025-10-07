import { ScrollView } from 'react-native'
import React from 'react'
import If from './If'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'

const Scrollable = (props) => {
    const { children, hasInput, horizontal, containerStyle } = props
    return (
        <If condition={hasInput}
            elseComp={
                <ScrollView
                    overScrollMode='never'
                    showsVerticalScrollIndicator={false}
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={containerStyle}
                    horizontal={horizontal}
                >
                    {children}
                </ScrollView>
            }
        >
            <KeyboardAwareScrollView
                overScrollMode='never'
                showsVerticalScrollIndicator={false}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={containerStyle}
                horizontal={horizontal}
            >
                {children}
            </KeyboardAwareScrollView>
        </If>
    )
}

export default Scrollable
