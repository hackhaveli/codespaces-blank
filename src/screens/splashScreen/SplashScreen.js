import { StyleSheet, View } from 'react-native'
import React from 'react'
import { Image } from '../../common'
import { IMAGES } from '../../assets/images'
import { COLORS, commonStyles, hp, TEXT_STYLE } from '../../enums'

const SplashScreen = () => {

  console.log("hello");
  return (
    <View style={styles.container}>
      <Image src={IMAGES.app_icon} contain style={styles.voiceImage} />
    </View>
  )
}

export default SplashScreen

const styles = StyleSheet.create({
  container: {
    flex: 1,
    ...commonStyles.center,
    backgroundColor: COLORS.white,
  },
  text: {
    ...TEXT_STYLE.bigTextBold,
    fontSize: 30,
    color: COLORS.primary,
  },
  voiceImage: {
    height: hp(20),
    width: hp(20),
  }
})
