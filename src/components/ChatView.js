import { View, StyleSheet } from 'react-native'
import React, { useEffect, useState } from 'react'
import { IMAGES } from '../assets/images'
import { getDocumentData } from '../services'
import { useAuth, useLanguage } from '../contexts'
import { Label, Pressable, Image } from '../common'
import firestore from '@react-native-firebase/firestore'
import { useNavigation } from '@react-navigation/native'
import LinearGradient from 'react-native-linear-gradient'
import ShimmerPlaceholder from 'react-native-shimmer-placeholder'
import { hp, COLORS, commonStyles, SCREEN, TEXT_STYLE, wp, FIREBASE_COLLECTION } from '../enums'
import OptimizedImage from './OptimizedImage'

const ChatView = ({ item }) => {
    const { t } = useLanguage()
    const { currentUser } = useAuth()
    const { navigate } = useNavigation()

    const [user, setUser] = useState(null)
    const [otherUserId, setOtherUserId] = useState(null);
    const [loading, setLoading] = useState(true)
    const [hasUnread, setHasUnread] = useState(false)
    const [lastMessage, setLastMessage] = useState(null)

    const isSender = lastMessage?.sender === currentUser?.uid

    useEffect(() => {
        let unsubscribeLastMessage

        const initialize = async () => {
            try {
                setLoading(true)
                await fetchUser()
                unsubscribeLastMessage = subscribeToLastMessage()
            } catch (e) {
                console.log('Error initializing ChatView:', e)
            } finally {
                setLoading(false)
            }
        }

        initialize()

        return () => {
            if (unsubscribeLastMessage) unsubscribeLastMessage()
        }
    }, [])

    const fetchUser = async () => {
    try {
        const participants = item?.participants || []
        const currentUid = currentUser?.uid

        console.log("Current User ID:", currentUid)
        console.log("Participants:", participants)

        if (!currentUid || participants.length < 2) {
            console.warn("Invalid currentUser or not enough participants")
            return
        }

        const userId = participants.find(id => id !== currentUid)

        console.log("Other User ID:", userId)

        if (!userId) {
            console.warn("Could not find other user in participants")
            return
        }
         
        setOtherUserId(userId);

        

        const userData = await getDocumentData(FIREBASE_COLLECTION.USERS, userId)

        if (!userData) {
            console.warn("Fetched user data is null for:", userId)
        } else {
            // console.log("Fetched other user data:", userData)
            setUser(userData)
        }

    } catch (error) {
        console.log('Error fetching user:', error)
    }
}


    const subscribeToLastMessage = () => {
        try {
            return firestore()
                .collection(FIREBASE_COLLECTION.CHATS)
                .doc(item?.id)
                .collection(FIREBASE_COLLECTION.MESSAGES)
                .orderBy('timestamp', 'desc')
                .limit(1)
                .onSnapshot(snapshot => {
                    if (!snapshot.empty) {
                        const msg = snapshot.docs[0].data()
                        setLastMessage(msg)

                        const isUnread =
                            msg.receiver === currentUser?.uid && msg.read === false
                        setHasUnread(isUnread)
                    }
                })
        } catch (error) {
            console.log('Error setting up last message listener:', error)
            return null
        }
    }

    const formattedTime = lastMessage?.timestamp?.seconds
        ? new Date(lastMessage.timestamp.seconds * 1000).toLocaleDateString()
        : ''

    const imageLabel = isSender ? t('youSentAnImage') : t('youGotAnImage')

    const label = lastMessage?.type === 'file'
        ? imageLabel
        : lastMessage?.message

    if (loading) {
        return (
            <View style={styles.shimmerWrapper}>
                <ShimmerPlaceholder
                    LinearGradient={LinearGradient}
                    style={styles.shimmer}
                />
            </View>
        )
    }

    if (!user) return null

    return (
        <Pressable
            style={styles.groupContainer}
            onPress={() => navigate(SCREEN.MESSAGES, {
                user,
                chatId: item?.id,
                otherUserId
            })}
        >
            <OptimizedImage
                imageData={user?.profileImage || IMAGES.DUMMMY}
                style={styles.groupImage}
            />


            <View style={{ flex: 1 }}>
                <View style={commonStyles.justifyView}>
                    <Label style={styles.title} numberOfLines={1}>
                        {user?.name?.length > 16 ? `${user.name.substring(0, 16)}...` : user?.name}
                    </Label>
                    <Label style={styles.timeStyle}>{formattedTime}</Label>
                </View>

                <View style={styles.messageView}>
                    <Label 
                        variant="h7" 
                        style={[styles.messageText, hasUnread && styles.unreadMessageText]} 
                        numberOfLines={1}
                    >
                        {label}
                    </Label>
                    {hasUnread && <View style={styles.unreadDot} />}
                </View>
            </View>
        </Pressable>
    )
}

export default ChatView

const styles = StyleSheet.create({
    shimmerWrapper: {
        marginVertical: hp(1),
    },
    shimmer: {
        height: hp(8),
        width: '100%',
        borderRadius: hp(1),
    },
    groupContainer: {
        ...commonStyles.shadow_5,
        ...commonStyles.horizontalView,
        paddingVertical: hp(1.1),
        borderRadius: hp(1.5),
        paddingHorizontal: '3%',
        marginVertical: hp(1),
        backgroundColor: COLORS.white,
    },
    groupImage: {
        height: hp(6),
        width: hp(6),
        marginRight: '3%',
        borderRadius: hp(8),
    },
    title: {
        ...TEXT_STYLE.bigTextSemiBold,
        color: COLORS.black_2,
    },
    timeStyle: {
        ...TEXT_STYLE.smallText,
        color: COLORS.darkGrey,
    },
    messageView: {
        ...commonStyles.justifyView,
        marginTop: hp(0.2),
    },
    messageText: {
        ...TEXT_STYLE.smallText,
        color: COLORS.primary,
        marginTop: hp(0.3),
        width: '90%',
    },
    unreadMessageText: {
        ...TEXT_STYLE.smallTextSemiBold,
        color: COLORS.primary,
    },
    unreadDot: {
        width: hp(1.5),
        height: hp(1.5),
        borderRadius: hp(0.75),
        backgroundColor: COLORS.primary,
        marginLeft: 'auto',
        marginTop: hp(0.3),
    },
})
