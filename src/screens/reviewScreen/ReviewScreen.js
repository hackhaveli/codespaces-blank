import { Modal, StyleSheet, View, Alert, FlatList, ActivityIndicator } from 'react-native'
import React, { useState, useEffect } from 'react'
import { useAuth, useLanguage } from '../../contexts'
import { AppHeader, Rating, ReviewItem } from '../../components'
import { Button, Input, Layout, VectorIcon, Label } from '../../common'
import { addDocument, getCollectionDataWhereByOrder, getDocumentData } from '../../services'
import { COLORS, commonStyles, FIREBASE_COLLECTION, hp, SCREEN, TEXT_STYLE, wp } from '../../enums'

const ReviewScreen = ({ navigation, route }) => {
    const { t } = useLanguage()
    const { currentUser } = useAuth()
    const documentId = route?.params?.documentId

    const [modalVisible, setModalVisible] = useState(false)
    const [message, setMessage] = useState('')
    const [rating, setRating] = useState(0)
    const [loading, setLoading] = useState(false)
    const [reviewsData, setReviewsData] = useState([])
    const [fetching, setFetching] = useState(true)

    useEffect(() => {
        fetchReviews()
    }, [])

    const fetchReviews = async () => {
        try {
            setFetching(true)
            const reviews = await getCollectionDataWhereByOrder(FIREBASE_COLLECTION.REVIEWS, 'postId', documentId)

            let formattedReviews = []

            for (const item of reviews) {

                const userData = await getDocumentData(FIREBASE_COLLECTION.USERS, item?.userId)

                formattedReviews.push({ ...item, username: userData?.name, userImage: userData?.profileImage, })
            }

            setReviewsData(formattedReviews)

        } catch (error) {
            console.log('Error fetching reviews:', error)
        } finally {
            setFetching(false)
        }
    }

    const onClose = () => {
        setMessage('')
        setRating(0)
        setModalVisible(false)
    }

    const postReview = async () => {
        if (!message.trim() || !rating) {
            showFlash(
                !message.trim() ? t('messageRequired') : t('ratingRequired'),
                'error'
            )
            return
        }

        try {
            setLoading(true)
            const data = {
                rating,
                message: message.trim(),
                userId: currentUser?.uid,
                postId: documentId,
            }

            await addDocument(FIREBASE_COLLECTION.REVIEWS, data)

            showFlash(t('reviewSubmitted'), 'success')
            setModalVisible(false)
            setMessage('')
            setRating(0)
            fetchReviews()
        } catch (error) {
            showFlash(t('somethingWentWrong'), 'error')
        } finally {
            setLoading(false)
        }
    }

    const renderEmpty = () => (
        <View style={styles.emptyView}>
            <Label style={styles.emptyText}>{t('noReviewsYet')}</Label>
        </View>
    )

    const onAddPress = () => {
        if (currentUser?.uid) {
            setModalVisible(true)
        } else {
            navigation.navigate(SCREEN.LOGIN)
        }
    }

    return (
        <Layout>
            <View style={styles.mainScreen}>
                <AppHeader
                    title={t('reviewsRatings')}
                    leftComp={
                        <VectorIcon
                            size={hp(2.3)}
                            name="arrowleft"
                            type="AntDesign"
                            color={COLORS.black}
                            onPress={() => navigation.goBack()}
                        />
                    }
                    rightComp={
                        <VectorIcon
                            size={hp(2.3)}
                            name="plus"
                            type="Feather"
                            onPress={onAddPress}
                            color={COLORS.primary}
                        />
                    }
                />
                <View style={styles.layout}>
                    {fetching ? (
                        <View style={styles.emptyView}>
                            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: hp(4) }} />
                        </View>
                    ) : (
                        <FlatList
                            data={reviewsData}
                            ListEmptyComponent={renderEmpty}
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={styles.listStyle}
                            renderItem={({ item }) => <ReviewItem item={item} />}
                            keyExtractor={(item, index) => item?.documentId || index?.toString()}
                        />
                    )}
                </View>

                <Modal transparent visible={modalVisible} onRequestClose={onClose} animationType='fade'>
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalContent}>
                            <VectorIcon
                                name="close"
                                type="AntDesign"
                                size={hp(2.5)}
                                color={COLORS.primary}
                                style={styles.closeIcon}
                                onPress={onClose}
                            />

                            <Label style={styles.modalTitle}>{t('writeReview')}</Label>

                            <Rating value={rating} setValue={setRating} size={hp(5)} style={styles.rating} />

                            <Input
                                placeholder={t('writeSomething')}
                                value={message}
                                onChange={setMessage}
                                multiline
                                style={styles.input}
                            />

                            <Button
                                text={loading ? t('submitting') : t('submit')}
                                onPress={postReview}
                                disabled={loading}
                                style={styles.submitButton}
                            />
                        </View>
                    </View>
                </Modal>

            </View>
        </Layout>
    )
}

export default ReviewScreen

const styles = StyleSheet.create({
    mainScreen: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    layout: {
        flex: 1,
    },
    emptyView: {
        flex: 1,
        ...commonStyles.center,
    },
    emptyText: {
        ...TEXT_STYLE.bigTextMedium,
        color: COLORS.darkGrey,
        textAlign: 'center',
    },
    listStyle: {
        paddingBottom: hp(2),
        flexGrow: 1,
        paddingHorizontal: '5%',
    },

    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: wp(5),
    },
    modalContent: {
        width: '100%',
        backgroundColor: COLORS.white,
        borderRadius: hp(2),
        padding: wp(5),
        alignItems: 'center',
        position: 'relative',
    },
    closeIcon: {
        position: 'absolute',
        top: hp(1.5),
        right: hp(1.5),
    },
    modalTitle: {
        fontSize: hp(2.3),
        marginBottom: hp(1.5),
        color: COLORS.primary,
        fontWeight: 'bold',
    },
    rating: {
        marginBottom: hp(1.5),
        columnGap: wp(1.5),
    },
    input: {
        height: hp(15),
        width: '100%',
        marginBottom: hp(2),
    },
    submitButton: {
        width: '100%',
    },
})
