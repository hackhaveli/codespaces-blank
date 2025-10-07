import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import React, { useEffect, useState } from 'react';
import { useLanguage } from '../../contexts';
import { Layout, VectorIcon } from '../../common';
import { paginateFirestoreCollection } from '../../services';
import { COLORS, commonStyles, FIREBASE_COLLECTION, hp } from '../../enums';
import { AppHeader, MyListeningCarDataView, MyListeningHouseDataView } from '../../components';
import { HomeSkeleton } from '../../components/homeSkeleton';

const PAGE_SIZE = 10;

const SellerListingScreen = ({ navigation, route }) => {
  const sellerId = route?.params?.sellerId;
  const type = route?.params?.type;
  const { t } = useLanguage();

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [productData, setProductData] = useState([]);
  const [lastDoc, setLastDoc] = useState(null);
  const [isEnd, setIsEnd] = useState(false);

  const collection = type === 'car' ? FIREBASE_COLLECTION.CARS : FIREBASE_COLLECTION.HOUSES;
  const Component = type === 'car' ? MyListeningCarDataView : MyListeningHouseDataView;

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async (loadMore = false) => {
    if (loadMore && (loadingMore || isEnd)) return;

    loadMore ? setLoadingMore(true) : setLoading(true);

    const { data, lastVisible, isEnd: endReached } = await paginateFirestoreCollection({
      collectionPath: collection,
      whereField: 'userId',
      whereValue: sellerId,
      orderByField: 'createdAt',
      pageSize: PAGE_SIZE,
      lastDoc: loadMore ? lastDoc : null,
    });

    setProductData(prev => loadMore ? [...prev, ...data] : data);
    setLastDoc(lastVisible);
    setIsEnd(endReached);

    loadMore ? setLoadingMore(false) : setLoading(false);
  };

  return (
    <Layout style={styles.container}>
      <AppHeader
        title={type === 'car' ? t('sellerCars') : t('sellerHouse')}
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
        <FlatList
          data={Array.from({ length: 6 })}
          keyExtractor={(_, index) => index.toString()}
          contentContainerStyle={{ paddingHorizontal: '5%', paddingTop: 10 }}
          renderItem={() => <HomeSkeleton />}
        />
      ) : (

        <FlatList
          bounces={false}
          data={productData}
          overScrollMode='never'
          ListEmptyComponent={<View style={{ justifyContent: 'center', alignItems: 'center', flex: 1, marginTop : hp(40) }}>
            <Text style={{color : COLORS?.black, fontSize : 18, fontWeight : "600"}}>No Data Found</Text>
          </View>}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: '5%' }}
          renderItem={({ item, index }) => (
            <Component index={index} item={item} sellerProfile />
          )}
          onEndReachedThreshold={0.5}
          onEndReached={() => fetchData(true)}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator style={{ marginVertical: 12 }} color={COLORS.primary} />
            ) : null
          }
        />
      )}
    </Layout>
  );
};

export default SellerListingScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loader: {
    flex: 1,
    ...commonStyles.center,
  },
});
