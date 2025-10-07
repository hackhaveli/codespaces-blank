
import { FlatList, StyleSheet, View } from 'react-native'
import React, { useCallback, useState } from 'react'
import { useLanguage } from '../../contexts'
import { IMAGES } from '../../assets/images'
import { onBoardingData } from '../../dummies'
import { useNavigation } from '@react-navigation/native'
import { Button, CarouselDots, Image, Label } from '../../common'
import { COLORS, hp, SCREEN, TEXT_STYLE, WIDTH } from '../../enums'
import OptimizedImage from '../../components/OptimizedImage'

const OnBoardingScreen = () => {
  const navigation = useNavigation()
  const { t } = useLanguage()

  const [currentItemIndex, setCurrentItemIndex] = useState(0)

  const onViewableItemsChanged = useCallback(({ viewableItems }) => {
    const index = viewableItems[0].index
    setCurrentItemIndex(index)
  }, [])

  const renderItem = ({ item }) => (
    <View style={{ width: WIDTH }}>
      <OptimizedImage
        imageData={IMAGES.app_icon}
        style={styles.appIconView}
      />
      <OptimizedImage
        imageData={item?.image}
        style={styles.slider_image}
        resizeMode="contain"
      />

      <CarouselDots
        activeIndex={currentItemIndex}
        dotsLength={onBoardingData?.length}
      />

      <View style={styles.item_view}>
        <Label style={styles.title_text}>{t(item?.title)}</Label>
        <Label style={styles.description_text}>{t(item?.description)}</Label>
      </View>

    </View>
  )

  return (
    <View style={styles.mainScreen}>

      <View style={styles.header_view}>
        <FlatList
          horizontal
          pagingEnabled
          bounces={false}
          data={onBoardingData}
          overScrollMode='never'
          renderItem={renderItem}
          showsHorizontalScrollIndicator={false}
          keyExtractor={(_, index) => index.toString()}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
        />
      </View>

      <View style={styles.footer_view}>
        <Button style={styles.buttonView} text={t('signUp')} onPress={() => navigation.navigate(SCREEN.REGISTER)} />
        <Label style={{ textAlign: 'center' }}>{t('alreadyAccount')}
          <Label style={styles.loginText} onPress={() => navigation.navigate(SCREEN.LOGIN)}>{t('login')}</Label>
        </Label>
      </View>


    </View>
  )
}

export default OnBoardingScreen

const styles = StyleSheet.create({
  mainScreen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header_view: {
    flex: 0.79,
  },
  footer_view: {
    flex: 0.21,
  },
  slider_image: {
    height: '55%',
    width: '100%',
  },
  title_text: {
    color: COLORS.black,
    ...TEXT_STYLE.titleBold,
    textAlign: 'center',
    marginBottom: hp(0.5),
  },
  description_text: {
    color: COLORS.darkGrey,
    textAlign: 'center',
    paddingHorizontal: '8%'
  },
  buttonView: {
    width: '90%',
    alignSelf: 'center',
    marginTop: hp(5)
  },
  loginText: {
    color: COLORS.primary,
    ...TEXT_STYLE.textBold
  },
  appIconView: {
    height: hp(10),
    width: hp(10),
    alignSelf: 'center',
    marginTop: hp(5)
  }
})
