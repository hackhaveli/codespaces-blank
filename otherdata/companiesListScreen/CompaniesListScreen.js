import { FlatList, StyleSheet, View, Linking } from 'react-native'
import React, { useEffect, useState } from 'react'
import { AppHeader } from '../../components'
import { useLanguage } from '../../contexts'
import { Image, Label, Layout, VectorIcon } from '../../common'
import firestore from '@react-native-firebase/firestore'
import { COLORS, FIREBASE_COLLECTION, TEXT_STYLE, commonStyles, hp } from '../../enums'
import OptimizedImage from '../../components/OptimizedImage'

const CompaniesListScreen = ({ navigation }) => {
    const [companies, setCompanies] = useState([])
    const { t } = useLanguage()
    const [lastDoc, setLastDoc] = useState(null);
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [initialLoading, setInitialLoading] = useState(true);


    const PAGE_SIZE = 10;

    const fetchCompanies = async (loadMore = false) => {
        if (loadingMore || (!hasMore && loadMore)) return;

        if (!loadMore) setInitialLoading(true); // 👈 Add this
        setLoadingMore(true);
        try {
            let query = firestore()
                .collection(FIREBASE_COLLECTION.USERS)
                .where('approvalStatus', '==', 'approved')
                .orderBy('createdAt', 'desc')
                .limit(PAGE_SIZE);

            if (loadMore && lastDoc) {
                query = query.startAfter(lastDoc);
            }

            const snapshot = await query.get();
            const data = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
            }));

            if (loadMore) {
                setCompanies(prev => [...prev, ...data]);
            } else {
                setCompanies(data);
            }

            const lastVisible = snapshot.docs[snapshot.docs.length - 1];
            setLastDoc(lastVisible);
            setHasMore(snapshot.docs.length === PAGE_SIZE);
        } catch (error) {
            console.error('Error fetching companies:', error);
        }
        if (!loadMore) setInitialLoading(false); 
        setLoadingMore(false);


    };

    useEffect(() => {
        fetchCompanies();
    }, []);


    const renderItem = ({ item }) => (
        <View style={styles.card}>
            <View style={styles.headerRow}>
                {item?.profileImage && (
                    <OptimizedImage
                        imageData={item.profileImage}
                        style={styles.imageStyle}
                    />
                )}

                <Label style={styles.name}>{item.name || t('noName')}</Label>
            </View>

            {item?.whatsappNumber &&
                <Label>{t('whatsApp')}: {item.whatsappNumber}</Label>
            }

            {item?.facebookPageLink &&
                <Label
                    style={styles.link}
                    onPress={() => {
                        if (item?.facebookPageLink) {
                            Linking.canOpenURL(item.facebookPageLink).then(supported => {
                                if (supported) Linking.openURL(item.facebookPageLink)
                            })
                        }
                    }}
                >
                    {t('facebookPage')}
                </Label>
            }
        </View>
    )


    const renderEmpty = () => (
        <View style={styles.emptyView}>
            <Label>{t('noApprovedCompaniesYet')}</Label>
        </View>
    )

    return (
        <Layout>

            <View style={styles.container}>
                <AppHeader
                    title={t('approvedCompanies')}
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
                    data={companies}
                    renderItem={renderItem}
                    keyExtractor={(item) => item?.id}
                    contentContainerStyle={styles.listStyle}
ListEmptyComponent={initialLoading ? renderSkeleton() : renderEmpty()}
                    showsVerticalScrollIndicator={false}
                    onEndReachedThreshold={0.5}
                    onEndReached={() => fetchCompanies(true)}
                    ListFooterComponent={
                        loadingMore ? <Label style={{ textAlign: 'center', padding: 10 }}>{t('loadingMore')}</Label> : null
                    }
                />

            </View>
        </Layout>
    )
}

export default CompaniesListScreen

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
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: hp(1),
        gap: hp(1.5),
    },
    name: {
        ...TEXT_STYLE.bigTextBold,
        color: COLORS.primary,
    },
    imageStyle: {
        height: hp(5),
        width: hp(5),
        borderRadius: hp(6),
        backgroundColor: COLORS.light,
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
    statusLabel: {
        textTransform: 'capitalize',
    },
})
