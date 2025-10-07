import { StyleSheet, Text, View } from 'react-native'
import React from 'react'
import { Label } from '../common'
import { COLORS, hp, TEXT_STYLE, wp } from '../enums'

const AppHeader = ({
  title,
  leftComp,
  rightComp,
  centerComp,
  titleStyle,
  style,
}) => {
  return (
    <View style={[styles.header, style, { gap: 5 }]}>
      {/* Left */}
      <View style={styles.sideContainer}>
        {leftComp ? leftComp : <View style={styles.placeholder} />}
      </View>

      {/* Center */}
      <View style={styles.centerContainer}>
        {centerComp ? (
          centerComp
        ) : title ? (
          <Label style={[styles.titleStyle, titleStyle]}>{title}</Label>
        ) : (
          <View style={styles.placeholder} />
        )}
      </View>

      {/* Right */}
      <View style={styles.sideContainer}>
        {rightComp ? rightComp : <View style={styles.placeholder} />}
      </View>
    </View>
  )
}

export default React.memo(AppHeader)

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: hp(7),
    paddingHorizontal: wp(5),
    backgroundColor: COLORS.white,
  },
  sideContainer: {
    // width: '15%',
    alignItems: 'flex-start',
  },
  centerContainer: {
    // width: '65%',
    alignItems: 'center',
  },
  placeholder: {
    height: hp(4),
    width: hp(4),
  },
  titleStyle: {
    ...TEXT_STYLE.bigTextBold,
    color: COLORS.black,
    textAlign: 'cenaer',
  },
})
