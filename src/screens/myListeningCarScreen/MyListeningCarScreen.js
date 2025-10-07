import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  View,
} from 'react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Label, Layout, VectorIcon } from '../../common';
import { useApp, useAuth, useLanguage } from '../../contexts';
import { paginateFirestoreCollection } from '../../services';
import { AppHeader, MyListeningCarDataView } from '../../components';
import {
  COLORS,
  commonStyles,
  FIREBASE_COLLECTION,
  hp,
  TEXT_STYLE,
} from '../../enums';
import { HomeSkeleton } from '../../components/homeSkeleton';

const PAGE_SIZE = 10;

const MyListeningCarScreen = ({ navigation }) => {
  const { t } = useLanguage();
  const { currentUser } = useAuth();
  const { carRefreshTrigger } = useApp();

  const [carData, setCarData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [lastVisibleDoc, setLastVisibleDoc] = useState(null);
  const [isEndReached, setIsEndReached] = useState(false);

  useEffect(() => {
    loadInitialData();
  }, [carRefreshTrigger]);

  const loadInitialData = async () => {
    setLoading(true);
    const { data, lastVisible, isEnd } = await paginateFirestoreCollection({
      collectionPath: FIREBASE_COLLECTION.CARS,
      whereField: 'userId',
      whereValue: currentUser?.uid,
      orderByField: 'createdAt',
      pageSize: PAGE_SIZE,
    });

    setCarData((prev) => {
      const existingIds = new Set(prev.map((item) => item.id));
      const filteredData = data.filter((item) => !existingIds.has(item.id));
      return [...prev, ...filteredData];
    });
    setLastVisibleDoc(lastVisible);
    setIsEndReached(isEnd);
    setLoading(false);
  };

  const loadMoreData = async () => {
    if (loadingMore || isEndReached || !lastVisibleDoc) return;

    setLoadingMore(true);
    const { data, lastVisible, isEnd } = await paginateFirestoreCollection({
      collectionPath: FIREBASE_COLLECTION.CARS,
      whereField: 'userId',
      whereValue: currentUser?.uid,
      orderByField: 'createdAt',
      pageSize: PAGE_SIZE,
      lastDoc: lastVisibleDoc,
    });

    setCarData((prev) => [...prev, ...data]);
    setLastVisibleDoc(lastVisible);
    setIsEndReached(isEnd);
    setLoadingMore(false);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadInitialData();
    setRefreshing(false);
  };

  const renderEmpty = useCallback(() => (
    <View style={styles.emptyView}>
      <Label style={styles.emptyText}>{t('noCarFound')}</Label>
    </View>
  ), [t]);

  const renderFooter = useCallback(() =>
    loadingMore ? (
      <View style={{ paddingVertical: 20 }}>
        <ActivityIndicator size="small" color={COLORS.primary} />
      </View>
    ) : null, [loadingMore]);

  const renderItem = useCallback(({ item, index }) => (
    <MyListeningCarDataView key={index} index={index} item={item} />
  ), []);

  const header = useMemo(() => (
    <AppHeader
      title={t('myVehicles')}
      leftComp={
        <VectorIcon
          size={hp(2.3)}
          name="arrowleft"
          type="AntDesign"
          color={COLORS.black}
          onPress={() => navigation.goBack()}
        />
      }
    />
  ), [t, navigation]);

  return (
    <Layout style={styles.container}>
      {header}

      {loading ? (
        Array.from({ length: 5 }).map((_, idx) => (
          <HomeSkeleton key={idx} />
        ))
      ) : (
        <FlatList
          data={carData}
          keyExtractor={(_, index) => index.toString()}
          renderItem={renderItem}
          onRefresh={onRefresh}
          refreshing={refreshing}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={styles.listStyle}
          showsVerticalScrollIndicator={false}
          onEndReachedThreshold={0.4}
          onEndReached={loadMoreData}
          ListFooterComponent={renderFooter}
          initialNumToRender={5}
          maxToRenderPerBatch={7}
          windowSize={10}
        />
      )}
    </Layout>
  );
};

export default MyListeningCarScreen;

const styles = StyleSheet.create({
  container: {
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
});
