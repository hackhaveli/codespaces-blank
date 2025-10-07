import { StyleSheet, View } from 'react-native'
import React, { useState } from 'react'
import { AppHeader } from '../../../components'
import { useAuth, useLanguage } from '../../../contexts'
import { showFlash, validateEmail } from '../../../helpers'
import { COLORS, hp, SCREEN } from '../../../enums'
import { Button, Input, Label, Layout, Scrollable, VectorIcon } from '../../../common';

const RegisterScreen = ({ navigation, route }) => {
    const isMigration = route?.params?.isMigration
    const phoneNumber = route?.params?.phoneNumber
    
    const [name, setName] = useState('')
    const [password, setPassword] = useState('')
    const [email, setEmail] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const { t } = useLanguage()
    const { registerUser, migrateLegacyUser } = useAuth()

    const validateForm = () => {
        if (!isMigration && !name.trim()) {
            showFlash(t('enterNameRequired'), 'error')
            return false
        }
        if (!email.trim()) {
            showFlash(t('enterEmailRequired'), 'error')
            return false
        }
        if (!validateEmail || !validateEmail(email)) {
            showFlash(t('invalidEmailFormat'), 'error')
            return false
        }
        if (!password.trim()) {
            showFlash(t('enterPasswordRequired'), 'error')
            return false
        }
        if (!isMigration) {
            if (!confirmPassword.trim()) {
                showFlash(t('enterConfirmPasswordRequired'), 'error')
                return false
            }
            if (password !== confirmPassword) {
                showFlash(t('passwordMatchError'), 'error')
                return false
            }
        }
        return true
    }

    const handleRegister = async () => {
        if (!validateForm()) return
        setLoading(true)
        try {
            if (isMigration) {
                // Legacy user adding email
                await migrateLegacyUser(phoneNumber, email, password)
            } else {
                // New user registration
                await registerUser(name, email, password)
            }
        } catch (error) {
            console.log('error in handleRegister()', error)
        } finally {
            setLoading(false)
        }
    }

    return (
        
        
        <Layout style={styles.container}>
            <AppHeader
                title={isMigration ? t('addYourEmail') : t('signUp')}
                leftComp={
                    <VectorIcon
                        size={hp(2.3)}
                        name='arrowleft'
                        type='AntDesign'
                        color={COLORS.black}
                        onPress={() => navigation.goBack()}
                    />
                }
            />
            <Scrollable hasInput containerStyle={styles.scrollContainer}>
                <View style={styles.content}>
                    {!isMigration && (
                        <View style={styles.inputContainer}>
                            <Input
                                placeholder={t('enterYourName')}
                                value={name}
                                onChange={setName}
                                style={styles.input}
                                inputStyle={styles.inputText}
                            />
                        </View>
                    )}

                    <View style={styles.inputContainer}>
                        <Input
                            placeholder={t('enterYourEmail')}
                            value={email}
                            onChange={setEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            autoComplete="email"
                            style={styles.input}
                            inputStyle={styles.inputText}
                        />
                    </View>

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

                    {!isMigration && (
                        <View style={styles.inputContainer}>
                            <Input
                                placeholder={t('confirmPassword')}
                                isPassword
                                value={confirmPassword}
                                onChange={setConfirmPassword}
                                style={styles.input}
                                inputStyle={styles.inputText}
                            />
                        </View>
                    )}
                </View>
            </Scrollable>

            <View style={styles.bottomView}>
                <Button
                    style={styles.button}
                    isLoading={loading}
                    text={isMigration ? t('addEmail') : t('register')}
                    onPress={handleRegister}
                />
                
                
                <Label style={styles.bottomText}>
                    {t('alreadyHaveAnAccount')}{' '}
                    <Label
                        style={styles.bottomLink}
                        onPress={() => navigation.navigate(SCREEN.LOGIN)}
                    >
                        {t('login')}
                    </Label>
                </Label>
            </View>
        </Layout>
        
    )
}

export default RegisterScreen

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.white,
        paddingTop: hp(10),
    },
    scrollContainer: {
        flexGrow: 1,
        justifyContent: 'center',
        paddingHorizontal: 40,
        paddingVertical: hp(5),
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
    },
    inputText: {
        fontSize: 13,
        color: COLORS.black,
    },
    bottomView: {
        alignItems: 'center',
        marginBottom: hp(2.5),
    },
    button: {
        width: '60%',
        height: hp(6),
        borderRadius: 16,
        backgroundColor: COLORS.primary,
        marginBottom: hp(1.5),
    },
    bottomText: {
        fontSize: 13,
        color: COLORS.black,
        textAlign: 'center',
    },
    bottomLink: {
        fontSize: 13,
        color: COLORS.primary,
        fontWeight: '600',
        textDecorationLine: 'underline',
    },
})
