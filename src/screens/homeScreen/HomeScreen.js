import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth, useLanguage } from '../../contexts';
import {
  COLORS,
  hp,
  SCREEN,
  TEXT_STYLE,
  wp,
  FIREBASE_COLLECTION,
  HomeDetails,
} from '../../enums';
import { Layout, VectorIcon, Label } from '../../common';
import { useTheme } from '../../Theme/ThemeContext';
import { paginateFirestoreCollection } from '../../services';
import { getUnavailableDates } from '../../services/unavailableDatesService';
import shuffle from '../../components/shuffer';
import ItemCardSmall from '../../common/ItemCardSmall';
import ItemCard from '../../common/ItemCard';
import ShadowWrapper from '../../components/ShadowWrapper';
import SkeletonLoader from '../../components/SkeletonLoaders';
import PriceRangeFilter from '../../components/PriceRangeFilter';
import { translateHouseType, translateLocation } from '../../helpers/translationHelpers';

const PREVIEW_LIMIT = 10;

const LineComponent = React.memo(({ t, hideButton = false, title, onPress, theme, style }) => {
  return (
    <View style={[styles.sectionHeader, style]}>
      <Text style={styles.sectionTitle}>{t(title)}</Text>
      {!hideButton && (
        <Pressable onPress={onPress}>
          <Text style={[styles.viewAll, { color: theme.primary }]}>{t('viewall')}</Text>
        </Pressable>
      )}
    </View>
  );
});

const HomeScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const { t, currentLanguage } = useLanguage();
  const { currentUser } = useAuth();

  const [activeTab, setActiveTab] = useState(0); // 0 = Houses, 1 = Cars
  const [tabData, setTabData] = useState({ 0: { featured: [], recommended: [] }, 1: { featured: [], recommended: [] } });
  const [originalTabData, setOriginalTabData] = useState({ 0: { featured: [], recommended: [] }, 1: { featured: [], recommended: [] } });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [forceRender, setForceRender] = useState(0);
  const [unavailableDates, setUnavailableDates] = useState([]);
  const [priceRange, setPriceRange] = useState(null);

  // Force re-render when language changes (but only once)
  useEffect(() => {
    setForceRender((prev) => prev + 1);
  }, [currentLanguage]);

  // Load unavailable dates on component mount
  useEffect(() => {
    loadUnavailableDates();
  }, []);

  // Reload unavailable dates when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadUnavailableDates();
    }, [])
  );

  const loadUnavailableDates = useCallback(async () => {
    try {
      const dates = await getUnavailableDates();
      setUnavailableDates(dates);
    } catch (error) {
      console.error('Error loading unavailable dates:', error);
    }
  }, []);

  // Check if an item is unavailable based on current unavailable dates
  const checkItemAvailability = (item) => {
    if (unavailableDates.length === 0) return false;
    
    const today = new Date().toISOString().split('T')[0];
    const isTodayUnavailable = unavailableDates.includes(today);
    return isTodayUnavailable;
  };

  const isCar = activeTab === 1;
  const collectionPath = useMemo(() => (isCar ? FIREBASE_COLLECTION.CARS : FIREBASE_COLLECTION.HOUSES), [isCar]);

  const listRefs = useRef({});

  // Fetch preview - removed priceRange from dependencies to prevent repeated filtering
  const fetchPreview = useCallback(async () => {
    try {
      if (!refreshing) setLoading(true);

      const { data: result } = await paginateFirestoreCollection({
        collectionPath,
        orderByField: 'createdAt',
        pageSize: PREVIEW_LIMIT,
      });

      const filtered = isCar 
        ? result.filter(item => item.rentDuration !== 'forSale')
        : result;
      
      console.log('Total cars:', result.length, 'Rent cars:', filtered.length);

      // Ensure consistent data structure with proper title/name
      const processedData = filtered.map(item => {
        const realPrice = Number(item.price ?? item.dailyRate ?? 0) || 0;

        return {
          ...item,
          title: item.title || item.name || (isCar ? item.model : translateHouseType(item.houseType, t)) || '',
          location: translateLocation(item.location || item.address, t),
          price: realPrice,
        };
      });

      // Mark items as unavailable
      const availabilityFiltered = processedData.map(item => ({
        ...item,
        isUnavailable: checkItemAvailability(item)
      }));

      const shuffledData = shuffle(availabilityFiltered);

      const midPoint = Math.floor(shuffledData.length / 2);
      const featuredData = shuffle(shuffledData.slice(0, midPoint));
      const recommendedData = shuffle(shuffledData.slice(midPoint));

      const newTabData = {
        featured: featuredData,
        recommended: recommendedData,
      };
      
      setOriginalTabData((prev) => ({
        ...prev,
        [activeTab]: newTabData,
      }));
      
      setTabData((prev) => ({
        ...prev,
        [activeTab]: newTabData,
      }));
    } catch (e) {
      console.error('fetchPreview error', e);
    } finally {
      if (!refreshing) setLoading(false);
    }
  }, [activeTab, collectionPath, refreshing, isCar, t]);

  const currentTabData = tabData[activeTab];

  // Apply price filtering to existing data
  const applyPriceFilter = useCallback((data, priceRange) => {
    if (!priceRange) return data;
    
    const min = Number(priceRange.min ?? 0);
    const max = Number(priceRange.max ?? Number.POSITIVE_INFINITY);
    
    return data.filter(item => {
      const itemPrice = Number(item.price ?? 0);
      return itemPrice >= min && itemPrice <= max;
    });
  }, []);

  // Update tab data when price range changes
  useEffect(() => {
    const originalData = originalTabData[activeTab];
    if (originalData?.featured?.length > 0 || originalData?.recommended?.length > 0) {
      const filteredFeatured = applyPriceFilter(originalData.featured || [], priceRange);
      const filteredRecommended = applyPriceFilter(originalData.recommended || [], priceRange);
      
      setTabData((prev) => ({
        ...prev,
        [activeTab]: {
          featured: filteredFeatured,
          recommended: filteredRecommended,
        },
      }));
    }
  }, [priceRange, activeTab, applyPriceFilter, originalTabData]);

  useEffect(() => {
    if (!(currentTabData?.featured?.length > 0 && currentTabData?.recommended?.length > 0)) {
      fetchPreview();
    }
  }, [activeTab, fetchPreview]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadUnavailableDates();
    await fetchPreview();
    setRefreshing(false);
  }, [fetchPreview]);

  const handlePress = useCallback(
    (item) => navigation.navigate(isCar ? SCREEN.CAR_DETAILS : SCREEN.HOUSE_DETAILS, { item }),
    [isCar, navigation]
  );

  const renderEmpty = useCallback(
    () =>
      !loading && (
        <View style={styles.emptyView}>
          <Label style={styles.emptyText}>{t(isCar ? 'noCarFound' : 'noHouseFound')}</Label>
        </View>
      ),
    [isCar, t, loading]
  );

  const renderTabItem = useCallback(
    ({ item, index }) => (
      <ShadowWrapper>
        <Pressable
          style={[styles.tabButton, { backgroundColor: index === activeTab ? theme.primary : theme.tertiary }]}
          onPress={() => {
            setActiveTab(index);
            // Don't reset price range on tab change - let user keep their filter
          }}
        >
          {item?.icon && <View style={styles.tabIcon}>{item.icon}</View>}
          <Text style={[styles.tabText, { color: index === activeTab ? theme.white : theme.black }]}>{t(item.title)}</Text>
        </Pressable>
      </ShadowWrapper>
    ),
    [activeTab, t, theme]
  );

  const renderFeaturedItem = useCallback(
    ({ item, index }) => (
      <ItemCardSmall 
        onPress={() => handlePress(item)} 
        item={item} 
        index={index} 
      />
    ),
    [handlePress]
  );

  const renderRecommendedItem = useCallback(
    ({ item, index }) => (
      <View style={styles.verticalCard}>
        <ItemCard 
          onPress={() => handlePress(item)} 
          item={item} 
          index={index} 
          showImageSlider={false}
        />
      </View>
    ),
    [handlePress]
  );

  const handleSearchPress = useCallback(() => {
    navigation.navigate(SCREEN.ITEM_LIST, {
      category: isCar ? 'CarData' : 'HouseData',
      fromHomeSearch: true,
    });
  }, [navigation, isCar]);

  return (
    <Layout style={styles.container}>
      {/* Header */}
      <View style={[styles.headerContainer, styles.sectionWrapper]}>
        <ShadowWrapper>
          <Pressable
            style={[
              styles.searchInput,
              { flexDirection: 'row', alignItems: 'center', paddingHorizontal: wp(3), backgroundColor: theme.tertiary, borderRadius: hp(1.2), height: hp(5) },
            ]}
            onPress={handleSearchPress}
          >
            <VectorIcon size={hp(2.3)} name="search1" type="AntDesign" color={theme.black} />
            <Text style={{ marginLeft: wp(2), color: theme.black }}>{t('search')}</Text>
          </Pressable>
        </ShadowWrapper>
        <ShadowWrapper>
          <Pressable style={[styles.notificationButton, { backgroundColor: theme.tertiary }]} onPress={() => navigation.navigate(SCREEN.NOTIFICATIONS)}>
            <VectorIcon name="bell-outline" type="MaterialCommunityIcons" size={hp(2.5)} color={theme.black} />
          </Pressable>
        </ShadowWrapper>
      </View>

      {/* Price Range Filter */}
      <View style={[styles.filterContainer, styles.sectionWrapper]}>
        <PriceRangeFilter
          onPriceRangeChange={setPriceRange}
          selectedRange={priceRange}
        />
      </View>

      {/* Tabs */}
      <View style={[styles.tabWrapper, styles.sectionWrapper]}>
        <FlatList
          horizontal
          data={HomeDetails.HomeTabs}
          renderItem={renderTabItem}
          keyExtractor={(item) => item.title}
          contentContainerStyle={{ columnGap: wp(2), paddingBottom: hp(0.4) }}
          showsHorizontalScrollIndicator={false}
        />
      </View>

      {/* Body */}
      {loading ? (
        <View style={[styles.sectionWrapper, { paddingTop: hp(1) }]}>
          <SkeletonLoader type="header" count={1} />
          <SkeletonLoader type="card" count={1} />
          <SkeletonLoader type="header" count={1} />
          <SkeletonLoader type="card" count={1} />
        </View>
      ) : (
        <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />} style={{ flex: 1 }}>
          {/* Featured */}
          <LineComponent
            t={t}
            title={HomeDetails.Sections[0].title}
            theme={theme}
            style={styles.sectionWrapper}
            onPress={() => navigation.navigate(SCREEN.ITEM_LIST, { category: isCar ? 'CarData' : 'HouseData' })}
          />
          <FlatList
            ref={(ref) => (listRefs.current[`small-${activeTab}`] = ref)}
            horizontal
            data={currentTabData?.featured || []}
            renderItem={renderFeaturedItem}
            keyExtractor={(item, index) => `featured-${item?.id ?? index}`}
            contentContainerStyle={styles.listStyle}
            showsHorizontalScrollIndicator={false}
            ListEmptyComponent={renderEmpty}
            removeClippedSubviews={true}
            maxToRenderPerBatch={5}
            windowSize={10}
          />

          {/* Recommended */}
          <LineComponent
            t={t}
            title={HomeDetails.Sections[activeTab + 1].title}
            theme={theme}
            style={[styles.sectionWrapper, { paddingTop: hp(2) }]}
            hideButton={true}
          />
          <FlatList
            ref={(ref) => (listRefs.current[`big-${activeTab}`] = ref)}
            data={currentTabData?.recommended || []}
            renderItem={renderRecommendedItem}
            keyExtractor={(item, index) => `vertical-${item?.id ?? index}`}
            contentContainerStyle={styles.verticalList}
            showsVerticalScrollIndicator={false}
            scrollEnabled={false}
            ListEmptyComponent={renderEmpty}
            removeClippedSubviews={true}
            maxToRenderPerBatch={3}
            windowSize={5}
          />
        </ScrollView>
      )}
    </Layout>
  );
};

