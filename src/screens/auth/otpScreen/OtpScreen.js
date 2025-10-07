import { StyleSheet, View } from 'react-native'
import React, { useState } from 'react'
import { AppHeader } from '../../../components'
import OTPTextInput from 'react-native-otp-textinput'
import { useAuth, useLanguage } from '../../../contexts'
import { COLORS, hp, TEXT_STYLE, wp, SCREEN, TAB } from '../../../enums'
import { Button, Label, Layout, Scrollable, VectorIcon } from '../../../common'
import { handleResetStack, showFlash } from '../../../helpers'

const OtpScreen = ({ route, navigation }) => {
    const email = route?.params?.email;
    const isResetPassword = route?.params?.isResetPassword;
    const isEmailUpdate = route?.params?.isEmailUpdate; // <-- new param
    const phoneNumber = route?.params?.phoneNumber; // <-- for legacy users
    const { verifyOtp, verifyRestOtp, verifySendOtp } = useAuth();

    const { t } = useLanguage();
    const [code, setCode] = useState('');
    const [loading, setLoading] = useState(false);

    const handleOtp = async () => {
        if (code?.length !== 6) {
            showFlash(t('otpDigitError'), 'error');
            return;
        }

        try {
            setLoading(true);

            //  Reset Password OTP
            if (isResetPassword) {
                await verifyRestOtp(email, code);
                // navigation.navigate(SCREEN.RESET_PASSWORD);
                // showFlash(t('otpVerified'));

                //  Email Update OTP
            } else if (isEmailUpdate) {
                await verifySendOtp(email, code, phoneNumber);

                //  Normal registration/login OTP
            } else {
                await verifyOtp(email, code);
                // showFlash(t('otpVerified'));
                // navigation.navigate(SCREEN.LOGIN);
            }

            setLoading(false);

        } catch (error) {
            console.log('Error in handleOtp()', error);
            showFlash(t('somethingWentWrong'), 'error');
        } finally {
            setLoading(false);
        }
    };


    return (
        <Layout style={styles.container}>
            <AppHeader
                leftComp={
                    <VectorIcon size={hp(2.3)} name='arrowleft' type='AntDesign' color={COLORS.black} onPress={() => navigation.goBack()} />
                }
                title={t('verifyYourCode')}
            />
            <Scrollable style={styles.mainView}>
                <Label style={styles.otpText}>
                    {t('otpSentTo')}
                    <Label style={styles.numberText}>{email}</Label>
                </Label>

                <OTPTextInput
                    inputCount={6}
                    tintColor={COLORS.primary}
                    autoFocus
                    handleTextChange={setCode}
                    offTintColor={COLORS.grey}
                    containerStyle={styles.otpContainer}
                    textInputStyle={styles.inputStyle}
                />

            </Scrollable>

            <Button
                text={t('verifyCode')}
                isLoading={loading}
                onPress={handleOtp}
                style={styles.buttonView}
            />

        </Layout>
    );
};


export default OtpScreen

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    mainView: {
        paddingHorizontal: '5%',
        flex: 1,
    },
    verifyText: {
        ...TEXT_STYLE.bigTextSemiBold,
        alignSelf: 'center',
    },
    otpText: {
        textAlign: 'center',
        color: COLORS.primary,
        ...TEXT_STYLE.textMedium,
    },
    numberText: {
        ...TEXT_STYLE.text,
    },
    otpContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        paddingHorizontal: '5%',
        marginTop: hp(2),
        width: '100%',
        flexWrap: 'wrap',
    },
    inputStyle: {
        borderColor: COLORS.black,
        borderRadius: hp(1),
        borderWidth: 1,
        borderBottomWidth: 1.4,
        backgroundColor: COLORS.white,
        lineHeight: 20,
        fontSize: 18,
        textAlign: 'center',
        flex: 1,
        maxWidth: wp(12),
        height: hp(6),
        marginHorizontal: wp(0.8),
    },
    buttonView: {
        width: '90%',
        alignSelf: 'center',
        marginBottom: hp(3),
    },
})
