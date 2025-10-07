import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native'
import React, { useEffect, useState } from 'react'
import { AppHeader } from '../../components'
import { useAuth, useLanguage } from '../../contexts'
import LinearGradient from 'react-native-linear-gradient'
import ShimmerPlaceholder from 'react-native-shimmer-placeholder'
import { getCollectionDataWhereByOrder, getDocumentData } from '../../services'
import { CarDataView, HouseRentDetailView, Label, Layout, VectorIcon } from '../../common'
import { COLORS, commonStyles, FIREBASE_COLLECTION, hp, TEXT_STYLE } from '../../enums'

const SavedOfferItem = ({ savedOffer }) => {
    const [listing, setListing] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchListing()
    }, [])

    const fetchListing = async () => {
        const collection =
            savedOffer.type === 'car' ? FIREBASE_COLLECTION.CARS : FIREBASE_COLLECTION.HOUSES
        const data = await getDocumentData(collection, savedOffer?.listingId)
        setListing(data)
        setLoading(false)
    }

    if (loading) {
        return (
            <View style={{ marginVertical: hp(1) }}>
                <ShimmerPlaceholder
                    LinearGradient={LinearGradient}
                    style={{
                        height: hp(22),
                        width: '100%',
                        borderRadius: hp(1),
                    }}
                />
            </View>
        )
    }

    if (!listing) return null

    const Component = savedOffer.type === 'car' ? CarDataView : HouseRentDetailView
    return <Component item={listing} />
}

const SavedOffersScreen = ({ navigation }) => {
    const { t } = useLanguage()
    const { currentUser } = useAuth()
    const [loading, setLoading] = useState(false)
    const [savedOffers, setSavedOffers] = useState([])

    useEffect(() => {
        fetchSavedOffers()
    }, [])

    const fetchSavedOffers = async () => {
        try {
            setLoading(true)
            const data = await getCollectionDataWhereByOrder(FIREBASE_COLLECTION.OFFERS, 'userId', currentUser?.uid)
            setSavedOffers(data)
        } catch (error) {
            console.log(error)
        } finally {
            setLoading(false)
        }
    }

    const renderItem = ({ item }) => <SavedOfferItem savedOffer={item} />

    const renderEmpty = () => (
        <View style={styles.emptyView}>
            <Label style={styles.emptyText}>{t('noOffersFound')}</Label>
        </View>
    )

    console.log(savedOffers)

    return (
        <Layout>

            <View style={styles.mainScreen}>

                <AppHeader
                    title={t('savedOffers')}
                    leftComp={<VectorIcon size={hp(2.3)} name='arrowleft' type='AntDesign' color={COLORS.black} onPress={() => navigation.goBack()} />}
                />

                {loading ?
                    <View style={styles.loader}>
                        <ActivityIndicator color={COLORS.primary} />
                    </View>
                    :
                    <FlatList
                        bounces={false}
                        data={savedOffers}
                        overScrollMode='never'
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

export default SavedOffersScreen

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
