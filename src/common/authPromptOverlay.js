// common/AuthPromptOverlay.js
import React from 'react'
import { View, Text, Pressable } from 'react-native'
import Entypo from 'react-native-vector-icons/Entypo'
import { useLanguage } from '../contexts'
import { COLORS, hp, SCREEN, wp } from '../enums'
import Button from './Button'

const AuthPromptOverlay = ({ visible, onClose, navigation }) => {

  const { t } = useLanguage();

  if (!visible) return null

  return (
    <View style={{
      justifyContent: 'center',
      alignItems: 'center',
      position: "absolute",
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.5)',
      zIndex: 1100,
      height: hp(100),
      width: wp(100)
    }}>
      <View style={{
        gap: hp(2),
        maxWidth: wp(75),
        paddingHorizontal: wp(6),
        borderRadius: 10,
        paddingVertical: wp(5),
        backgroundColor: COLORS.white,
        justifyContent: 'center',
        alignItems: 'center'
      }}>
        <Pressable onPress={onClose} style={{ right: 0, position: 'absolute', top: 0, margin: 10 }}  >
          <Entypo
            name="circle-with-cross"
            size={30}
          />
        </Pressable>
        <Text style={{
          textAlign: 'center',
          color: COLORS.darkGrey,
          fontWeight: "600",
          fontSize: 16,
          marginTop: 10,
        }}>
          {t("toAccessFurtherPlease")}
        </Text>

        <View style={{
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: hp(0.5)
        }}>
          <Button
            text={t("login")}
            style={{ paddingHorizontal: wp(20) }}
            onPress={() => {
              onClose()
              navigation.navigate(SCREEN.LOGIN);
            }}
          />
          <Text style={{ fontWeight: "600", color: COLORS.darkGrey }}>{t("OR")}</Text>
          <Button
            text={t("signUp")}
            style={{ paddingHorizontal: wp(20) }}
            onPress={() => {
              onClose()
              navigation.navigate(SCREEN.REGISTER)
            }}
          />
        </View>
      </View>
    </View>
  )
}

export default AuthPromptOverlay
