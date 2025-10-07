import { StyleSheet, View, RefreshControl, ScrollView } from 'react-native'
import React, { useEffect, useState, useCallback } from 'react'
import { useLanguage } from '../../contexts'
import { formatNumber } from '../../helpers'
import { AppHeader, StatView } from '../../components'
import { Label, Layout, VectorIcon } from '../../common'
import { getCollectionData, getCollectionDataWhere } from '../../services'
import { hp, wp, COLORS, TEXT_STYLE, SCREEN, FIREBASE_COLLECTION } from '../../enums'

const DashboardScreen = ({ navigation }) => {
    const { t } = useLanguage()

    const [callClicks, setCallClicks] = useState(0)
    const [whatsAppClicks, setWhatsAppClicks] = useState(0)
    const [feedbacks, setFeedbacks] = useState(0)
    const [totalCars, setTotalCars] = useState(0)
    const [totalHouses, setTotalHouses] = useState(0)
    const [requests, setRequests] = useState(0)
    const [approved, setApproved] = useState(0)
    const [refreshing, setRefreshing] = useState(false)
    const [rentalCars, setRentalCars] = useState(0)
    const [rentalHouses, setRentalHouses] = useState(0)

    useEffect(() => {
        fetchAllStats()
    }, [])

    const fetchAllStats = async () => {
        try {
            const [
                callLogs,
                whatsappLogs,
                reviews,
                cars,
                houses,
                requestsArray,
                rentalCarsArray,
                rentalHousesArray,
                approvedArray,
            ] = await Promise.all([
                getCollectionDataWhere(FIREBASE_COLLECTION.INTERACTION_LOGS, 'type', 'call'),
                getCollectionDataWhere(FIREBASE_COLLECTION.INTERACTION_LOGS, 'type', 'whatsapp'),
                getCollectionData(FIREBASE_COLLECTION.REVIEWS),
                getCollectionData(FIREBASE_COLLECTION.CARS),
                getCollectionData(FIREBASE_COLLECTION.HOUSES),
                getCollectionDataWhere(FIREBASE_COLLECTION.USERS, 'approvalStatus', ['pending', 'rejected'], 'in'),
                getCollectionDataWhere(FIREBASE_COLLECTION.CARS, 'isRented', true),
                getCollectionDataWhere(FIREBASE_COLLECTION.HOUSES, 'isRented', true),
                getCollectionDataWhere(FIREBASE_COLLECTION.USERS, 'approvalStatus', 'approved'),
            ])

            setCallClicks(callLogs?.length || 0)
            setWhatsAppClicks(whatsappLogs?.length || 0)
            setFeedbacks(reviews?.length || 0)
            setTotalCars(cars?.length || 0)
            setTotalHouses(houses?.length || 0)
            setRequests(requestsArray?.length || 0)
            setRentalCars(rentalCarsArray?.length || 0)
            setRentalHouses(rentalHousesArray?.length || 0)
            setApproved(approvedArray?.length || 0)

        } catch (error) {
            console.error('Failed to fetch dashboard data:', error)
        }
    }

    const handleRefresh = useCallback(async () => {
        setRefreshing(true)
        await fetchAllStats()
        setRefreshing(false)
    }, [])

    const renderIcon = () => (
        <VectorIcon
            name="settings"
            type="Feather"
            size={hp(2.3)}
            onPress={() => navigation.navigate(SCREEN.ADMIN_SETTING)}
        />
    )

    return (
        <Layout>
            <AppHeader title={t('dashboard')} rightComp={renderIcon()} />

            <ScrollView
                bounces={false}
                overScrollMode='never'
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.container}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        colors={[COLORS.primary]}
                        onRefresh={handleRefresh}
                        tintColor={COLORS.primary}
                    />
                }
            >

                <Label style={styles.sectionTitle}>{t('userInteractions')}</Label>

                <View style={styles.row}>
                    <StatView
                        title={t('whatsAppClicks')}
                        value={formatNumber(whatsAppClicks)}
                        icon={{ name: 'message-circle', type: 'Feather' }}
                        color={COLORS.green}
                    />
                    <StatView
                        title={t('phoneCalls')}
                        value={formatNumber(callClicks)}
                        icon={{ name: 'phone-call', type: 'Feather' }}
                        color={COLORS.blue}
                    />
                </View>

                <View style={styles.row}>
                    <StatView
                        title={t('feedbackSubmitted')}
                        value={formatNumber(feedbacks)}
                        icon={{ name: 'edit-3', type: 'Feather' }}
                        color={COLORS.orange}
                    />
                </View>

                <Label style={styles.sectionTitle}>{t('rentalSaleSummary')}</Label>

                <View style={styles.row}>
                    <StatView
                        title={t('carsRented')}
                        value={formatNumber(rentalCars)}
                        icon={{ name: 'truck', type: 'Feather' }}
                        color={COLORS.cyan}
                    />
                    <StatView
                        title={t('housesRented')}
                        value={formatNumber(rentalHouses)}
                        icon={{ name: 'home', type: 'Feather' }}
                        color={COLORS.teal}
                    />
                </View>

                {/* <View style={styles.row}>
                    <StatView
                        title={t('soldOrRented')}
                        value={"-"}
                        icon={{ name: 'check-circle', type: 'Feather' }}
                        color={COLORS.success}
                    />
                </View> */}

                <Label style={styles.sectionTitle}>{t('inventoryOverview')}</Label>

                <View style={styles.row}>
                    <StatView
                        title={t('totalCars')}
                        value={formatNumber(totalCars)}
                        icon={{ name: 'truck', type: 'Feather' }}
                        color={COLORS.info}
                    />
                    <StatView
                        title={t('totalHouses')}
                        value={formatNumber(totalHouses)}
                        icon={{ name: 'home', type: 'Feather' }}
                        color={COLORS.darkBlue}
                    />
                </View>

                <View style={styles.row}>
                    <StatView
                        title={t('companyRequests')}
                        value={formatNumber(requests)}
                        icon={{ name: 'briefcase', type: 'Feather' }}
                        color={COLORS.primary}
                    />
                    <StatView
                        title={t('approvedCompanies')}
                        value={formatNumber(approved)}
                        icon={{ name: 'briefcase', type: 'Feather' }}
                        color={COLORS.primary}
                    />
                </View>
            </ScrollView>
        </Layout>
    )
}

export default DashboardScreen

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: wp(4),
        paddingBottom: hp(5),
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        marginBottom: hp(1.8),
    },
    sectionTitle: {
        ...TEXT_STYLE.bigTextBold,
        color: COLORS.primary,
        marginBottom: hp(1),
        marginTop: hp(2),
    },
})