import {
    ActivityIndicator,
    FlatList,
    StyleSheet,
    View,
    Text,
    Pressable,
} from 'react-native';
import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { AppHeader } from '../../components';
import { useApp, useAuth, useLanguage } from '../../contexts';
import { paginateFirestoreCollection } from '../../services';
import {
    COLORS,
    commonStyles,
    FIREBASE_COLLECTION,
    hp,
    SCREEN,
    TEXT_STYLE,
    wp
} from '../../enums';
import {
    Input,
    Layout,
    VectorIcon,
    Label
} from '../../common';
import shuffle from '../../components/shuffer';
import ShadowWrapper from '../../components/ShadowWrapper';
import { useTheme } from '../../Theme/ThemeContext';
import ItemCard from '../../common/ItemCard';
import SkeletonLoader from '../../components/SkeletonLoaders';
import { translateHouseType, translateLocation } from '../../helpers/translationHelpers';


// --------------------- Simple Dropdown -----------------------
const SimpleDropdown = ({ data, value, onChange, style, placeholder }) => {
    const [open, setOpen] = useState(false)
    const selectedLabel = data.find(d => d.value === value)?.label || placeholder

    return (
        <View style={[styles.dropdownWrapper, style]}>
            <Pressable
                style={styles.dropdownHeader}
                onPress={() => setOpen(!open)}
                activeOpacity={0.7}
            >
                <Text style={styles.dropdownHeaderText}>{selectedLabel}</Text>
                <VectorIcon
                    name={open ? 'chevron-up' : 'chevron-down'}
                    type="MaterialCommunityIcons"
                    size={hp(2)}
                    color={COLORS.white}
                />
            </Pressable>

            {open && (
                <View style={styles.dropdownList}>
                    {data.map(item => (
                        <Pressable
                            key={item.value}
                            style={styles.dropdownItem}
                            onPress={() => {
                                onChange(item.value)
                                setOpen(false)
                            }}
                        >
                            <Text style={styles.dropdownItemText}>{item.label}</Text>
                        </Pressable>
                    ))}
                </View>
            )}
        </View>
    )
}


