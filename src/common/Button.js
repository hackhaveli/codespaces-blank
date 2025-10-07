import React from 'react'
import { StyleSheet, View, ActivityIndicator } from 'react-native'
import If from './If'
import Label from './Label'
import Pressable from './Pressable'
import { hp, wp, commonStyles, TEXT_STYLE, COLORS } from '../enums'

const Button = ({
  text,
  textStyle,
  style,
  onPress,
  icon,
  isLoading = false,
  disabled = false,
}) => {
  const containerStyles = [
    styles.container,
    { opacity: disabled ? 0.7 : 1 },
    style,
  ]

  return (
    <Pressable onPress={onPress} disabled={isLoading || disabled} style={containerStyles}>
      <If condition={!isLoading} elseComp={<ActivityIndicator color={COLORS.white} />}>
        <If condition={!!icon}>
          <View style={styles.iconWrapper}>{icon}</View>
        </If>
        <Label style={[styles.titleStyle, textStyle]}>{text}</Label>
      </If>
    </Pressable>
  )
}

export default Button

const styles = StyleSheet.create({
  container: {
    marginVertical: hp(1),
    height: hp(6),
    borderRadius: hp(1),
    flexDirection: 'row',
    ...commonStyles.center,
    columnGap: wp(1.3),
    backgroundColor: COLORS.primary,
  },
  iconWrapper: {
    marginRight: '2.5%',
  },
  titleStyle: {
    color: COLORS.white,
    ...TEXT_STYLE.bigTextSemiBold,
    marginTop: hp(0.5),
    textAlign: 'center',
    fontSize: 15,
  },
})
