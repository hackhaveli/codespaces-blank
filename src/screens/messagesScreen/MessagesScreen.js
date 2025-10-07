import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  TextInput,
  View,
  Text,
  Modal,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { getDocumentData, uploadImage } from '../../services';
import firestore from '@react-native-firebase/firestore';
import { handleOwnerAcceptReservation, handleOwnerRejectReservation, handleUserInitiatePayment } from '../../utils/reservationFlow';
import { Layout, Pressable, VectorIcon } from '../../common';
import { useApp, useAuth, useLanguage } from '../../contexts';
import {
  ImageComponent,
} from '../../components';
import { KeyboardAwareFlatList } from 'react-native-keyboard-aware-scroll-view';
import {
  COLORS,
  commonStyles,
  FIREBASE_COLLECTION,
  hp,
  wp,
  SCREEN,
  STORAGE,
  TEXT_STYLE,
} from '../../enums';
import { openGallery } from '../../helpers';
import { setActiveChatId } from '../../navigation/chatState';
import PostCardMessageView from '../../components/PostCardMessageView';

const PAGE_SIZE = 30;

// Ensure no duplicate message objects by id
const uniqueById = (arr) => {
  const seen = new Set();
  const out = [];
  for (const m of arr) {
    const key = m?.id || `${m?.sender || 's'}-${m?.receiver || 'r'}-${m?.timestamp?.toMillis?.() || m?.timestamp || ''}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(m);
    }
  }
  return out;
};

const MessageScreen = ({ route, navigation }) => {
  const chatId = route?.params?.chatId;
  const otherUserId = route?.params?.otherUserId;
  const user = route?.params?.user;
  const referencePost = route?.params?.referencePost;

  const { t } = useLanguage();
  const { currentUser } = useAuth();
  const { sendNotification } = useApp();

  const [sendingAutoMessage, setSendingAutoMessage] = useState(false);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inputText, setInputText] = useState('');
  const [otherUser, setOtherUser] = useState(user?.uid ? user : {});
  const [disabled, setDisabled] = useState(false);
  const [showPaymentPrompt, setShowPaymentPrompt] = useState(false);
  const [paymentPayload, setPaymentPayload] = useState(null);

  // Pagination state
  const [lastDoc, setLastDoc] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const flatListRef = useRef();

  // Enable Firestore offline persistence once on mount
  useEffect(() => {
    firestore().settings({ persistence: true });
  }, []);
  // Track active chat id for notification suppression
  useEffect(() => {
    setActiveChatId(chatId);
    return () => setActiveChatId(null);
  }, [chatId]);

  // Ensure ALL unread messages in this chat are marked read (not just first page)
  useEffect(() => {
    const markAllUnreadOnOpen = async () => {
      try {
        if (!chatId || !currentUser?.uid) return;
        
        console.log('Marking all unread messages as read for chat:', chatId);
        
        const snapshot = await firestore()
          .collection(FIREBASE_COLLECTION.CHATS)
          .doc(chatId)
          .collection(FIREBASE_COLLECTION.MESSAGES)
          .where('receiver', '==', currentUser.uid)
          .where('read', '==', false)
          .get();

        if (!snapshot.empty) {
          console.log(`Found ${snapshot.docs.length} unread messages to mark as read`);
          const batch = firestore().batch();
          snapshot.docs.forEach(doc => {
            batch.update(doc.ref, { read: true });
            console.log(`Marking message ${doc.id} as read`);
          });
          await batch.commit();
          console.log('Successfully marked all messages as read');
        } else {
          console.log('No unread messages found');
        }
      } catch (e) {
        console.error('markAllUnreadOnOpen error:', e);
      }
    };
    
    // Add a small delay to ensure the chat has loaded
    const timer = setTimeout(markAllUnreadOnOpen, 300);
    return () => clearTimeout(timer);
  }, [chatId, currentUser?.uid]);

  // Fetch other user info if not passed
  const fetchOtherUser = useCallback(async () => {
    if (!otherUser?.uid) {
      setLoading(true);
      try {
        const userData = await getDocumentData(
          FIREBASE_COLLECTION.USERS,
          otherUserId
        );
        setOtherUser(userData);
      } catch (err) {
        console.warn('Failed to fetch other user:', err);
      }
      setLoading(false);
    } else {
      setLoading(false);
    }
  }, [otherUser, otherUserId]);

  useEffect(() => {
    fetchOtherUser();
  }, [fetchOtherUser]);

  // Load initial messages page
  const fetchMessagesPage = useCallback(async () => {
    if (!chatId) return;
    setLoadingMore(true);

    let query = firestore()
      .collection(FIREBASE_COLLECTION.CHATS)
      .doc(chatId)
      .collection(FIREBASE_COLLECTION.MESSAGES)
      .orderBy('timestamp', 'desc')
      .limit(PAGE_SIZE);

    if (lastDoc) query = query.startAfter(lastDoc);

    try {
      const snapshot = await query.get();
      if (!snapshot.empty) {
        const newMessages = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        setMessages((prev) => uniqueById([...prev, ...newMessages]));
        setLastDoc(snapshot.docs[snapshot.docs.length - 1]);
      }
    } catch (error) {
      console.warn('Error fetching messages page:', error);
    }
    setLoadingMore(false);
  }, [chatId, lastDoc]);

  // Subscribe to latest messages in real-time
  useEffect(() => {
    if (!chatId) return;

    const unsubscribe = firestore()
      .collection(FIREBASE_COLLECTION.CHATS)
      .doc(chatId)
      .collection(FIREBASE_COLLECTION.MESSAGES)
      .orderBy('timestamp', 'desc')
      .limit(PAGE_SIZE)
      .onSnapshot(
        (querySnapshot) => {
          console.log('📱 MessagesScreen real-time update for chat:', chatId);
          console.log('📱 Query snapshot size:', querySnapshot.docs.length);
          const fetchedMessages = querySnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
          console.log('📱 Fetched messages:', fetchedMessages.map(m => ({ id: m.id, type: m.type, sender: m.sender, receiver: m.receiver })));
          setMessages(uniqueById(fetchedMessages));
          setLastDoc(
            querySnapshot.docs[querySnapshot.docs.length - 1] || null
          );

          // Detect incoming payment prompt for this user
          const newest = fetchedMessages?.[0];
          console.log('📱 Newest message:', newest ? { id: newest.id, type: newest.type } : 'none');
          // Removed automatic popup for payment prompt - user will see message card instead
        },
        (error) => {
          console.error('Realtime messages listener error:', error);
        }
      );

    return () => unsubscribe();
  }, [chatId]);

  // Mark individual new messages as read when they appear in the messages list
  useEffect(() => {
    if (!chatId || !currentUser?.uid || messages.length === 0) return;

    const batch = firestore().batch();
    let hasNewUnread = false;

    // Only process the most recent messages (to avoid marking old ones repeatedly)
    const recentMessages = messages.slice(0, 10);
    
    recentMessages.forEach((message) => {
      if (message.receiver === currentUser.uid && !message.read) {
        const msgRef = firestore()
          .collection(FIREBASE_COLLECTION.CHATS)
          .doc(chatId)
          .collection(FIREBASE_COLLECTION.MESSAGES)
          .doc(message.id);
        batch.update(msgRef, { read: true });
        hasNewUnread = true;
        console.log(`Marking new message ${message.id} as read`);
      }
    });

    if (hasNewUnread) {
      batch.commit().catch((e) =>
        console.warn('Failed to mark new messages as read:', e)
      );
    }
  }, [messages.length, chatId, currentUser?.uid]); // Only trigger when messages.length changes

  // Mark messages as read when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      const markUnreadOnFocus = async () => {
        if (!chatId || !currentUser?.uid) return;
        
        try {
          console.log('Screen focused - checking for unread messages in chat:', chatId);
          
          const snapshot = await firestore()
            .collection(FIREBASE_COLLECTION.CHATS)
            .doc(chatId)
            .collection(FIREBASE_COLLECTION.MESSAGES)
            .where('receiver', '==', currentUser.uid)
            .where('read', '==', false)
            .get();

          if (!snapshot.empty) {
            console.log(`Found ${snapshot.docs.length} unread messages on focus`);
            const batch = firestore().batch();
            snapshot.docs.forEach(doc => {
              batch.update(doc.ref, { read: true });
            });
            await batch.commit();
            console.log('Marked all unread messages as read on focus');
          }
        } catch (e) {
          console.error('markUnreadOnFocus error:', e);
        }
      };

      // Small delay to ensure we don't interfere with initial load
      const timer = setTimeout(markUnreadOnFocus, 100);
      return () => clearTimeout(timer);
    }, [chatId, currentUser?.uid])
  );

  // Helper to get other participant
  const getOtherParticipant = useCallback(
    (chatIdParam) => {
      if (!chatIdParam) return null;
      const participants = chatIdParam.split('_');
      return participants.find(
        (participant) => participant !== currentUser?.uid
      );
    },
    [currentUser]
  );

  // Optimistic UI message
  const addOptimisticMessage = useCallback(
    (messageContent) => {
      const optimisticMessage = {
        id: `local-${Date.now()}`,
        sender: currentUser.uid,
        receiver: getOtherParticipant(chatId),
        ...messageContent,
        read: false,
        timestamp: new Date(),
      };
      setMessages((prev) => [optimisticMessage, ...prev]);
    },
    [chatId, currentUser, getOtherParticipant]
  );

  // Navigate to post
  const handleNavigateToItem = useCallback(
    (post) => {
      console.log('🎨 handleNavigateToItem called with:', post);
      if (!post) {
        console.log('🎨 handleNavigateToItem: no post, returning');
        return;
      }
      if (post.type) {
        navigation.navigate(SCREEN.CAR_DETAILS, { item: post });
      } else if (post.houseType) {
        navigation.navigate(SCREEN.HOUSE_DETAILS, { item: post });
      } else {
        console.warn('Unknown post type');
      }
    },
    [navigation]
  );

  const handleReservationAccept = useCallback(async (msg) => {
    try {
      const receiver = getOtherParticipant(chatId);
      const chatRef = firestore().collection(FIREBASE_COLLECTION.CHATS).doc(chatId);
      const messagesRef = chatRef.collection(FIREBASE_COLLECTION.MESSAGES);

      // Update reservation document status to 'confirmed' and set paymentCompleted to false
      let reservationData = null;
      if (msg?.reservationId) {
        await firestore().collection(FIREBASE_COLLECTION.RESERVATIONS).doc(msg.reservationId).set({ 
          status: 'confirmed',
          paymentCompleted: false,
          totalPrice: msg?.totalPrice || 0
        }, { merge: true });
        
        // Get the reservation data to fetch totalPrice
        const reservationDoc = await firestore().collection(FIREBASE_COLLECTION.RESERVATIONS).doc(msg.reservationId).get();
        reservationData = reservationDoc.data();
        console.log('Reservation document data:', reservationData);
      }

      // Send payment prompt message with payload for navigation (single actionable card)
      console.log('Original reservation message data:', msg);
      const payMsg = {
        sender: currentUser.uid,
        receiver,
        type: 'payment_prompt',
        message: t('completePaymentReminder'),
        postRef: msg?.postRef,
        reservationId: msg?.reservationId,
        startDate: msg?.startDate,
        endDate: msg?.endDate,
        perDay: msg?.perDay,
        days: msg?.days,
        totalPrice: msg?.totalPrice || reservationData?.totalPrice, // Get total price from reservation document if not in message
        read: false,
        timestamp: firestore.FieldValue.serverTimestamp(),
      };
      console.log('Payment prompt message being sent:', payMsg);
      await messagesRef.add(payMsg);
      await chatRef.set({ lastMessage: payMsg }, { merge: true });

      // Push notify user to complete payment
      const userData = await getDocumentData(FIREBASE_COLLECTION.USERS, receiver);
      if (userData?.fcmToken) {
        await sendNotification(
          t('payment'),
          t('completePaymentReminder'),
          userData.fcmToken,
          receiver,
          'booking',
          currentUser?.uid,
          {
            action: 'open_payment',
            chatId,
            ownerId: currentUser?.uid,
            reservationId: msg?.reservationId,
            startDate: msg?.startDate,
            endDate: msg?.endDate,
            itemData: {
              price: msg?.perDay,
              name: msg?.postRef?.name || '',
              model: msg?.postRef?.model || '',
            },
          }
        );
      }
    } catch (e) {
      console.warn('handleReservationAccept error', e);
    }
  }, [chatId, currentUser?.uid, getOtherParticipant, t]);

  const handleReservationCancel = useCallback(async (msg) => {
    try {
      const receiver = getOtherParticipant(chatId);
      const chatRef = firestore().collection(FIREBASE_COLLECTION.CHATS).doc(chatId);
      const messagesRef = chatRef.collection(FIREBASE_COLLECTION.MESSAGES);

      if (msg?.reservationId) {
        await firestore().collection(FIREBASE_COLLECTION.RESERVATIONS).doc(msg.reservationId).set({ status: 'cancelled' }, { merge: true });
      }

      const cancelMsg = {
        sender: currentUser.uid,
        receiver,
        type: 'reservation_cancelled',
        message: t('reservationCancelled') + '. ' + t('refundProcessed', { amount: 'GNF ' + (msg?.amount || 0).toLocaleString() }),
        read: false,
        timestamp: firestore.FieldValue.serverTimestamp(),
        reservationData: {
          reservationId: msg?.reservationId,
          title: msg?.postRef?.name || msg?.postRef?.model || 'Reservation',
          amount: msg?.amount || 0
        }
      };
      await messagesRef.add(cancelMsg);
      await chatRef.set({ lastMessage: cancelMsg }, { merge: true });
    } catch (e) {
      console.warn('handleReservationCancel error', e);
    }
  }, [chatId, currentUser?.uid, getOtherParticipant, t]);

  // Handle owner accepting reservation request
  const handleReservationRequestAccept = useCallback(async (msg) => {
    try {
      await handleOwnerAcceptReservation(msg, currentUser.uid, currentUser, t);
    } catch (e) {
      console.warn('handleReservationRequestAccept error', e);
    }
  }, [currentUser, t]);

  // Handle owner rejecting reservation request
  const handleReservationRequestReject = useCallback(async (msg) => {
    try {
      await handleOwnerRejectReservation(msg, currentUser.uid, currentUser, t);
    } catch (e) {
      console.warn('handleReservationRequestReject error', e);
    }
  }, [currentUser, t]);

  // Handle user initiating payment from accepted reservation
  const handleReservationAcceptedPay = useCallback(async (msg) => {
    try {
      await handleUserInitiatePayment(msg, currentUser.uid, navigation, t);
    } catch (e) {
      console.warn('handleReservationAcceptedPay error', e);
    }
  }, [currentUser, navigation, t]);

  // Render messages
  const renderMessage = useCallback(
    ({ item }) => {
      console.log('🎨 Rendering message:', { id: item.id, type: item.type, sender: item.sender, receiver: item.receiver });
      const isCurrentUser = item.sender === currentUser.uid;
      if (item.type === 'file')
        return (
          <View
            style={[
              styles.messageBubble,
              isCurrentUser
                ? styles.userMessage
                : styles.otherMessage,
            ]}
          >
            <ImageComponent item={item} />
          </View>
        );

      if (
        item.type === 'post' ||
        item.type === 'reservation' ||
        item.type === 'payment_prompt' ||
        item.type === 'reservation_request' ||
        item.type === 'reservation_accepted' ||
        item.type === 'reservation_cancelled' ||
        item.type === 'withdrawal_request' ||
        item.type === 'payment_notification' ||
        item.type === 'payment_confirmation'
      ) {
        console.log('🎨 MessagesScreen calling PostCardMessageView for type:', item.type, 'item:', { id: item.id, type: item.type });
        return (
          <Pressable
            onPress={() => handleNavigateToItem(item.postRef)}
          >
            <PostCardMessageView
              item={{
                ...item,
                onPay: () => {
                  if (item.type === 'reservation_accepted') {
                    handleReservationAcceptedPay(item);
                  } else {
                    const payload = item || {};
                    console.log('Payment navigation payload:', payload);
                    
                    // Calculate totalPrice if not available (perDay * days)
                    let calculatedTotalPrice = payload?.totalPrice;
                    if (!calculatedTotalPrice && payload?.perDay && payload?.days) {
                      const baseTotal = payload.perDay * payload.days;
                      const serviceFee = Math.round(baseTotal * 0.05); // 5% service fee
                      calculatedTotalPrice = baseTotal + serviceFee;
                      console.log('Calculated totalPrice:', calculatedTotalPrice, '(baseTotal:', baseTotal, '+ serviceFee:', serviceFee, ')');
                    }
                    
                    const itemPayload = {
                      price: payload?.perDay || payload?.postRef?.price,
                      name: payload?.postRef?.name || '',
                      model: payload?.postRef?.model || '',
                    };
                    const navigationParams = {
                      itemData: itemPayload,
                      startDate: payload?.startDate,
                      endDate: payload?.endDate,
                      notes: '',
                      chatId,
                      ownerId: getOtherParticipant(chatId),
                      reservationId: payload?.reservationId,
                      totalPrice: calculatedTotalPrice, // Use calculated or passed total price
                    };
                    console.log('Navigating to PaymentScreen with params:', navigationParams);
                    navigation.navigate(SCREEN.PAYMENT, navigationParams);
                  }
                },
                onLater: () => {},
              }}
              onAccept={item.type === 'reservation_request' ? handleReservationRequestAccept : handleReservationAccept}
              onCancel={item.type === 'reservation_request' ? handleReservationRequestReject : handleReservationCancel}
            />
          </Pressable>
        );
      }

      return (
        <View
          style={[
            styles.messageBubble,
            isCurrentUser
              ? styles.userMessage
              : styles.otherMessage,
          ]}
        >
          <Text
            style={
              isCurrentUser
                ? styles.userMessageText
                : styles.otherMessageText
            }
          >
            {item.message}
          </Text>
          <View style={[
            { flexDirection: 'row', alignItems: 'center', marginTop: hp(0.5) }, 
            isCurrentUser && { justifyContent: 'flex-end' }
          ]}>
            <Text style={[
              styles.timestampText,
              isCurrentUser && styles.userTimestampText
            ]}>
              {item?.timestamp?.seconds
                ? new Date(item.timestamp.seconds * 1000).toLocaleTimeString()
                : item?.timestamp?.toDate?.()
                ? item.timestamp.toDate().toLocaleTimeString()
                : ''}
            </Text>
            {isCurrentUser && (
              <VectorIcon
                size={hp(1.8)}
                type={'Ionicons'}
                color={COLORS.white}
                style={{ marginLeft: wp(1) }}
                name={item?.read ? 'checkmark-done' : 'checkmark'}
              />
            )}
          </View>
        </View>
      );
    },
    [handleNavigateToItem, currentUser]
  );

  // Send message
  const onSendMessage = useCallback(async () => {
    if (!inputText.trim()) return;

    setDisabled(true);
    addOptimisticMessage({ message: inputText, type: 'message' });

    try {
      const sender = currentUser.uid;
      const receiver = getOtherParticipant(chatId);

      const chatRef = firestore()
        .collection(FIREBASE_COLLECTION.CHATS)
        .doc(chatId);
      const messagesRef = chatRef.collection(
        FIREBASE_COLLECTION.MESSAGES
      );

      const chatDoc = await chatRef.get();
      if (!chatDoc.exists) {
        await chatRef.set({ participants: [sender, receiver] });
      }

      const formattedMessage = {
        sender,
        receiver,
        message: inputText,
        read: false,
        type: 'message',
        timestamp: firestore.FieldValue.serverTimestamp(),
      };

      await messagesRef.add(formattedMessage);
      await chatRef.update({
        lastMessage: {
          text: inputText,
          timestamp: firestore.FieldValue.serverTimestamp(),
          sender,
          receiver,
          read: false,
          type: 'message',
        },
      });

      setInputText('');
    } catch (error) {
      console.error('Error in onSendMessage():', error);
    } finally {
      setDisabled(false);
    }
  }, [
    addOptimisticMessage,
    chatId,
    currentUser,
    inputText,
    getOtherParticipant,
  ]);

  // Send attachment
  const onAddPress = useCallback(async () => {
    try {
      const file = await openGallery();
      if (!file?.path) return;

      setDisabled(true);

      const uploadedFileUrl = await uploadImage(
        file.path,
        STORAGE.ATTACHMENTS
      );

      if (uploadedFileUrl === 'false')
        throw new Error('Upload failed');

      const sender = currentUser.uid;
      const receiver = getOtherParticipant(chatId);
      const chatRef = firestore()
        .collection(FIREBASE_COLLECTION.CHATS)
        .doc(chatId);
      const messagesRef = chatRef.collection(
        FIREBASE_COLLECTION.MESSAGES
      );

      const chatDoc = await chatRef.get();
      if (!chatDoc.exists) {
        await chatRef.set({ participants: [sender, receiver] });
      }

      const formattedMessage = {
        sender,
        receiver,
        fileUrl: uploadedFileUrl,
        fileType: file.type || 'file',
        fileName: file.name || 'attachment',
        read: false,
        type: 'file',
        timestamp: firestore.FieldValue.serverTimestamp(),
      };

      await messagesRef.add(formattedMessage);
      await chatRef.update({
        lastMessage: {
          fileUrl: uploadedFileUrl,
          fileName: file.name || 'attachment',
          timestamp: firestore.FieldValue.serverTimestamp(),
          sender,
          receiver,
          read: false,
          type: 'file',
        },
      });
    } catch (error) {
      console.error('Error in onAddPress():', error);
    } finally {
      setDisabled(false);
    }
  }, [chatId, currentUser, getOtherParticipant]);

  // Auto message for reference post
  useEffect(() => {
    const sendAutoMessage = async () => {
      if (!referencePost?.id) return;
      if (!otherUser?.uid) return;

      const sender = currentUser.uid;
      const receiver = getOtherParticipant(chatId);

      const chatRef = firestore()
        .collection(FIREBASE_COLLECTION.CHATS)
        .doc(chatId);
      const messagesRef = chatRef.collection(
        FIREBASE_COLLECTION.MESSAGES
      );

      const existing = await messagesRef
        .where('postRef.id', '==', referencePost.id)
        .limit(1)
        .get();

      if (!existing.empty) return;

      setSendingAutoMessage(true);

      const autoMessage = {
        sender,
        receiver,
        message: 'Salut je suis intéressé par votre offre',
        type: 'post',
        read: false,
        timestamp: firestore.FieldValue.serverTimestamp(),
        postRef: referencePost,
      };

      await messagesRef.add(autoMessage);
      await chatRef.set(
        {
          participants: [sender, receiver],
          lastMessage: {
            ...autoMessage,
            text: autoMessage.message,
          },
        },
        { merge: true }
      );

      setSendingAutoMessage(false);
    };

    sendAutoMessage();
  }, [chatId, currentUser, otherUser, referencePost, getOtherParticipant]);

  const memorizedMessages = useMemo(() => {
    console.log('📋 MessagesScreen - memorizedMessages updated:', messages.map(m => ({ id: m.id, type: m.type, sender: m.sender, receiver: m.receiver })));
    return messages;
  }, [messages]);

  if (loading) {
    return (
      <View style={styles.loaderScreen}>
        <View style={styles.loader}>
          <ActivityIndicator color={COLORS.primary} />
        </View>
      </View>
    );
  }

  return (
    <LinearGradient
      colors={['#eae6ff', '#f4f4f4']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={{ flex: 1 }}
    >
      <Layout style={{ backgroundColor: 'transparent' }}>
        <View style={styles.mainScreen}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
          keyboardVerticalOffset={hp(8)}
        >
          <KeyboardAwareFlatList
            inverted
            data={memorizedMessages}
            keyExtractor={(item, index) => item?.id || `${item?.sender || 's'}-${item?.receiver || 'r'}-${item?.timestamp?.toMillis?.() || item?.timestamp || index}`}
            bounces={false}
            ref={flatListRef}
            overScrollMode="never"
            renderItem={renderMessage}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listStyle}
            initialNumToRender={20}
            maxToRenderPerBatch={20}
            removeClippedSubviews={true}
            onEndReachedThreshold={0.2}
            onEndReached={() => {
              if (!loadingMore) fetchMessagesPage();
            }}
            ListFooterComponent={
              loadingMore ? (
                <ActivityIndicator
                  size="small"
                  color={COLORS.primary}
                />
              ) : null
            }
          />

          {/* Payment Prompt Modal removed - user will interact with message card instead */}

          <View style={styles.inputContainer}>
            <Pressable
              disabled={disabled}
              onPress={onAddPress}
              style={styles.cameraBtn}
            >
              <VectorIcon
                name="camera"
                type="Entypo"
                size={20}
                color={COLORS.white}
              />
            </Pressable>

            <TextInput
              editable={!sendingAutoMessage && !disabled}
              value={inputText}
              style={styles.inputStyle}
              onChangeText={setInputText}
              placeholderTextColor={COLORS.grey}
              placeholder={t('messagePlaceholder')}
            />

            <Pressable
              disabled={disabled}
              onPress={onSendMessage}
              style={styles.sendButton}
            >
              <VectorIcon
                name="send"
                type="Feather"
                size={22}
                color={COLORS.white}
              />
            </Pressable>
          </View>
        </KeyboardAvoidingView>
        </View>
      </Layout>
    </LinearGradient>
  );
};

export default MessageScreen;

const styles = StyleSheet.create({
  mainScreen: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: hp(2),
  },
  modalCard: {
    width: '90%',
    backgroundColor: COLORS.white,
    borderRadius: hp(1.2),
    padding: hp(2),
  },
  modalTitle: {
    ...TEXT_STYLE.textSemiBold,
    fontSize: hp(2),
    color: COLORS.black,
    marginBottom: hp(0.5),
  },
  modalText: {
    ...TEXT_STYLE.textMedium,
    color: COLORS.black,
    marginBottom: hp(1.5),
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    columnGap: wp(2),
  },
  modalBtn: {
    paddingVertical: hp(1),
    paddingHorizontal: wp(3),
    borderRadius: hp(1),
  },
  modalBtnText: {
    color: COLORS.white,
    ...TEXT_STYLE.textSmallBold,
  },
  listStyle: {
    paddingHorizontal: '4%',
    flexGrow: 1,
  },
  messageBubble: {
    maxWidth: '75%',
    padding: hp(1.2),
    borderRadius: hp(1.5),
    marginVertical: hp(0.5),
  },
  userMessage: {
    backgroundColor: COLORS.primary,
    alignSelf: 'flex-end',
  },
  otherMessage: {
    backgroundColor: COLORS.black,
    alignSelf: 'flex-start',
  },
  userMessageText: {
    color: COLORS.white,
  },
  otherMessageText: {
    color: COLORS.white,
  },
  timestampText: {
    fontSize: 11,
    color: COLORS.grey,
    opacity: 0.7,
  },
  userTimestampText: {
    color: COLORS.white,
    opacity: 0.8,
  },
  inputContainer: {
    backgroundColor: COLORS.offWhite,
    ...commonStyles.justifyView,
    paddingHorizontal: '3%',
    paddingBottom: hp(1),
    columnGap: '2%',
    borderTopWidth: 1,
    borderTopColor: COLORS.light,
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputStyle: {
    ...TEXT_STYLE.textMedium,
    flex: 1,
    fontSize: 15,
    paddingVertical: hp(1.7),
  },
  sendButton: {
    height: hp(4.7),
    width: hp(4.7),
    paddingTop: hp(0.4),
    borderRadius: hp(4.5),
    ...commonStyles.center,
    backgroundColor: COLORS.primary,
  },
  cameraBtn: {
    height: hp(4.7),
    width: hp(4.7),
    borderRadius: hp(4.5),
    ...commonStyles.center,
    backgroundColor: COLORS.primary,
  },
  loaderScreen: {
    flex: 1,
    ...commonStyles.center,
    backgroundColor: COLORS.background,
  },
  loader: {
    height: hp(7),
    width: hp(7),
    borderRadius: hp(1.5),
    ...commonStyles.center,
    ...commonStyles.shadow_3,
    backgroundColor: COLORS.white,
  },
});