// --------------------- Items List Screen -----------------------
const ItemsListScreen = ({ navigation, route }) => {
    const { category } = route.params;
    const { t } = useLanguage();
    const { carRefreshTrigger, houseRefreshTrigger } = useApp();
    const { currentUser } = useAuth();
    const { theme } = useTheme();

    const priceSortOptions = [
        { label: t('priceHighToLow'), value: 'price_desc' },
        { label: t('priceLowToHigh'), value: 'price_asc' },
    ];

    const [searchText, setSearchText] = useState('');
    const [priceSort, setPriceSort] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [isFetching, setIsFetching] = useState(false);

    const [data, setData] = useState([]);
    const [lastDoc, setLastDoc] = useState(null);
    const [isEnd, setIsEnd] = useState(false);

    const PAGE_LIMIT = 10;
    const isCar = category?.toLowerCase() === 'cardata';
    const collectionPath = isCar ? FIREBASE_COLLECTION.CARS : FIREBASE_COLLECTION.HOUSES;

    // ------------------- Fetch Data -------------------
    const fetchData = useCallback(async (isLoadMore = false) => {
        if (isFetching || (isLoadMore && isEnd)) return;

        setIsFetching(true);
        try {
            const { data: result, lastVisible, isEnd: reachedEnd } =
                await paginateFirestoreCollection({
                    collectionPath,
                    orderByField: 'createdAt',
                    pageSize: PAGE_LIMIT,
                    lastDoc: isLoadMore ? lastDoc : null,
                });

            // 🔥 Fix: filter out "forSale" cars on client side
            const filtered = isCar
                ? result.filter(item => item.rentDuration !== 'forSale')
                : result;

            // Localize display fields similar to HomeScreen
            const processed = filtered.map(item => ({
                ...item,
                title: item.title || item.name || (isCar ? item.model : translateHouseType(item.houseType, t)) || '',
                location: translateLocation(item.location || item.address, t),
            }));

            const shuffled = shuffle(processed);

            setData(prev => isLoadMore ? [...prev, ...shuffled] : shuffled);
            setLastDoc(lastVisible);
            setIsEnd(reachedEnd);

        } catch (e) {
            console.error('fetchData error', e);
        } finally {
            setIsFetching(false);
            setLoading(false);
        }
    }, [isFetching, isEnd, lastDoc, collectionPath, isCar, t]);

    useEffect(() => {
        if (data.length === 0) {
            setLoading(true);
            fetchData(false);
        }
    }, [carRefreshTrigger, houseRefreshTrigger, fetchData]);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await fetchData(false);
        setRefreshing(false);
    }, [fetchData]);

    // ------------------- Search + Sort -------------------
    const normalizeText = text =>
        (text || '').normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/\s+/g, ' ')
            .trim();

    const filterSearch = useCallback((items) => {
        if (!searchText?.trim()) return items;
        const q = normalizeText(searchText);
        return items.filter(item =>
            normalizeText(item?.type).includes(q) ||
            normalizeText(item?.houseType).includes(q) ||
            normalizeText(item?.title).includes(q) ||
            normalizeText(item?.description).includes(q) ||
            normalizeText(item?.location).includes(q) ||
            normalizeText(item?.name).includes(q) ||
            normalizeText(item?.model).includes(q) ||
            normalizeText(item?.transmission).includes(q) ||
            normalizeText(item?.year).includes(q)
        );
    }, [searchText]);

    const sortedData = useMemo(() => {
        const filtered = filterSearch(data);
        if (!filtered.length) return [];

        switch (priceSort) {
            case 'price_desc':
                return filtered.slice().sort((a, b) => (b.price || 0) - (a.price || 0));
            case 'price_asc':
                return filtered.slice().sort((a, b) => (a.price || 0) - (b.price || 0));
            default:
                return filtered;
        }
    }, [data, filterSearch, priceSort]);

    // ------------------- Item Card -------------------
    const handlePress = useCallback((item) => {
        if (isCar) navigation.navigate(SCREEN.CAR_DETAILS, { item });
        else navigation.navigate(SCREEN.HOUSE_DETAILS, { item });
    }, [isCar, navigation]);

    const renderItem = useCallback(({ item, index }) => {
        return <ItemCard item={item} index={index} onPress={() => handlePress(item)} />;
    }, [handlePress]);

    // ------------------- Render -------------------
    return (
        <Layout style={styles.container}>
            <AppHeader
                leftComp={<VectorIcon size={hp(2.3)} name="arrowleft" type="AntDesign" color={COLORS.black} onPress={() => navigation.goBack()} />}
                title={t("browse")}
                titleStyle={styles.title}
            />

            {/* Search + Filter */}
            <View style={styles.searchDropdownContainer}>
                <ShadowWrapper>
                    <Input
                        value={searchText}
                        onChange={setSearchText}
                        placeholder={t('search')}
                        style={[styles.searchInput, { backgroundColor: theme.tertiary, color: theme.black }]}
                        leftIcon={<VectorIcon size={hp(2.3)} name="search1" type="AntDesign" color={theme.black} />}
                    />
                </ShadowWrapper>
                <SimpleDropdown
                    data={priceSortOptions}
                    value={priceSort}
                    onChange={setPriceSort}
                    style={{ width: wp(20) }}
                    placeholder={t('filter')}
                />
            </View>

            {/* Data List */}
            {refreshing || loading ? (
                <View style={{ paddingHorizontal: wp(5) }}>
                    <SkeletonLoader type='card' count={3} />
                </View>
            ) : (
                <FlatList
                    data={sortedData}
                    renderItem={renderItem}
                    keyExtractor={(item) => (item.id || item.uid || item.key)?.toString() + "key"}
                    contentContainerStyle={styles.listStyle}
                    onRefresh={onRefresh}
                    refreshing={refreshing}
                    onEndReachedThreshold={0.2}
                    onEndReached={() => !loading && fetchData(true)}
                    ListEmptyComponent={() => {
                        return !isFetching && (
                            <Label style={styles.emptyText}>
                                {t(isCar ? 'noCarFound' : 'noHouseFound')}
                            </Label>
                        )
                    }}
                    ListFooterComponent={isFetching && !loading ? <ActivityIndicator /> : null}
                    initialNumToRender={10}
                    maxToRenderPerBatch={10}
                />
            )}
        </Layout>
    )
}

export default ItemsListScreen;


// ------------------- Styles -------------------
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    searchDropdownContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: wp(5),
        alignItems: 'center',
        marginBottom: hp(1.5),
        gap: 5
    },
    dropdownWrapper: {
        position: 'relative',
        zIndex: 1000,
    },
    dropdownHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: COLORS.white,
        borderRadius: hp(1),
        paddingHorizontal: wp(4),
        minHeight: hp(5),
        backgroundColor: COLORS.primary,
        minWidth: wp(20),
    },
    dropdownHeaderText: {
        fontSize: hp(1.5),
        color: COLORS.white,
    },
    dropdownList: {
        position: 'absolute',
        top: hp(6) + 4,
        left: 0,
        width: '110%',
        backgroundColor: COLORS.white,
        borderWidth: 1,
        borderColor: COLORS.primary,
        borderRadius: hp(1),
        maxHeight: hp(25),
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 2,
        elevation: 3,
        zIndex: 1001,
    },
    dropdownItem: {
        paddingVertical: hp(0.5),
        paddingHorizontal: wp(3),
    },
    dropdownItemText: {
        fontSize: hp(1.5),
        color: COLORS.black,
    },
    listStyle: {
        flexGrow: 1,
        paddingHorizontal: '5%',
        paddingBottom: hp(1),
    },
    emptyText: {
        ...TEXT_STYLE.bigTextMedium,
        color: COLORS.darkGrey,
        textAlign: 'center',
        flex: 1
    },
    title: {
        marginLeft: wp(5),
        fontSize: hp(1.55),
    },
    searchInput: {
        width: wp(70),
        height: hp(5),
        borderRadius: hp(1.2),
        borderWidth: 0,
        marginBottom: 0,
        marginTop: 0,
    },
});
