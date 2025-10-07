import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useApp, useAuth, useLanguage } from '../../contexts';
import {
  COLORS,
  HomeTabs,
  hp,
  SCREEN,
  TEXT_STYLE,
  wp,
  FIREBASE_COLLECTION,
} from '../../enums';
import {
  Input,
  Layout,
  VectorIcon,
  CarDataView,
  HouseRentDetailView,
  Label,
} from '../../common';
import { useTheme } from '../../Theme/ThemeContext';
import { HomeSkeleton } from '../../components/homeSkeleton';
import AuthPromptOverlay from '../../common/authPromptOverlay';
import { paginateFirestoreCollection } from '../../services';
import shuffle from '../../components/shuffer';
import ItemCardSmall from '../../common/ItemCardSmall';

const PAGE_LIMIT = 10;

const TestHomeScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const { carRefreshTrigger, houseRefreshTrigger } = useApp();
  const { currentUser } = useAuth();

  const [activeTab, setActiveTab] = useState(0); // 0 = Cars, 1 = Houses
  const [searchText, setSearchText] = useState('');
  const [showUserPrompt, setShowUserPrompt] = useState(false);

  const [tabData, setTabData] = useState({
    0: { data: [], lastDoc: null, isEnd: false },
    1: { data: [], lastDoc: null, isEnd: false },
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isFetching, setIsFetching] = useState(false);

  const isCar = activeTab === 1;
  const collectionPath = useMemo(
    () => (isCar ? FIREBASE_COLLECTION.CARS : FIREBASE_COLLECTION.HOUSES),
    [isCar]
  );
  const currentTabData = tabData[activeTab].data;
  const currentLastDoc = tabData[activeTab].lastDoc;
  const currentIsEnd = tabData[activeTab].isEnd;

  const ActiveComponent = useMemo(
    () => (isCar ? ItemCardSmall : ItemCardSmall),
    [isCar]
  );

  const normalizeText = text =>
    (text || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim()

  const filterSearch = items => {
    if (!searchText?.trim()) return items

    const q = normalizeText(searchText)

    return items.filter(item =>
      normalizeText(item?.type).includes(q) ||
      normalizeText(item?.houseType).includes(q) ||
      normalizeText(item?.title).includes(q) ||
      normalizeText(item?.description).includes(q) ||
      normalizeText(item?.location).includes(q) ||
      normalizeText(item?.name).includes(q) ||
      normalizeText(item?.model).includes(q) ||
      normalizeText(item?.transmission).includes(q) ||
      normalizeText(item?.price).includes(q) ||
      normalizeText(item?.rentDuration).includes(q) ||
      normalizeText(item?.year).includes(q)
    )
  }

  // -------- Firestore fetch --------
  const fetchData = useCallback(
    async (isLoadMore = false) => {
      if (isFetching || (isLoadMore && currentIsEnd)) return;

      setIsFetching(true);
      try {
        const { data: result, lastVisible, isEnd: reachedEnd } =
          await paginateFirestoreCollection({
            collectionPath,
            orderByField: 'createdAt',
            pageSize: PAGE_LIMIT,
            lastDoc: isLoadMore ? currentLastDoc : null,
          });

        // Filter out cars for sale on client side to avoid composite index requirement
        const filtered = isCar 
          ? result.filter(item => item.rentDuration !== 'forSale')
          : result;

        const shuffled = shuffle(filtered);

        setTabData((prev) => ({
          ...prev,
          [activeTab]: {
            data: isLoadMore
              ? [...prev[activeTab].data, ...shuffled]
              : shuffled,
            lastDoc: lastVisible,
            isEnd: reachedEnd,
          },
        }));
      } catch (e) {
        console.error('fetchData error', e);
      } finally {
        setIsFetching(false);
        setLoading(false);
      }
    },
    [activeTab, collectionPath, currentIsEnd, currentLastDoc, isFetching]
  );

  useEffect(() => {
    if (tabData[activeTab].data.length === 0 && !isFetching) {
      fetchData(false);
    }
  }, [activeTab, carRefreshTrigger, houseRefreshTrigger, fetchData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData(false);
    setRefreshing(false);
  }, [fetchData]);

  const handlePress = useCallback(
    (item) => {
      if (currentUser?.uid) {
        navigation.navigate(isCar ? SCREEN.CAR_DETAILS : SCREEN.HOUSE_DETAILS, {
          item,
        });
      } else {
        setShowUserPrompt(true);
      }
    },
    [currentUser, isCar, navigation]
  );

  const renderEmpty = useCallback(
    () => (
     loading &&  <View style={styles.emptyView}>
        <Label style={styles.emptyText}>
          {t(isCar ? 'noCarFound' : 'noHouseFound')}
        </Label>
      </View>
    ),
    [isCar, t]
  );

  const renderTabItem = useCallback(
    ({ item, index }) => (
      <Pressable
        style={[
          styles.tabButton,
          { backgroundColor: index === activeTab ? theme.primary : theme.tertiary },
        ]}
        onPress={() => setActiveTab(index)}
      >
        {item?.icon && <View style={styles.tabIcon}>{item.icon}</View>}
        <Text
          style={[
            styles.tabText,
            { color: index === activeTab ? theme.white : theme.black },
          ]}
        >
          {t(item.title)}
        </Text>
      </Pressable>
    ),
    [activeTab, t, theme]
  );

  const renderRightComp = useMemo(
    () => (
      <VectorIcon
        name="bell-outline"
        type="MaterialCommunityIcons"
        size={hp(2.5)}
        color={theme.black}
      />
    ),
    [theme]
  );

  return (
    <Layout style={styles.container}>
      <AuthPromptOverlay
        visible={showUserPrompt}
        onClose={() => setShowUserPrompt(false)}
        navigation={navigation}
      />

      {/* Header */}
      <View style={styles.headerContainer}>
        <Input
          value={searchText}
          onChange={setSearchText}
          placeholder={t('search')}
          style={[styles.searchInput, { backgroundColor: theme.tertiary, color: theme.black }]}
          leftIcon={
            <VectorIcon
              size={hp(2.3)}
              name="search1"
              type="AntDesign"
              color={theme.black}
            />
          }
        />
        <Pressable
          style={[styles.notificationButton, { backgroundColor: theme.tertiary }]}
          onPress={() => navigation.navigate(SCREEN.NOTIFICATIONS)}
        >
          {renderRightComp}
        </Pressable>
      </View>

      {/* Tabs */}
      <View style={styles.tabWrapper}>
        <FlatList
          horizontal
          data={HomeTabs}
          renderItem={renderTabItem}
          keyExtractor={(item) => item.title}
          contentContainerStyle={{ columnGap: wp(2) }}
          showsHorizontalScrollIndicator={false}
        />
      </View>

      {/* Content */}
      <View style={{ paddingTop: hp(2) }}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Featured For You</Text>
          <Pressable
            onPress={() => navigation.navigate(SCREEN.ITEM_LIST, { type: 'CarData' })}
          >
            <Text style={[styles.viewAll, { color: theme.primary }]}>View All</Text>
          </Pressable>
        </View>

        {loading ? (
          <HomeSkeleton />
        ) : (
          <FlatList
          horizontal
            data={filterSearch(currentTabData)}
            renderItem={({ item, index }) => (
              <ActiveComponent onPress={() => handlePress(item)} item={item} index={index} />
            )}
            keyExtractor={(_, index) => index.toString()}
            contentContainerStyle={styles.listStyle}
            onRefresh={onRefresh}
            refreshing={refreshing}
            onEndReachedThreshold={0.2}
            onEndReached={() => fetchData(true)}
            ListEmptyComponent={renderEmpty}
            ListFooterComponent={isFetching && !loading ? <ActivityIndicator /> : null}
          />
        )}
      </View>
    </Layout>
  );
};

export default TestHomeScreen;

// ---------- Styles ----------
const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: wp(4),
    backgroundColor: COLORS.background,
  },
  headerContainer: {
    paddingVertical: hp(2),
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: wp(2),
  },
  searchInput: {
    flex: 1,
    marginTop: 0,
    marginBottom: 0,
    height: hp(5),
    borderRadius: hp(1.2),
    borderWidth: 0,
    elevation: 5,
  },
  notificationButton: {
    padding: hp(1.3),
    elevation: 5,
    borderRadius: hp(1.2),
  },
  tabWrapper: {
    paddingBottom: hp(1),
    borderBottomWidth: 0.5,
  },
  tabButton: {
    borderRadius: hp(2),
    padding: hp(1),
    paddingHorizontal: wp(4),
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
  },
  tabText: {
    ...TEXT_STYLE.textMedium,
  },
  tabIcon: {
    width: wp(12),
    height: hp(6),
  },
  listStyle: {
    flexGrow: 1,
    paddingBottom: hp(1),
    columnGap : hp(1)
  },
  emptyView: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: COLORS.darkGrey,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  viewAll: {
    fontSize: 12,
  },
});
