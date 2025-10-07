import { ActivityIndicator, StyleSheet, View } from 'react-native'
import React, { useEffect, useState } from 'react'
import { useLanguage } from '../../contexts'
import { IMAGES } from '../../assets/images'
import { AppHeader } from '../../components'
import { getDocumentData } from '../../services'
import { Image, Label, Layout, Pressable, VectorIcon } from '../../common'
import { hp, wp, commonStyles, TEXT_STYLE, COLORS, SCREEN, FIREBASE_COLLECTION } from '../../enums'
import OptimizedImage from '../../components/OptimizedImage'

const SellerProfileScreen = ({ route, navigation }) => {
  const sellerId = route?.params?.sellerId

  const { t } = useLanguage()
  const [seller, setSeller] = useState({})
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetchSellerData()
  }, [sellerId])

  const fetchSellerData = async () => {
    setLoading(true)
    const data = await getDocumentData(FIREBASE_COLLECTION.USERS, sellerId)
    setSeller(data)
    setLoading(false)
  }

  return (
    <Layout style={styles.container}>
      <AppHeader
        title={t('sellerDetail')}
        leftComp={
          <VectorIcon size={hp(2.3)} name='arrowleft' type='AntDesign' color={COLORS.black} onPress={() => navigation.goBack()} />
        }
      />

      {loading ?
        <View style={styles.loader}>
          <ActivityIndicator color={COLORS.primary} />
        </View>
        :
        <>
          <OptimizedImage
            imageData={seller?.profileImage || IMAGES.DUMMMY}
            style={styles.dummyImage}
          />
          <Label style={styles.nameText}>{seller?.name}</Label>
          <Label style={styles.emailAddress}>{seller?.phoneNumber}</Label>

          <View style={styles.buttonView}>
            <Pressable style={styles.myHouseContainer} onPress={() => navigation.navigate(SCREEN.SELLER_LISTING, { type: 'car', sellerId })}>
              <Label style={styles.carlistening}>{t('sellerCarAds')}</Label>
              <VectorIcon size={hp(2.3)} name='chevron-right' type='Octicons' color={COLORS.primary} />
            </Pressable>
            <Pressable style={styles.myHouseContainer} onPress={() => navigation.navigate(SCREEN.SELLER_LISTING, { type: 'house', sellerId })}>
              <Label style={styles.carlistening}>{t('sellerHouseAds')}</Label>
              <VectorIcon size={hp(2.3)} name='chevron-right' type='Octicons' color={COLORS.primary} />
            </Pressable>
          </View>
        </>
      }
    </Layout>
  )
}

export default SellerProfileScreen

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  dummyImage: {
    height: hp(10),
    width: hp(10),
    alignSelf: 'center'
  },
  loader: {
    flex: 1,
    ...commonStyles.center,
  },
  nameText: {
    textAlign: 'center',
    ...TEXT_STYLE.bigTextBold,
    color: COLORS.primary
  },
  emailAddress: {
    textAlign: 'center',
    color: COLORS.primary
  },
  myHouseContainer: {
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.5),
    borderRadius: hp(1),
    ...commonStyles.shadow_3,
    backgroundColor: COLORS.white,
    marginVertical: hp(1),
    ...commonStyles.justifyView
  },
  carlistening: {
    ...TEXT_STYLE.bigTextBold,
    color: COLORS.primary
  },
  buttonView: {
    paddingHorizontal: '5%',
    marginTop: hp(2)
  }
})