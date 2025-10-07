import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import React, { useEffect, useState } from 'react';
import { Label, Layout, VectorIcon } from '../../common';
import { useApp, useAuth, useLanguage } from '../../contexts';
import { paginateFirestoreCollection } from '../../services';
import { AppHeader, MyListeningHouseDataView } from '../../components';
import { COLORS, commonStyles, FIREBASE_COLLECTION, hp, TEXT_STYLE } from '../../enums';
import { HomeSkeleton } from '../../components/homeSkeleton';

const PAGE_SIZE = 10;

const MyListeningHouseScreen = ({ navigation }) => {
  const { t } = useLanguage();
  const { currentUser } = useAuth();
  const { houseRefreshTrigger } = useApp();

  const [loading, setLoading] = useState(true);
  const [houseData, setHouseData] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [lastDoc, setLastDoc] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    fetchInitialData();
  }, [houseRefreshTrigger]);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const { data, lastVisible, isEnd } = await paginateFirestoreCollection({
        collectionPath: FIREBASE_COLLECTION.HOUSES,
        whereField: 'userId',
        whereValue: currentUser?.uid,
        orderByField: 'createdAt',
        pageSize: PAGE_SIZE,
      });

      setHouseData(data);
      setLastDoc(lastVisible);
      setHasMore(!isEnd);
    } catch (error) {
      console.warn('Initial Fetch Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMoreData = async () => {
    if (loadingMore || !hasMore) return;
    try {
      setLoadingMore(true);
      const { data, lastVisible, isEnd } = await paginateFirestoreCollection({
        collectionPath: FIREBASE_COLLECTION.HOUSES,
        whereField: 'userId',
        whereValue: currentUser?.uid,
        orderByField: 'createdAt',
        pageSize: PAGE_SIZE,
        lastDoc,
      });

      // Deduplication logic
      setHouseData(prev => {
        const existingIds = new Set(prev.map(item => item.id));
        const filtered = data.filter(item => !existingIds.has(item.id));
        return [...prev, ...filtered];
      });

      setLastDoc(lastVisible);
      setHasMore(!isEnd);
    } catch (error) {
      console.warn('Pagination Error:', error);
    } finally {
      setLoadingMore(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchInitialData();
    setRefreshing(false);
  };

  const renderEmpty = () => (
    <View style={styles.emptyView}>
      <Label style={styles.emptyText}>{t('noHouseFound')}</Label>
    </View>
  );

  const renderItem = ({ item, index }) => (
    <MyListeningHouseDataView key={item.id || index.toString()} item={item} index={index} />
  );

  return (
    <Layout style={styles.container}>
      <AppHeader
        title={t('myReal')}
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

      {loading ? (
        Array.from({ length: 5 }).map((_, index) => <HomeSkeleton key={index} />)
      ) : (
        <FlatList
          data={houseData}
          keyExtractor={(item, index) => item.id || index.toString()}
          renderItem={renderItem}
          onRefresh={onRefresh}
          refreshing={refreshing}
          onEndReached={fetchMoreData}
          onEndReachedThreshold={0.5}
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={
            loadingMore ? <ActivityIndicator color={COLORS.primary} /> : null
          }
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listStyle}
          overScrollMode='never'
        />
      )}
    </Layout>
  );
};

export default MyListeningHouseScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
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
});
