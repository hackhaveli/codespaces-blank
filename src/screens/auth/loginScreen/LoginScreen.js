import { StyleSheet, View } from 'react-native'
import React, { useState } from 'react'
import { showFlash } from '../../../helpers'
import { useAuth, useLanguage } from '../../../contexts'
import { COLORS, hp, SCREEN, KEYBOARD_TYPE } from '../../../enums'
import { Button, Input, Label, Layout, Scrollable } from '../../../common'
import EmailPromptModal from '../../../AutoValidators/EmailPromptModal'

const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [showLegacy, setShowLegacy] = useState(false)
  const [legacyPhone, setLegacyPhone] = useState('')
  const [showEmailModal, setShowEmailModal] = useState(false)
  const { t } = useLanguage()
  const { loginUser, legacyLogin, checkPhone } = useAuth()

  const validateForm = () => {
    if (!email?.trim()) {
      showFlash(t('enterEmailRequired'), 'error')
      return false
    }
    if (!password?.trim()) {
      showFlash(t('enterPasswordRequired'), 'error')
      return false
    }
    return true
  }

  const handleLogin = async () => {
    if (!validateForm()) return
    setLoading(true)
    try {
      await loginUser(email, password)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleLegacyLogin = async () => {
    if (!legacyPhone?.trim()) {
      showFlash(t('enterPhoneNumberRequired'), 'error')
      return
    }
    if (!password?.trim()) {
      showFlash(t('enterPasswordRequired'))
      return
    }
    setLoading(true)
    try {
      if (typeof checkPhone === 'function') {
        const exists = await checkPhone(legacyPhone)
        if (!exists) {
          showFlash(t('phoneNotFound'), 'error')
          return
        }
      }

      const res = await legacyLogin(legacyPhone, password)
      if (res?.legacy) {
        setShowEmailModal(true)
        showFlash(t('pleaseAddEmailForNextLogin'), 'info')
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleForgot = () => {
    navigation.navigate(SCREEN.FORGOT_PASSWORD)
  }

  return (
    <Layout style={styles.container}>
      <Scrollable contentContainerStyle={styles.scrollContainer}>
        {/* Header */}
        <View style={styles.header}>
          <Label style={styles.title}>{t('login')}</Label>
        </View>
        <View style={styles.layout}>
          <Label style={styles.text}>{t('tagline')}</Label>
        </View>

        {/* Main Content */}
        <View style={styles.content}>
          {!showLegacy ? (
            <>
              {/* Email Input */}
              <View style={styles.inputContainer}>
                <Input
                  placeholder={t('enterYourEmail')}
                  value={email}
                  onChange={setEmail}
                  keyboard={KEYBOARD_TYPE.EMAIL}
                  autoCapitalize="none"
                  style={styles.input}
                  inputStyle={styles.inputText}
                />
              </View>

              {/* Password Input */}
              <View style={styles.inputContainer}>
                <Input
                  placeholder={t('enterPassword')}
                  isPassword
                  value={password}
                  onChange={setPassword}
                  style={styles.input}
                  inputStyle={styles.inputText}
                />
              </View>

              {/* Forgot Password */}
              <Label style={styles.forgotPassword} onPress={handleForgot}>
                {t('forgotPassword')}
              </Label>

              {/* Login Button */}
              <Button
                text={t('login')}
                isLoading={loading}
                onPress={handleLogin}
                style={styles.loginButton}
              />

            </>
          ) : (
            <>
              {/* Back to Email Login */}
              <Label style={styles.backToEmail} onPress={() => setShowLegacy(false)}>
                ← {t('withEmail')}
              </Label>

              {/* Legacy Info */}
              <Label style={styles.legacyInfo}>{t('')}</Label>

              {/* Phone Input */}
              <View style={styles.inputContainer}>
                <Input
                  placeholder={t('phone')}
                  value={legacyPhone}
                  onChange={setLegacyPhone}
                  keyboard={KEYBOARD_TYPE.PHONE_PAD}
                  style={styles.input}
                  inputStyle={styles.inputText}
                />
              </View>

              {/* Password Input */}
              <View style={styles.inputContainer}>
                <Input
                  placeholder={t('enterPassword')}
                  isPassword
                  value={password}
                  onChange={setPassword}
                  style={styles.input}
                  inputStyle={styles.inputText}
                />
              </View>

              {/* Login Button */}
              <Button
                text={t('login')}
                isLoading={loading}
                onPress={handleLegacyLogin}
                style={styles.loginButton}
              />
            </>
          )}

          {/* Sign Up Link */}
          <View style={styles.signupContainer}>
            <Label style={styles.signupText}>
              {t('doNotHaveAnAccount')}{' '}
              <Label style={styles.signupLink} onPress={() => navigation.navigate(SCREEN.REGISTER)}>
                {t('signUp')}
              </Label>
            </Label>
          </View>
        </View>
      </Scrollable>

      {/* Email prompt after legacy login */}
      <EmailPromptModal
        visible={showEmailModal}
        onClose={() => setShowEmailModal(false)}
        titleText={t('addYourEmail')}
        messageText={t('emailMissingMessage')}
        warningText={t('emailWarning')}
      />
    </Layout>
  )
}

export default LoginScreen

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 40,
    paddingVertical: hp(5),
  },
  layout: {
    alignItems: 'center',
    marginBottom: hp(4),
  },
  text: {
    fontSize: 13.5,
    color: COLORS.black,
    textAlign: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: hp(6),
    marginTop: hp(19),
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.black,
    textAlign: 'center',
  },
  content: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 320,
    alignSelf: 'center',
  },
  inputContainer: {
    width: '100%',
    marginBottom: hp(2.5),
  },
  input: {
    minHeight: hp(5),
    paddingVertical: hp(1),
    paddingHorizontal: 14,
    borderRadius: hp(5),
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 5,
    marginBottom: 0,
  },
  inputText: {
    fontSize: 13,
    color: COLORS.black,
  },
  forgotPassword: {
    fontSize: 13,
    color: COLORS.primary,
    textAlign: 'right',
    alignSelf: 'flex-end',
    marginBottom: hp(2.5),
  },
  loginButton: {
    width: '60%',
    height: hp(6),
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    marginBottom: hp(1.5),
  },
  backToEmail: {
    fontSize: 14,
    color: COLORS.primary,
    textAlign: 'left',
    alignSelf: 'flex-start',
    marginBottom: hp(1.5),
    
  },
  legacyInfo: {
    fontSize: 13,
    color: COLORS.darkGrey,
    textAlign: 'center',
    marginBottom: hp(1.5),
    lineHeight: 18,
  },
  signupContainer: {
    marginTop: hp(2.5),
    alignItems: 'center',
  },
  signupText: {
    fontSize: 13,
    color: COLORS.black,
    textAlign: 'center',
  },
  signupLink: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
})
