import { StyleSheet, View } from 'react-native'
import React, { useState } from 'react'
import { COLORS, hp } from '../../enums'
import { showFlash } from '../../helpers'
import { AppHeader } from '../../components'
import { useAuth, useLanguage } from '../../contexts'
import { Button, Input, Label, Layout, Scrollable, VectorIcon } from '../../common'

const ForgotPasswordScreen = ({ navigation }) => {
    const { t } = useLanguage()
    const [loading, setLoading] = useState(false)
    const [email, setEmail] = useState('')

    const { sendRestOtp } = useAuth() // should now accept email

    const handleForgot = async () => {
        if (!email.trim()) {
            showFlash(t('enterEmailRequired'))
            return
        }

        // Optional: simple email regex validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailRegex.test(email)) {
            showFlash(t('invalidEmail'))
            return
        }

        setLoading(true)
        try {
            await sendRestOtp(email) // send OTP to email
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    return (
        <Layout>
            <View style={styles.mainScreen}>

                <AppHeader
                    title={t('forgotHeading')}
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

                <View style={styles.layout}>
                    <Scrollable hasInput containerStyle={styles.mainView}>
                        <Input
                            placeholder={t('enterYourEmail')}
                            title={t("email")}
                            value={email}
                            onChange={setEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                        />
                    </Scrollable>

                    <Button
                        text={t('sendOtp')}
                        isLoading={loading}
                        onPress={handleForgot}
                        style={styles.buttonView}
                    />
                </View>

            </View>
        </Layout>
    )
}

export default ForgotPasswordScreen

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
