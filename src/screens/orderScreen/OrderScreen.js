import { StyleSheet, Text, View } from 'react-native'
import React, { useState } from 'react'
import { showFlash } from '../../helpers'
import { AppHeader } from '../../components'
import { addDocument, getDocumentData } from '../../services'
import firestore from '@react-native-firebase/firestore'
import { useApp, useAuth, useLanguage } from '../../contexts'
import { FIREBASE_COLLECTION, hp, COLORS, SCREEN } from '../../enums'
import { Button, CarDataView, DatePicker, HouseRentDetailView, HouseRentView, Input, Layout, Scrollable, VectorIcon } from '../../common'

const OrderScreen = ({ route, navigation }) => {
    const itemData = route?.params?.itemData || {}
    const { currentUser } = useAuth()
    const { t } = useLanguage()
    const { triggerReservationRefresh, sendNotification } = useApp()
    const [startDate, setStartDate] = useState(new Date())
    const [endDate, setEndDate] = useState(new Date())
    const [notes, setNotes] = useState('')
    const [loading, setLoading] = useState(false)


    const handleReserve = async () => {

        // if (endDate <= startDate) {
        //     showFlash(t('endDateMustBeAfterStart'))
        //     return
        // }

        try {
            setLoading(true)
            const snapshot = await firestore()
                .collection(FIREBASE_COLLECTION.RESERVATIONS)
                .where('listingId', '==', itemData?.documentId)
                .get()

            const overlapping = snapshot?.docs?.some(doc => {
                const data = doc?.data()
                const existingStart = data.startDate?.toDate?.() || new Date(data.startDate)
                const existingEnd = data.endDate?.toDate?.() || new Date(data.endDate)

                return (
                    startDate <= existingEnd &&
                    endDate >= existingStart
                )
            })

            if (overlapping) {
                showFlash(t(itemData?.listingType === 'car' ? 'carAlreadyReserved' : 'houseAlreadyReserved'))
                setLoading(false)
                return
            }

            const reservation = {
                listingId: itemData?.documentId,
                userId: currentUser.uid,
                startDate,
                endDate,
                type: itemData?.listingType,
                sellerId: itemData?.userId,
                notes: notes || '',
                status: 'pending',
            }

            const reservationDoc = await addDocument(FIREBASE_COLLECTION.RESERVATIONS, reservation)
            const reservationId = reservationDoc?.id || reservationDoc

            // Create chat between user and owner for messaging
            const chatId = [currentUser.uid, itemData?.userId].sort().join('_');
            const chatRef = firestore().collection(FIREBASE_COLLECTION.CHATS).doc(chatId);
            const messagesRef = chatRef.collection(FIREBASE_COLLECTION.MESSAGES);
            
            // Check if chat exists, if not create it
            const chatDoc = await chatRef.get();
            if (!chatDoc.exists) {
                await chatRef.set({
                    participants: [currentUser.uid, itemData?.userId],
                    lastMessage: null,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                });
            }

            // Calculate reservation details
            const start = new Date(startDate);
            const end = new Date(endDate);
            const diffTime = Math.abs(end - start);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;
            const dailyRate = parseFloat(itemData.price) || 0;
            const reservationAmount = dailyRate * diffDays;
            const platformFee = Math.round(reservationAmount * 0.05); // 5% service fee
            const totalPrice = reservationAmount + platformFee;

            // Create reservation request message
            const reservationRequestMessage = {
                sender: currentUser.uid,
                receiver: itemData?.userId,
                type: 'reservation_request',
                message: `${currentUser?.name} wants to reserve your ${itemData?.listingType === 'car' ? 'car' : 'house'}`,
                read: false,
                timestamp: firestore.FieldValue.serverTimestamp(),
                reservationData: {
                    reservationId: reservationId,
                    listingId: itemData?.documentId,
                    title: itemData?.name || itemData?.model || 'Property',
                    image: itemData?.images?.[0]?.fullUrl || itemData?.images?.[0]?.uri || null,
                    days: diffDays,
                    startDate: startDate,
                    endDate: endDate,
                    dailyRate: dailyRate,
                    reservationAmount: reservationAmount,
                    platformFee: platformFee,
                    totalPrice: totalPrice,
                    customerName: currentUser?.name,
                    customerId: currentUser.uid,
                    ownerId: itemData?.userId,
                    notes: notes || '',
                    listingType: itemData?.listingType
                },
                postRef: {
                    id: itemData?.documentId,
                    name: itemData?.name || itemData?.model,
                    price: dailyRate,
                    images: itemData?.images || [],
                    houseType: itemData?.houseType,
                    listingType: itemData?.listingType
                }
            };

            // Send reservation request message to chat
            await messagesRef.add(reservationRequestMessage);
            
            // Update chat with last message
            await chatRef.update({
                lastMessage: reservationRequestMessage,
                updatedAt: firestore.FieldValue.serverTimestamp()
            });

            const sellerData = await getDocumentData(FIREBASE_COLLECTION.USERS, itemData?.userId)

            if (sellerData?.fcmToken) {
                sendNotification(
                    t('youHaveMessage'),
                    itemData?.name + ' ' + t('reservedBy') + ' ' + currentUser?.name,
                    sellerData?.fcmToken,
                    itemData?.userId,
                    'booking',
                    currentUser?.uid,
                )
            }

            setLoading(false)
            showFlash(t('reservationSuccess'))
            navigation.goBack()
            triggerReservationRefresh()




        } catch (error) {
            console.error('Reservation Error:', error)
            showFlash(t('reservationFailed'))
            setLoading(false)
        }
    };


    const handleBuy = async () => {
        if (!currentUser || !currentUser.uid) {
            navigation.navigate('LoginScreen');
            return;
        }

        if (!startDate || !endDate) {
            showFlash(t('selectDatesTitle'), 'error');
            return;
        }

        setLoading(true);

        try {
            // Check for overlapping reservations first
            const snapshot = await firestore()
                .collection(FIREBASE_COLLECTION.RESERVATIONS)
                .where('listingId', '==', itemData?.documentId)
                .get();

            const overlapping = snapshot?.docs?.some(doc => {
                const data = doc?.data();
                const existingStart = data.startDate?.toDate?.() || new Date(data.startDate);
                const existingEnd = data.endDate?.toDate?.() || new Date(data.endDate);

                return (
                    startDate <= existingEnd &&
                    endDate >= existingStart
                );
            });

            if (overlapping) {
                showFlash(t(itemData?.listingType === 'car' ? 'carAlreadyReserved' : 'houseAlreadyReserved'));
                setLoading(false);
                return;
            }

            // Create temporary reservation to block dates immediately
            const reservationId = `res_${Date.now()}_${currentUser.uid}`;
            const numDays = Math.ceil((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24)) + 1;
            const dailyRate = parseFloat(itemData.price) || 0;
            const reservationAmount = dailyRate * numDays;
            const platformFee = Math.round(reservationAmount * 0.05);
            const totalPrice = reservationAmount + platformFee;

            const temporaryReservation = {
                listingId: itemData?.documentId,
                sellerId: itemData?.userId,
                userId: currentUser.uid,
                dailyRate: dailyRate,
                image: itemData?.images?.[0]?.fullUrl || itemData?.images?.[0]?.uri || null,
                title: itemData?.name || itemData?.model,
                startDate: startDate,
                endDate: endDate,
                numDays: numDays,
                reservationAmount: reservationAmount,
                platformFee: platformFee,
                totalPrice: totalPrice,
                status: 'payment_pending', // Temporary status to block dates
                paymentCompleted: false,
                type: itemData?.listingType || 'car',
                notes: notes || '',
                createdAt: firestore.FieldValue.serverTimestamp(),
                updatedAt: firestore.FieldValue.serverTimestamp()
            };

            console.log('📅 OrderScreen creating temporary reservation to block dates:', {
                reservationId,
                startDate,
                endDate,
                numDays,
                listingId: itemData?.documentId,
                status: 'payment_pending'
            });

            // Create temporary reservation to block dates
            await firestore()
                .collection(FIREBASE_COLLECTION.RESERVATIONS)
                .doc(reservationId)
                .set(temporaryReservation, { merge: true });

            console.log('✅ Temporary reservation created - dates are now blocked');

            // Set a timeout to clean up abandoned payment_pending reservations (15 minutes)
            setTimeout(async () => {
                try {
                    const doc = await firestore()
                        .collection(FIREBASE_COLLECTION.RESERVATIONS)
                        .doc(reservationId)
                        .get();
                    
                    if (doc.exists && doc.data()?.status === 'payment_pending') {
                        console.log('🧹 Cleaning up abandoned payment_pending reservation:', reservationId);
                        await firestore()
                            .collection(FIREBASE_COLLECTION.RESERVATIONS)
                            .doc(reservationId)
                            .delete();
                    }
                } catch (cleanupError) {
                    console.warn('⚠️ Failed to cleanup abandoned reservation:', cleanupError);
                }
            }, 15 * 60 * 1000); // 15 minutes

            // Generate chatId for messaging
            const chatId = [currentUser.uid, itemData?.userId].sort().join('_');
            
            // Navigate to payment screen with reservation ID
            navigation.navigate(SCREEN.PAYMENT, {
                itemData,
                startDate,
                endDate,
                notes,
                ownerId: itemData?.userId,
                chatId: chatId,
                reservationId: reservationId // Pass reservation ID so PaymentScreen can update it
            });

            setLoading(false);

        } catch (error) {
            console.error('Error creating temporary reservation:', error);
            showFlash(t('reservationFailed'));
            setLoading(false);
        }
    };

    return (
        <Layout style={styles.container}>

            <AppHeader
                title={itemData?.rentDuration == "forSale" ? t('buy') : t('reserve')}
                leftComp={<VectorIcon size={hp(2.3)} name='arrowleft' type='AntDesign' color={COLORS.black} onPress={() => navigation.goBack()} />}
            />

            <View style={styles.layout}>

                {itemData && itemData?.rentDuration != "forSale" ?
                    <Scrollable hasInput>
                        <Text style={{ fontWeight: "500", paddingTop: hp(1), fontSize: 18 }}>{t("orderdetails")}</Text>
                        {itemData?.listingType == "car" ? <CarDataView item={itemData} /> :
                            <HouseRentDetailView item={itemData} />}


                        <DatePicker
                            title={t('startDate')}
                            value={startDate}
                            onChange={setStartDate}
                        />

                        <DatePicker
                            title={t('endDate')}
                            value={endDate}
                            onChange={setEndDate}
                        />

                        <Input
                            title={t('writeRentalDates')}
                            multiline
                            value={notes}
                            onChange={setNotes}
                            style={styles.input}
                            placeholder={t('messagePlaceholder')}
                        />
                    </Scrollable> :
                    <Scrollable hasInput>
                        <Text style={{ fontWeight: "500", paddingVertical: hp(1), fontSize: 18 }}>{t("orderdetails")}</Text>
                        {itemData?.listingType == "car" ? <CarDataView item={itemData} /> :
                            <HouseRentView item={itemData} />}

                        <Input
                            title={t('writeBuyDetails')}
                            multiline
                            value={notes}
                            onChange={setNotes}
                            style={styles.input}
                            placeholder={t('messagePlaceholder')}
                        />
                    </Scrollable>
                }
                {itemData?.rentDuration == "forSale" ? <Button
                    isLoading={loading}
                    style={styles.button}
                    onPress={handleBuy}
                    text={t('confirmOrder')}
                /> : <Button
                    isLoading={loading}
                    style={styles.button}
                    onPress={handleReserve}
                    text={t('confirmReservation')}
                />}
            </View>

        </Layout>
    )
}

export default OrderScreen

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    layout: {
        flex: 1,
        paddingHorizontal: '5%',
    },
    input: {
        textAlignVertical: 'top',
        height: hp(15),
    },
    button: {
        marginVertical: hp(2),
    },
})
