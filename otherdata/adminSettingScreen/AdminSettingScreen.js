import { StyleSheet, View } from 'react-native'
import React, { useState } from 'react'
import { AppHeader } from '../../components'
import { IMAGES } from '../../assets/images'
import { useAuth, useLanguage } from '../../contexts'
import { COLORS, commonStyles, hp, SCREEN, TEXT_STYLE, wp } from '../../enums'
import { Button, Image, Label, LanguageModal, Layout, Pressable, VectorIcon } from '../../common'
import OptimizedImage from '../../components/OptimizedImage'

const AdminSettingScreen = ({ navigation }) => {
    const { t } = useLanguage()
    const { currentUser, logoutUser } = useAuth()
    const [showModal, setShowModal] = useState(false)

    const handlePress = () => {
        logoutUser()
    }

    return (
        <Layout style={styles.container}>

            <AppHeader
                title={t('settings')}
                leftComp={
                    <VectorIcon size={hp(2.3)} name='arrowleft' type='AntDesign' color={COLORS.black} onPress={() => navigation.goBack()} />
                }
            />

            <View style={styles.layout}>
<OptimizedImage
  imageData={currentUser?.profileImage || IMAGES.DUMMMY}
  style={styles.imageStyle}
/>
                <Label style={styles.nameText}>{currentUser?.name || 'Guest User'}</Label>
                <Label style={styles.gmailText}>{currentUser?.phoneNumber}</Label>

                <Pressable style={styles.myHouseContainer} onPress={() => setShowModal(true)}>
                    <Label style={styles.carlistening}>{t('language')}</Label>
                    <VectorIcon size={hp(2.3)} name='chevron-right' type='Octicons' color={COLORS.primary} />
                </Pressable>

                <Pressable style={styles.myHouseContainer} onPress={() => navigation.navigate(SCREEN.COMPANY_REQUEST)}>
                    <Label style={styles.carlistening}>{t('companyRequests')}</Label>
                    <VectorIcon size={hp(2.3)} name='chevron-right' type='Octicons' color={COLORS.primary} />
                </Pressable>

                <Pressable style={styles.myHouseContainer} onPress={() => navigation.navigate(SCREEN.COMPANIES)}>
                    <Label style={styles.carlistening}>{t('approvedCompanies')}</Label>
                    <VectorIcon size={hp(2.3)} name='chevron-right' type='Octicons' color={COLORS.primary} />
                </Pressable>

                <LanguageModal visible={showModal} onClose={() => setShowModal(false)} />
            </View>

            <Button
                onPress={handlePress}
                style={styles.buttonView}
                text={currentUser?.uid ? t('logout') : t('login')}
            />

        </Layout>
    )
}

export default AdminSettingScreen

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    layout: {
        flex: 1,
        paddingHorizontal: '5%',
    },
    nameText: {
        textAlign: 'center',
        ...TEXT_STYLE.textBold,
        fontSize: 16,
    },
    imageStyle: {
        height: hp(11),
        width: hp(11),
        borderRadius: hp(10),
        marginVertical: hp(1),
        alignSelf: 'center',
    },
    gmailText: {
        textAlign: 'center',
    },
    myHouseContainer: {
        paddingHorizontal: wp(4),
        paddingVertical: hp(1.5),
        borderRadius: hp(1),
        ...commonStyles.shadow_3,
        backgroundColor: COLORS.white,
        marginVertical: hp(1),
        ...commonStyles.justifyView,
    },
    carlistening: {
        ...TEXT_STYLE.bigTextBold,
        color: COLORS.primary,
    },
    buttonView: {
        width: '90%',
        alignSelf: 'center',
        marginBottom: hp(2),
    },
})
