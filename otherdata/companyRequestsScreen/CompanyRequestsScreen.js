import { FlatList, StyleSheet, View, Linking } from 'react-native'
import React, { useEffect, useState } from 'react'
import { saveData } from '../../services'
import { AppHeader } from '../../components'
import { useLanguage } from '../../contexts'
import { Button, Label, Layout, VectorIcon } from '../../common'
import firestore from '@react-native-firebase/firestore'
import { COLORS, FIREBASE_COLLECTION, TEXT_STYLE, commonStyles, hp } from '../../enums'

const CompanyRequestsScreen = ({ navigation }) => {
    const [requests, setRequests] = useState([])
    const { t } = useLanguage()

    useEffect(() => {
        const unsubscribe = firestore()
            .collection(FIREBASE_COLLECTION.USERS)
            .where('approvalStatus', 'in', ['pending', 'rejected'])
            .onSnapshot(snapshot => {
                const data = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data(),
                }))

                // Sort by createdAt descending
                const sorted = data.sort((a, b) => {
                    const aTime = a.createdAt?.toDate?.()?.getTime?.() || 0
                    const bTime = b.createdAt?.toDate?.()?.getTime?.() || 0
                    return bTime - aTime
                })

                setRequests(sorted)
            })

        return () => unsubscribe()
    }, [])

    const updateStatus = async (userId, status) => {
        await saveData(FIREBASE_COLLECTION.USERS, userId, { approvalStatus: status })
    }

    const renderItem = ({ item }) => (
        <View style={styles.card}>
            <Label style={styles.name}>{item.name || 'No Name'}</Label>
            <Label>{t('whatsApp')}: {item.whatsappNumber || t('notProvided')}</Label>

            {/* {item.facebookPageLink ? (
                <Label
                    style={styles.link}
                    onPress={() => Linking.openURL(item?.facebookPageLink)}
                >
                    {t('facebookPage')}
                </Label>
            ) : (
                <Label>{t('facebookPage')}: {t('notProvided')}</Label>
            )} */}

            <Label>{t('status')}: {item.approvalStatus}</Label>

            {item?.approvalStatus === 'pending' ? (
                <View style={styles.actions}>
                    <Button
                        text={t('approve')}
                        onPress={() => updateStatus(item?.id, 'approved')}
                        style={styles.button}
                    />
                    <Button
                        text={t('reject')}
                        onPress={() => updateStatus(item?.id, 'rejected')}
                        style={styles.redButton}
                    />
                </View>
            ) : (
                <Label style={styles.rejectedLabel}>{t('thisRequestIsRejected')}</Label>
            )}
        </View>
    )

    const renderEmpty = () => (
        <View style={styles.emptyView}>
            <Label>{t('noRequestsYet')}</Label>
        </View>
    )

    return (
        <Layout>

            <View style={styles.container}>
                <AppHeader
                    title={t('companyRequests')}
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

                <FlatList
                    data={requests}
                    bounces={false}
                    overScrollMode='never'
                    renderItem={renderItem}
                    ListEmptyComponent={renderEmpty}
                    keyExtractor={(item) => item?.id}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.listStyle}
                />
            </View>
        </Layout>
    )
}

export default CompanyRequestsScreen

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background
    },
    listStyle: {
        flexGrow: 1,
        paddingBottom: hp(2),
        paddingHorizontal: '5%',
    },
    card: {
        backgroundColor: COLORS.white,
        borderRadius: hp(1),
        padding: hp(2),
        marginVertical: hp(1),
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 2,
        elevation: 3
    },
    name: {
        ...TEXT_STYLE.bigTextBold,
        color: COLORS.primary,
        marginBottom: hp(1)
    },
    link: {
        color: COLORS.blue,
        textDecorationLine: 'underline',
        marginVertical: hp(0.5)
    },
    actions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: hp(1.5)
    },
    button: {
        height: hp(5),
        width: '48%',
    },
    redButton: {
        height: hp(5),
        width: '48%',
        backgroundColor: COLORS.red,
    },
    rejectedLabel: {
        color: COLORS.red,
        marginTop: hp(1),
        fontStyle: 'italic',
    },
    emptyView: {
        flex: 1,
        ...commonStyles.center,
    },
})
