// import { StyleSheet, View } from 'react-native'
// import React, { useCallback, useState } from 'react'
// import { showFlash } from '../../helpers'
// import { Button, Input, Label, VectorIcon } from '../../common'
// import { useAuth, useLanguage } from '../../contexts'
// import { useFocusEffect } from '@react-navigation/native'
// import { COLORS, commonStyles, hp, KEYBOARD_TYPE, SCREEN, TEXT_STYLE, wp } from '../../enums'
// import { AppHeader } from '../../components'

// const AddProductScreen = ({ navigation }) => {
//     const { t } = useLanguage()
//     const { currentUser, updateUser, refreshCurrentUser } = useAuth()
//     // const [facebookLink, setFacebookLink] = useState('')
//     const [whatsapp, setWhatsapp] = useState('')
//     const [isSubmitting, setIsSubmitting] = useState(false)

//     useFocusEffect(
//         useCallback(() => {
//             refreshCurrentUser()
//         }, [currentUser?.uid])
//     )

//     const handleSubmit = async () => {
//         // if (!facebookLink) {
//         //     showFlash(t('facebookRequired'))
//         //     return
//         // }
//         // if (!whatsapp) {
//         //     showFlash(t('whatsappRequired'))
//         //     return
//         // }

//         setIsSubmitting(true)

//         await updateUser({
//             // facebookPageLink: facebookLink,
//             whatsappNumber: whatsapp,
//             approvalStatus: 'pending',
//         })

//         setIsSubmitting(false)
//     }

//     if (!currentUser?.uid) {
//         return (
//             <View style={styles.container}>
//                 <View style={styles.boxView}>
//                     <Label style={styles.title}>{t('loginToContinue')}</Label>
//                     <Button text={t('login')} style={styles.buttonView} onPress={() => navigation.navigate(SCREEN.LOGIN)} />
//                     <Button text={t('signUp')} style={styles.buttonView} onPress={() => navigation.navigate(SCREEN.REGISTER)} />
//                 </View>
//             </View>
//         )
//     }

//     const { whatsappNumber, approvalStatus } = currentUser || {}

//     if (whatsappNumber || approvalStatus === 'rejected') {
//         return (
//             <View style={styles.container}>

//                 <AppHeader
//                 style={styles.headerView}
//                     leftComp={<VectorIcon size={hp(2.3)} name='arrowleft' type='AntDesign' color={COLORS.primary} onPress={() => navigation.goBack()} />}
//                 />

//                 <Label style={styles.title}>
//                     {approvalStatus === 'rejected' ? t('rejectedRequest') : t('submitWhatsappNumber')}
//                 </Label>
//                 {/* <Input
//                     placeholder={t('facebookPageLink')}
//                     value={facebookLink}
//                     onChange={setFacebookLink}
//                     style={styles.input}
//                 /> */}
//                 <Input
//                     placeholder={t('whatsAppNumber')}
//                     value={whatsapp}
//                     onChange={setWhatsapp}
//                     style={styles.input}
//                     keyboard={KEYBOARD_TYPE.PHONE_PAD}
//                 />
//                 <Button text={isSubmitting ? t('submitting') : t('submit')} onPress={handleSubmit} style={styles.buttonView} disabled={isSubmitting} />
//             </View>
//         )
//     }

//     if (approvalStatus === 'pending') {
//         return (
//             <View style={styles.container}>
//                 <Label style={styles.title}>{t('pendingRequest')}</Label>
//             </View>
//         )
//     }

//     if (approvalStatus === 'approved') {
//         return (
//             <View style={styles.container}>
//                 <View style={styles.boxView}>
//                     <Label style={styles.title}>{t('addYourProduct')}</Label>
//                     <Button text={t('addCar')} style={styles.buttonView} onPress={() => navigation.navigate(SCREEN.ADD_CAR)} />
//                     <Button text={t('addHouse')} style={styles.buttonView} onPress={() => navigation.navigate(SCREEN.ADD_HOUSE)} />
//                 </View>
//             </View>
//         )
//     }

//     return null
// }

