import { Modal, View, StyleSheet } from 'react-native'
import React from 'react'
import Label from './Label'
import Pressable from './Pressable'
import { COLORS, hp } from '../enums'
import { useLanguage } from '../contexts'

const LanguageModal = ({ visible, onClose }) => {
  const { t, currentLanguage, changeLanguage } = useLanguage()

  const Language = ({ title, value }) => {
    const isSelected = currentLanguage === value
    return (
      <Pressable
        style={styles.button}
        onPress={() => {
          changeLanguage(value)
          onClose()  // Modal ko close karna
        }}
      >
        <Label style={{ color: isSelected ? COLORS.primary : COLORS.grey }}>
          {title}
        </Label>
      </Pressable>
    )
  }  

  return (
    <Modal
      transparent={true}
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          <Label variant='h4s' style={styles.title}>{t('selectLanguage')}</Label>

          <Language title={'English'} value={'en'} />
          <Language title={'French'} value={'fr'} />
          {/* <Language title={'Spanish'} value={'es'} /> */}

          <Pressable onPress={onClose} style={styles.closeButton}>
            <Label variant='h5m' color={COLORS.primary}>{t('close')}</Label>
          </Pressable>
        </View>
      </View>
    </Modal>
  )
}

export default LanguageModal

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: COLORS.black_60,
  },
  modalContainer: {
    marginHorizontal: '5%',
    paddingVertical: hp(2),
    backgroundColor: 'white',
    borderRadius: 10,
    alignItems: 'center',
  },
  title: {
    marginBottom: 20,
  },
  button: {
    paddingHorizontal: '2%',
    marginVertical: hp(0.7),
  },
  closeButton: {
    marginTop: hp(1.5),
  },
})
