import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native'
import React, { useEffect, useState } from 'react'
import { useAuth, useLanguage } from '../../contexts'
import { Label, Layout, VectorIcon } from '../../common'
import { paginateFirestoreCollection } from '../../services'
import { AppHeader, NotificationItem } from '../../components'
import { COLORS, commonStyles, FIREBASE_COLLECTION, hp, TEXT_STYLE } from '../../enums'
const NotificationsScreen = ({ navigation }) => {
    const { t } = useLanguage()
    const { currentUser } = useAuth()

    const [notifications, setNotifications] = useState([])
    const [loading, setLoading] = useState(false)
    const [lastDoc, setLastDoc] = useState(null)
    const [isListEnd, setIsListEnd] = useState(false)
    const [paginationLoading, setPaginationLoading] = useState(false)

    useEffect(() => {
        fetchNotifications(false)
    }, [])

    const fetchNotifications = async (isPagination = false) => {
        if (!currentUser?.uid) return

        if (isPagination && (paginationLoading || isListEnd)) return

        isPagination ? setPaginationLoading(true) : setLoading(true)

        try {

            const { data, lastVisible, isEnd } = await paginateFirestoreCollection({
                collectionPath: FIREBASE_COLLECTION.NOTIFICATIONS,
                whereField: 'userId',
                whereValue: currentUser?.uid,
                orderByField: 'createdAt',
                pageSize: 18,
                lastDoc: isPagination ? lastDoc : null,
            })

            if (isPagination) {
                setNotifications(prev => [...prev, ...data])
            } else {
                setNotifications(data)
            }

            setLastDoc(lastVisible)
            setIsListEnd(isEnd)

            isPagination ? setPaginationLoading(false) : setLoading(false)

        } catch (error) {
            console.log('Error in fetchNotifications():', error)
        } finally {
            isPagination ? setPaginationLoading(false) : setLoading(false)
        }
    }

    const renderEmpty = () => (
        <View style={styles.emptyView}>
            <VectorIcon name="bell-outline" type="MaterialCommunityIcons" size={hp(25)} color={'gray'} />
            <Label style={styles.emptyLabel}>{t('noNotificationsFound')}</Label>
        </View>
    )

    return (
        <Layout>

        <View style={styles.mainScreen}>
            <AppHeader
                title={t('notifications')}
                leftComp={<VectorIcon size={hp(2.3)} name='arrowleft' type='AntDesign' color={COLORS.black} onPress={() => navigation.goBack()} />}
                />

            {loading ?
                <View style={styles.emptyView}>
                    <ActivityIndicator color={COLORS.primary} />
                </View>
                :
                <FlatList
                bounces={false}
                data={notifications}
                overScrollMode='never'
                ListEmptyComponent={renderEmpty}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.listStyle}
                keyExtractor={(_, index) => index?.toString()}
                renderItem={({ item, index }) => <NotificationItem item={item} noBorder={index === notifications?.length - 1} />}
                onEndReached={() => {
                    fetchNotifications(true)
                }}
                onEndReachedThreshold={0.5}
                ListFooterComponent={
                    paginationLoading ? (
                        <ActivityIndicator color={COLORS.primary} style={{ marginVertical: hp(1) }} />
                    ) : null
                }
                />
            }

        </View>
            </Layout>
    )
}

export default NotificationsScreen

const styles = StyleSheet.create({
    mainScreen: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    listStyle: {
        flexGrow: 1,
    },
    emptyView: {
        flex: 1,
        ...commonStyles.center,
        paddingBottom: hp(3),
    },
    emptyLabel: {
        ...TEXT_STYLE.bigTextMedium,
        color: COLORS.darkGrey,
    },
})
