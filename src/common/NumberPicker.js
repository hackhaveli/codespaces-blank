import { StyleSheet, View, TextInput, Text } from 'react-native'
import React, { useState, memo } from 'react'
import Pressable from './Pressable'
import { isIOS } from '../helpers'
import VectorIcon from './VectorIcon'
import { useLanguage } from '../contexts'
import { CountryPicker } from 'react-native-country-codes-picker'
import { COLORS, commonStyles, hp, KEYBOARD_TYPE, TEXT_STYLE, wp } from '../enums'

const NumberPicker = ({ code, setCode, number, setNumber, hideLimit, title }) => {
  const [show, setShow] = useState(false)

  const { t } = useLanguage()

  const handleCountryPick = (item) => {
    setCode(item?.dial_code)
    setShow(false)
  }


  return (
    <>
      <View style={styles.inputContainer}>

        <Pressable style={styles.pickerButton} onPress={() => setShow(true)}>
          <Text style={styles.codeText}>{code}</Text>
          <View>
            <VectorIcon size={hp(1.5)} name='down' type='AntDesign' color={COLORS.black} />
          </View>
        </Pressable>

        <TextInput
          maxLength={10}
          value={number}
          style={styles.inputStyle}
          cursorColor={COLORS.grey}
          placeholder={title || t('enterYourPhoneNumber')}
          onChangeText={(x) => setNumber(x)}
          keyboardType={KEYBOARD_TYPE.NUMERIC}
          placeholderTextColor={COLORS.darkGrey}
        />
        {!hideLimit && <Text style={[styles.limitText, { color: number.length == 10 ? COLORS.primary : "" }]}>{number?.length}/10</Text>}

      </View>

      <CountryPicker
        show={show}
        style={styles.pickerStyle}
        onBackdropPress={() => setShow(false)}
        pickerButtonOnPress={handleCountryPick}
      />
    </>
  )
}

export default memo(NumberPicker)

const styles = StyleSheet.create({

  inputContainer: {
    height: hp(6),
    width: '100%',
    borderRadius: hp(1),
    paddingHorizontal: '5%',
    ...commonStyles.horizontalView,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
    borderColor: COLORS.primary,

    marginBottom: hp(0.5),
    marginTop: hp(1),
  },
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: '3%',
    gap: wp(1.5)
  },

  codeText: {
    ...TEXT_STYLE.textMedium,
    color: COLORS.primary,
  },
  inputStyle: {
    color: COLORS.black,
    flex: 1,
    top: 0,
    borderLeftWidth: 1,
    borderLeftColor: COLORS.black,
    paddingVertical: 0,
    paddingLeft: 12,
    // marginTop: hp(0.4),
    ...TEXT_STYLE.text,
    marginBottom: isIOS() ? hp(0) : -4,
    fontSize: 13,
  },

  input: {
    flex: 1,
    marginBottom: 1,
    fontSize: 14,
    color: COLORS.darkGrey,
    justifyContent: 'center',
  },
  limitText: {
    ...TEXT_STYLE.smallTextMedium,
    color: COLORS.darkGrey,
    textAlign: 'right',
    paddingRight: '3%',
  },

  pickerStyle: {
    modal: {
      height: '60%',
      backgroundColor: COLORS.white,
    },
    textInput: {
      paddingHorizontal: 12,
      height: 48,
      color: COLORS.black,
      backgroundColor: COLORS.grey,
    },
    dialCode: {
      ...TEXT_STYLE.textMedium,
      color: COLORS.primary,
    },
    countryName: {
      ...TEXT_STYLE.textMedium,
      color: COLORS.darkGrey,
    },
    countryButtonStyles: {
      backgroundColor: COLORS.white,
      borderRadius: 0,
      borderBottomWidth: 1,
      borderBottomColor: COLORS.darkGrey,
      marginBottom: 0,
    },
  },
})