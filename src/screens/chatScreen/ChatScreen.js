import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  View,
  TextInput,
  Keyboard,
  Animated,
  Easing,
  Pressable as RNPressable,Text
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { Label, Layout, Pressable, VectorIcon } from '../../common';
import { useAuth, useLanguage } from '../../contexts';
import { ChatView } from '../../components';
import firestore from '@react-native-firebase/firestore';
import { hp, wp, FIREBASE_COLLECTION, COLORS, TEXT_STYLE } from '../../enums';
import { debounce } from 'lodash';

const ChatScreen = ({ navigation }) => {
  const { t } = useLanguage();
  const { currentUser } = useAuth();

  const [conversations, setConversations] = useState([]);
  const [filteredConversations, setFilteredConversations] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const searchInputRef = useRef(null);
  const searchAnim = useRef(new Animated.Value(0)).current;

  /** Real-time fetch */
  useEffect(() => {
    if (!currentUser?.uid) return;

    const conversationsRef = firestore()
      .collection(FIREBASE_COLLECTION.CHATS)
      .where('participants', 'array-contains', currentUser.uid);

    const unsubscribe = conversationsRef.onSnapshot((querySnapshot) => {
      const fetched = querySnapshot.docs.map((doc) => ({
        ...doc.data(),
        id: doc.id,
      }));

      const sorted = fetched.sort((a, b) => {
        const timeA = a.lastMessage?.timestamp?.toMillis?.() || 0;
        const timeB = b.lastMessage?.timestamp?.toMillis?.() || 0;
        return timeB - timeA;
      });

      setConversations((prev) => {
        const prevStr = JSON.stringify(prev);
        const newStr = JSON.stringify(sorted);
        if (prevStr !== newStr) {
          setFilteredConversations(sorted);
          return sorted;
        }
        return prev;
      });
    });

    return () => unsubscribe();
  }, [currentUser?.uid]);

  // Pull-to-refresh (optional)
  const onRefresh = useCallback(async () => {
    if (!currentUser?.uid) return;
    setRefreshing(true);
    try {
      // manual refresh if needed
    } catch (error) {
      console.error('Refresh error:', error);
    } finally {
      setRefreshing(false);
    }
  }, [currentUser?.uid]);

  const renderEmpty = useCallback(
    () => (
      <View style={styles.emptyView}>
        <Label style={styles.emptyText}>{t('noConversationFound')}</Label>
      </View>
    ),
    [t],
  );

  // Toggle search bar
  const toggleSearch = useCallback(() => {
    if (isSearching) {
      Animated.timing(searchAnim, {
        toValue: 0,
        duration: 200,
        easing: Easing.out(Easing.ease),
        useNativeDriver: false,
      }).start(() => {
        setIsSearching(false);
        setSearchQuery('');
        setFilteredConversations(conversations);
        Keyboard.dismiss();
      });
    } else {
      setIsSearching(true);
      Animated.timing(searchAnim, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.ease),
        useNativeDriver: false,
      }).start(() => {
        searchInputRef.current?.focus();
      });
    }
  }, [isSearching, conversations, searchAnim]);

  // Debounced search
  const debouncedSearch = useMemo(
    () =>
      debounce((query) => {
        if (!query.trim()) {
          setFilteredConversations(conversations);
          return;
        }
        const q = query.toLowerCase();
        const filtered = conversations.filter((c) => {
          const message = c.lastMessage?.message?.toLowerCase() || '';
          const name = c.otherUserName?.toLowerCase() || '';
          return message.includes(q) || name.includes(q);
        });
        setFilteredConversations(filtered);
      }, 300),
    [conversations],
  );

  useEffect(() => {
    debouncedSearch(searchQuery);
    return () => debouncedSearch.cancel();
  }, [searchQuery, debouncedSearch]);

  // Animated styles
  const headerAnimatedStyle = {
    opacity: searchAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0], extrapolate: 'clamp' }),
    transform: [
      { translateX: searchAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }) },
    ],
  };

  const searchAnimatedStyle = {
    transform: [
      { translateX: searchAnim.interpolate({ inputRange: [0, 1], outputRange: [wp(100), 0] }) },
    ],
    opacity: searchAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }),
  };

  const renderHeader = useCallback(() => (
    <View style={styles.headerContainer}>
      <Animated.View style={[styles.titleRow, headerAnimatedStyle]}>
        <Label style={styles.headerText} numberOfLines={1} ellipsizeMode="tail">
          {t('messages')}
        </Label>
        <Pressable
          onPress={toggleSearch}
          style={styles.searchButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          testID="search-button"
        >
          <Text style={styles.searchIcon}>🔍</Text>
        </Pressable>
      </Animated.View>

      <Animated.View
        pointerEvents={isSearching ? 'auto' : 'none'}
        style={[styles.searchContainer, searchAnimatedStyle]}
      >
        <TextInput
          ref={searchInputRef}
          style={styles.searchInput}
          placeholder={t('searchMessages')}
          placeholderTextColor={COLORS.gray}
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
        <RNPressable
          onPress={toggleSearch}
          style={styles.closeButton}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <VectorIcon name="close" type="antdesign" size={hp(3)} color={COLORS.primary} />
        </RNPressable>
      </Animated.View>
    </View>
  ), [t, toggleSearch, searchQuery, isSearching, searchAnim]);

  const renderItem = useCallback(({ item }) => <ChatView item={item} />, []);

  return (
    <LinearGradient
      colors={['#eae6ff', '#f4f4f4']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={{ flex: 1 }}
    >
      <Layout style={{ backgroundColor: 'transparent' }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
          keyboardVerticalOffset={hp(8)}
        >
          <View style={styles.mainScreen}>
          {renderHeader()}
          <FlatList
            data={filteredConversations}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            ListEmptyComponent={renderEmpty}
            onRefresh={onRefresh}
            refreshing={refreshing}
            bounces
            overScrollMode="never"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listLayout}
            removeClippedSubviews
            initialNumToRender={10}
            maxToRenderPerBatch={10}
            windowSize={5}
            keyboardShouldPersistTaps="handled"
          />
          </View>
        </KeyboardAvoidingView>
      </Layout>
    </LinearGradient>
  );
};

export default ChatScreen;

const styles = StyleSheet.create({
  mainScreen: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  listLayout: {
    flexGrow: 1,
    paddingBottom: hp(2),
    paddingHorizontal: '5%',
  },
  emptyView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: hp(30),
  },
  emptyText: {
    ...TEXT_STYLE.bigText,
    color: COLORS.primary,
    textAlign: 'center',
    width: '80%',
  },
  headerContainer: {
    minHeight: hp(8),
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.2),
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
    elevation: 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    zIndex: 10,
    overflow: 'visible',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 11,
  },
  headerText: {
    ...TEXT_STYLE.bigTextBold,
    color: COLORS.primary,
    fontSize: hp(2.2),
    flexShrink: 1,
    marginRight: wp(3),
  },
  searchButton: {
    width: hp(4.5),
    height: hp(4.5),
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 12,
    marginLeft: wp(2),
    backgroundColor: COLORS.offWhite,
    borderRadius: hp(2.25),
  },
  searchIcon: {
    fontSize: hp(2.5),
    color: COLORS.primary,
    textAlign: 'center',
    lineHeight: hp(3),
  },
  searchContainer: {
    position: 'absolute',
    left: wp(4),
    right: wp(4),
    top: hp(1.2),
    height: hp(5.6),
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.offWhite,
    borderRadius: hp(3),
    paddingHorizontal: wp(3),
    borderWidth: 1,
    borderColor: COLORS.primary + '40',
    zIndex: 20,
  },
  searchInput: {
    flex: 1,
    ...TEXT_STYLE.text,
    color: COLORS.primary,
    padding: 0,
    height: '100%',
    marginLeft: wp(1),
  },
  closeButton: {
    padding: hp(0.6),
    marginLeft: wp(1),
  },
});