export default HomeScreen;

// ---------- Styles ----------
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  sectionWrapper: { paddingHorizontal: wp(4) },
  headerContainer: {
    paddingVertical: hp(2),
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: wp(2),
  },
  searchInput: {
    width: wp(80),
    height: hp(5),
    borderRadius: hp(1.2),
    borderWidth: 0,
    marginBottom: 0,
    marginTop: 0,
  },
  notificationButton: { padding: hp(1.3), borderRadius: hp(1.2) },
  tabWrapper: { paddingBottom: hp(1), borderBottomWidth: 0.5, borderBottomColor: COLORS.darkGrey },
  tabButton: { borderRadius: hp(2), paddingVertical: hp(1), paddingHorizontal: wp(4), flexDirection: 'row', alignItems: 'center', gap: wp(2) },
  tabText: { ...TEXT_STYLE.textMedium },
  tabIcon: { width: wp(12), height: hp(6) },
  listStyle: { flexGrow: 1, columnGap: hp(1), paddingHorizontal: wp(5) },
  verticalList: { paddingHorizontal: wp(4) },
  verticalCard: { marginBottom: hp(2) },
  emptyView: { flex: 1, marginTop: hp(5), alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: COLORS.darkGrey },
  sectionHeader: { paddingVertical: hp(1), flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 18, fontWeight: 'bold' },
  viewAll: { fontSize: 13, fontWeight: '600' },
  filterContainer: {
    width: wp(80),
    height: hp(5),
    marginBottom: hp(2),
    backgroundColor: COLORS.white, borderRadius: hp(1.2),
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    marginLeft: wp(4),
  },
});
