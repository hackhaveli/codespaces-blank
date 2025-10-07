import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native'
import React, { useEffect, useState } from 'react'
import { Label, Layout, VectorIcon } from '../../common'
import { AppHeader, ReservationItem } from '../../components'
import { useApp, useAuth, useLanguage } from '../../contexts'
import { COLORS, commonStyles, FIREBASE_COLLECTION, hp, TEXT_STYLE } from '../../enums'
import { getCollectionDataWhereByOrder, getDocumentData, saveData } from '../../services'

const SaleRequestsScreen = ({ navigation }) => {
    const { t } = useLanguage()
    const { currentUser } = useAuth()
    const { sendNotification } = useApp()

    const [loading, setLoading] = useState(false)
    const [reservationData, setReservationData] = useState([])

    useEffect(() => {
        fetchReservations()
    }, [])

    const fetchReservations = async () => {
        setLoading(true)
        const data = await getCollectionDataWhereByOrder(FIREBASE_COLLECTION.RESERVATIONS, 'sellerId', currentUser?.uid)

        setReservationData(data)
        setLoading(false)
    }

    const handleConfirm = async (item) => {
        await saveData(FIREBASE_COLLECTION.RESERVATIONS, item?.documentId, { 
            status: 'confirmed',
            paymentCompleted: false,
            totalPrice: item?.totalPrice || 0
        })
        fetchReservations()

        const customData = await getDocumentData(FIREBASE_COLLECTION.USERS, item?.userId)
        if (customData?.fcmToken) {
            await sendNotification(
                t('reservationConfirmed'),
                currentUser?.name + ' ' + t('confirmedReservationFor') + ' ' + item?.listing?.name,
                customData?.fcmToken,
                item?.userId,
                'booking',
                currentUser?.uid,
            )
        }
    }

    const handleCancel = async (item) => {
        await saveData(FIREBASE_COLLECTION.RESERVATIONS, item?.documentId, { status: 'cancelled' })
        fetchReservations()

        const customData = await getDocumentData(FIREBASE_COLLECTION.USERS, item?.userId)
        if (customData?.fcmToken) {
            await sendNotification(
                t('reservationCancelled'),
                currentUser?.name + ' ' + t('cancelledReservationFor') + ' ' + item?.listing?.name,
                customData?.fcmToken,
                item?.userId,
                'booking',
                currentUser?.uid,
            )
        }
    }

    const renderItem = ({ item }) => (
        <ReservationItem item={item} showOptions={item?.status === 'pending'} onConfirm={handleConfirm} onCancel={handleCancel} />
    )

    const renderEmpty = () => (
        <View style={styles.emptyView}>
            <Label style={styles.emptyText}>{t('noReservationFound')}</Label>
        </View>
    )

    return (
        <Layout>
            <View style={styles.mainScreen}>

                <AppHeader
                    title={t('reservationRequests')}
                    leftComp={
                        <VectorIcon size={hp(2.3)} name='arrowleft' type='AntDesign' color={COLORS.black} onPress={() => navigation.goBack()} />
                    }
                />

                {loading ?
                    <View style={styles.loader}>
                        <ActivityIndicator color={COLORS.primary} />
                    </View>
                    :
                    <FlatList
                        bounces={false}
                        overScrollMode='never'
                        data={reservationData}
                        renderItem={renderItem}
                        ListEmptyComponent={renderEmpty}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.listStyle}
                    />
                }

            </View>
        </Layout>
    )
}

export default SaleRequestsScreen


const styles = StyleSheet.create({
    mainScreen: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    loader: {
        flex: 1,
        paddingBottom: hp(3),
        ...commonStyles.center,
    },
    listStyle: {
        flexGrow: 1,
        paddingHorizontal: '5%',
    },
    emptyView: {
        flex: 1,
        paddingBottom: hp(3),
        ...commonStyles.center,
    },
    emptyText: {
        ...TEXT_STYLE.bigTextMedium,
        color: COLORS.darkGrey,
    },
})
