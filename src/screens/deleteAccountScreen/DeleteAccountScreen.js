import { StyleSheet, View } from 'react-native'
import React, { useState } from 'react'
import { SVG } from '../../assets/svgs'
import { AppHeader } from '../../components'
import { COLORS, hp, TEXT_STYLE } from '../../enums'
import { useAuth, useLanguage } from '../../contexts'
import { Button, Input, Label, Layout, Scrollable, VectorIcon } from '../../common'
import { showFlash } from '../../helpers'

const size = hp(15)

const DeleteAccountScreen = ({ navigation }) => {
    const { t } = useLanguage()
    const { deleteAccount } = useAuth()
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)

    const handleDelete = async () => {

        if (!password?.trim()) {
            showFlash(t('enterPasswordRequired'))
            return
        }

        setLoading(true)
        await deleteAccount(password)
        setLoading(false)
    }

    return (
        <Layout>
            <View style={styles.mainScreen}>

                <AppHeader
                    title={t('deleteAccount')}
                    leftComp={
                        <VectorIcon size={hp(2.3)} name='arrowleft' type='AntDesign' color={COLORS.black} onPress={() => navigation.goBack()} />
                    }
                />

                <View style={styles.layout}>
                    <Scrollable hasInput>

                        <SVG.Warning height={size} width={size} style={styles.iconStyle} />

                        <Label style={styles.heading}>{t('sureDeleteAccount')}</Label>

                        <Input
                            isPassword
                            value={password}
                            title={t('password')}
                            onChange={setPassword}
                            placeholder={t('enterPassword')}
                        />

                    </Scrollable>

                    <Button
                        text={t('delete')}
                        isLoading={loading}
                        onPress={handleDelete}
                        style={styles.buttonStyle}
                    />

                </View>

            </View>
        </Layout>
    )
}

export default DeleteAccountScreen

const styles = StyleSheet.create({
    mainScreen: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    iconStyle: {
        alignSelf: 'center',
        marginBottom: hp(2.5),
    },
    heading: {
        ...TEXT_STYLE.bigTextMedium,
        textAlign: 'center',
        color: COLORS.black_2,
        marginBottom: hp(2),
    },
    layout: {
        flex: 1,
        paddingHorizontal: '5%',
    },
    buttonStyle: {
        marginVertical: hp(2),
        backgroundColor: COLORS.red,
    },
})
