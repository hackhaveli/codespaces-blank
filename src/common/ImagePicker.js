import { Alert, StyleSheet, View } from 'react-native'
import React, { memo } from 'react'
import Pressable from './Pressable'
import VectorIcon from './VectorIcon'
import { useLanguage } from '../contexts'
import { IMAGES } from '../assets/images'
import { COLORS, commonStyles, hp } from '../enums'
import { emptyFunction, openCamera, openGallery } from '../helpers'
import OptimizedImage from '../components/OptimizedImage' // ✅ import your optimized component

const ImagePicker = ({ value, onSelect, style, imageStyle }) => {
  const { t } = useLanguage()

  const onChoosePhoto = () => {
    Alert.alert(t('profilePhoto'), t('choosePhoto'), [
      { text: t('cancel'), onPress: emptyFunction },
      { text: t('camera'), onPress: () => pickPhoto('camera') },
      { text: t('gallery'), onPress: () => pickPhoto('gallery') },
    ])
  }

  const pickPhoto = async (selected) => {
    const image = selected === 'camera' ? await openCamera() : await openGallery()
    onSelect(image?.path)
  }

  return (
    <View style={[styles.container, style]}>
      {value ? (
        <OptimizedImage
          imageData={value}
          style={[styles.imageStyle, imageStyle]}
        />
      ) : (
        <OptimizedImage
          imageData={IMAGES.DUMMMY}
          style={[styles.imageStyle, styles.dummyImageStyle, imageStyle]}
        />
      )}

      <Pressable onPress={onChoosePhoto} style={styles.icon}>
        <VectorIcon
          size={hp(2)}
          name='camera'
          type='AntDesign'
          color={COLORS.primary}
        />
      </Pressable>
    </View>
  )
}

export default memo(ImagePicker)


const styles = StyleSheet.create({
  container: {
    height: hp(11),
    width: hp(11),
    borderRadius: hp(10),
    marginVertical: hp(1),
    alignSelf: 'center',
    ...commonStyles.center,
    backgroundColor: COLORS.grey,
  },
  imageStyle: {
    height: '100%',
    width: '100%',
    borderRadius: hp(10),
  },
  dummyImageStyle: {
    height: '100%',
    width: '100%',
    borderRadius: hp(10),
  },
  icon: {
    height: hp(3.2),
    width: hp(3.2),
    ...commonStyles.center,
    position: 'absolute',
    bottom: hp(0.2),
    right: hp(0.1),
    backgroundColor: COLORS.lightWhite,
    borderRadius: hp(10),
  },
})
