import { StyleSheet, View } from 'react-native'
import React, { useState } from 'react'
import { COLORS, hp } from '../../enums'
import { AppHeader } from '../../components'
import { useAuth, useLanguage } from '../../contexts'
import { showFlash, validatePassword } from '../../helpers'
import { Button, Input, Layout, Scrollable, VectorIcon } from '../../common'

const ResetPasswordScreen = ({ navigation, route }) => {
    const email = route?.params?.email;

    const { t } = useLanguage()
    const { changePassword } = useAuth()
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [confirmPassword, setConfirmPassword] = useState('')


    const handleReset = async () => {

        if (!email) {
            showFlash(t('enterEmailRequired'))
            return
        }

        if (!password.trim() || !confirmPassword.trim()) {
            showFlash(t('pleaseEnterPassword'))
            return
        }

        // if (!validatePassword(password)) {
        //     showFlash(t('weekPasswordError'))
        //     return
        // }

        if (password !== confirmPassword) {
            showFlash(t('passwordMatchError'))
            return
        }

        try {
            setLoading(true)
            await changePassword(email, password)
            setLoading(false)
        } catch (error) {
            console.log(error)
        }
    }

    return (
        <Layout>
            <View style={styles.mainScreen}>

                <AppHeader
                    title={t('restPassword')}
                    leftComp={
                        <VectorIcon size={hp(2.3)} name='arrowleft' type='AntDesign' color={COLORS.black} onPress={() => navigation.goBack()} />
                    }
                />

                <View style={styles.layout}>

                    <Scrollable hasInput>

                        <Input
                            isPassword
                            value={password}
                            title={t('password')}
                            onChange={setPassword}
                            placeholder={t('enterPassword')}
                        />

                        <Input
                            isPassword
                            value={confirmPassword}
                            title={t('confirmPassword')}
                            onChange={setConfirmPassword}
                            placeholder={t('enterPassword')}
                        />

                    </Scrollable>

                    <Button
                        text={t('reset')}
                        isLoading={loading}
                        onPress={handleReset}
                        style={styles.buttonView}
                    />

                </View>

            </View>
        </Layout>
    )
}

export default ResetPasswordScreen

const styles = StyleSheet.create({
    mainScreen: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    layout: {
        flex: 1,
        paddingHorizontal: '5%',
    },
    buttonView: {
        marginBottom: hp(2),
    },
})
