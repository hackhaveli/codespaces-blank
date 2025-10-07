import { StyleSheet, View } from 'react-native'
import React, { memo } from 'react'
import Label from './Label'
import Pressable from './Pressable'
import { hp, COLORS, TEXT_STYLE, wp, commonStyles } from '../enums'

const ShortBtn = ({ text, onPress, style, textStyle,bottomLineColor }) => {
  return (
    <View style={{ flexDirection: 'row' }}>
      <Pressable style={[styles.container, style]} onPress={() => { onPress && onPress() }}>
        <Label style={[styles.textStyle, textStyle]}>{text}</Label>
      </Pressable>
      <View style={[styles.absoluteLine,bottomLineColor]}/>
    </View>
  )
}

export default memo(ShortBtn)

const styles = StyleSheet.create({
  container: {
    height: hp(3.5),
    paddingHorizontal: wp(1.2),
    borderRadius: hp(0.5),
    ...commonStyles.center,
  },
  textStyle:{
    marginTop:hp(0)
  },
  absoluteLine:{
    height:hp(0.7),
    width:wp(14),
    position:'absolute',
    top:hp(4.8),
    left:wp(15),
    borderTopLeftRadius:hp(1),
    borderTopRightRadius:hp(1)
  }
})