// export default AddProductScreen

// const styles = StyleSheet.create({
//     container: {
//         flex: 1,
//         padding: wp(5),
//         backgroundColor: COLORS.background,
//         justifyContent: 'center',
//         alignItems: 'center',
//     },
//     title: {
//         ...TEXT_STYLE.bigTextBold,
//         color: COLORS.primary,
//         fontSize: 18,
//         marginBottom: hp(2),
//         textAlign: 'center',
//         width: '80%',
//         alignSelf: 'center'
//     },
//     boxView: {
//         height: hp(30),
//         width: '95%',
//         borderRadius: hp(1),
//         ...commonStyles.shadow_5,
//         backgroundColor: COLORS.white,
//         ...commonStyles.center,
//         paddingHorizontal: '5%',
//     },
//     buttonView: {
//         width: '100%',
//         marginVertical: hp(1)
//     },
//     input: {
//         borderWidth: 1,
//         marginBottom: hp(1.5),
//         borderColor: COLORS.grey,
//     },
//     headerView:{
//         position:'absolute',
//         top:hp(5),
//         left:wp(2)
//     }
// })
import React from 'react';
import { StyleSheet, View, TouchableOpacity, Image, Text } from 'react-native';
import { Button, Label } from '../../common';
import { useAuth, useLanguage } from '../../contexts';
import { COLORS, commonStyles, hp, SCREEN, TEXT_STYLE, wp } from '../../enums';

const AddProductScreen = ({ navigation }) => {
  const { t } = useLanguage();
  const { currentUser } = useAuth();

  return (
    <View style={styles.container}>
      {currentUser?.uid ? (
        <View style={styles.boxView}>
          <Label style={styles.addProductText}>{t('addYourProduct')}</Label>

          {/* Row of cards */}
          <View style={styles.cardRow}>
            {/* Real Estate Card (first now) */}
            <TouchableOpacity
              style={styles.card}
              onPress={() => navigation.navigate(SCREEN.ADD_HOUSE)}
            >
              <Image
                source={require('../../assets/images/house.png')}
                style={styles.cardImage}
              />
              <Text style={styles.cardText}>{t('realEstate')}</Text>
            </TouchableOpacity>

            {/* Vehicle Card */}
            <TouchableOpacity
              style={styles.card}
              onPress={() => navigation.navigate(SCREEN.ADD_CAR)}
            >
              <Image
                source={require('../../assets/images/vehicle.png')}
                style={styles.cardImage}
              />
              <Text style={styles.cardText}>{t('vehicles')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.boxView}>
          <Label style={styles.addProductText}>{t('loginToContinue')}</Label>
          <Button
            text={t('login')}
            style={styles.buttonView}
            onPress={() => navigation.navigate(SCREEN.LOGIN)}
          />
          <Button
            text={t('signUp')}
            style={styles.buttonView}
            onPress={() => navigation.navigate(SCREEN.REGISTER)}
          />
        </View>
      )}
    </View>
  );
};

export default AddProductScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    ...commonStyles.center,
  },
  boxView: {
    width: '90%',
    borderRadius: hp(1),
    ...commonStyles.shadow_5,
    backgroundColor: COLORS.black,
    alignItems: 'center',
    padding: hp(2),
  },
  addProductText: {
    ...TEXT_STYLE.bigTextBold,
    color: COLORS.white,
    fontSize: 17,
    marginBottom: hp(2),
    textAlign: 'center',
  },
  buttonView: {
    width: '80%',
    marginTop: hp(1),
  },
  cardRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: hp(2),
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: hp(1),
    alignItems: 'center',
    padding: hp(1.5), // ✅ more padding around image & text
    width: wp(35),
    ...commonStyles.shadow_5,
  },
  cardImage: {
    width: wp(20),
    height: hp(10),
    resizeMode: 'contain',
    marginBottom: hp(1.5),
  },
  cardText: {
    ...TEXT_STYLE.mediumTextBold,
    fontSize: 15, // ✅ fixed at 15px
    color: COLORS.black,
    textAlign: 'center',
  },
});
