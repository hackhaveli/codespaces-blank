import { StyleSheet, View } from 'react-native'
import React, { useEffect, useState } from 'react'
import { useLanguage } from '../contexts'
import { Label, Pressable } from '../common'
import { getDocumentData } from '../services'
import LinearGradient from 'react-native-linear-gradient'
import ShimmerPlaceholder from 'react-native-shimmer-placeholder'
import { COLORS, commonStyles, FIREBASE_COLLECTION, hp, TEXT_STYLE, wp } from '../enums'

const ReservationItem = ({ item, showOptions, onConfirm, onCancel }) => {
    const { startDate, endDate, notes, status } = item

    const [listing, setListing] = useState(null)
    const [loading, setLoading] = useState(true)
    const { t } = useLanguage()

    useEffect(() => {
        fetchListing()
    }, [])

    const fetchListing = async () => {
        const collection =
            item?.type === 'car' ? FIREBASE_COLLECTION.CARS : FIREBASE_COLLECTION.HOUSES
        const data = await getDocumentData(collection, item?.listingId)
        setListing(data)
        setLoading(false)
    }

    if (loading) {
        return (
            <View style={{ marginVertical: hp(1) }}>
                <ShimmerPlaceholder
                    LinearGradient={LinearGradient}
                    style={{
                        height: hp(13),
                        width: '100%',
                        borderRadius: hp(1),
                    }}
                />
            </View>
        )
    }

    if (!listing) return null

    const formatDate = (date) => {
        try {
            const d = typeof date?.toDate === 'function' ? date.toDate() : new Date(date)
            const day = d.getDate().toString().padStart(2, '0')
            const month = d.toLocaleString('default', { month: 'short' }) // e.g., Jan
            const year = d.getFullYear()
            return `${day} ${month} ${year}`
        } catch {
            return '-'
        }
    }

    const getStatusColor = () => {
        switch (status) {
            case 'confirmed':
                return COLORS.green
            case 'cancelled':
                return COLORS.red
            default:
                return COLORS.orange
        }
    }

    return (
        <View style={styles.card}>
            {/* Listing Image */}
            {listing?.images?.[0] && (
                <View style={styles.imageWrapper}>
                    <Pressable>
                        <img
                            src={listing.images[0]}
                            alt={listing?.name || 'Listing'}
                            style={styles.image}
                        />
                    </Pressable>
                </View>
            )}
            <View style={styles.header}>
                <Label style={styles.title} numberOfLines={1}>{listing?.name || 'Untitled'}</Label>
                <Label style={[styles.status, { color: getStatusColor() }]}> 
                    {t(status)}
                </Label>
            </View>

            <Label style={styles.dateText}>
                {formatDate(startDate)} ➝ {formatDate(endDate)}
            </Label>

            {!!listing?.location && (
                <Label style={styles.location}>{listing?.location}</Label>
            )}

            {!!notes && (
                <Label style={styles.notes}>{notes}</Label>
            )}
            {showOptions &&
                <View style={styles.actionRow}>
                    <Pressable style={[styles.actionBtn, styles.declineBtn]} onPress={() => onCancel({ ...item, listing })}>
                        <Label style={styles.actionText}>{t('cancel')}</Label>
                    </Pressable>
                    <Pressable style={[styles.actionBtn, styles.acceptBtn]} onPress={() => onConfirm({ ...item, listing })}>
                        <Label style={styles.actionText}>{t('confirm')}</Label>
                    </Pressable>
                </View>
            }
        </View>
    )
}

export default ReservationItem

const styles = StyleSheet.create({
    card: {
        backgroundColor: COLORS.white,
        padding: hp(2),
        borderRadius: hp(1.5),
        marginVertical: hp(1),
        ...commonStyles.shadow_5,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        columnGap: wp(3),
    },
    title: {
        ...TEXT_STYLE.bigTextBold,
        color: COLORS.primary,
        flex: 1,
    },
    status: {
        ...TEXT_STYLE.smallTextSemiBold,
        textTransform: 'uppercase',
        width: '20%',
    },
    dateText: {
        marginTop: hp(0.5),
        ...TEXT_STYLE.text,
        fontSize: 12,
        color: COLORS.darkGrey,
    },
    location: {
        marginTop: hp(0.5),
        ...TEXT_STYLE.text,
        fontSize: 12,
        color: COLORS.primary,
    },
    notes: {
        marginTop: hp(0.5),
        ...TEXT_STYLE.text,
        fontSize: 12,
        fontStyle: 'italic',
        color: COLORS.darkGrey,
    },

    imageWrapper: {
        width: '100%',
        alignItems: 'center',
        marginBottom: hp(1.5),
    },
    image: {
        width: '100%',
        height: hp(15),
        borderRadius: hp(1),
        objectFit: 'cover',
    },
    actionRow: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        alignItems: 'center',
        marginTop: hp(2),
        columnGap: wp(3),
    },
    actionBtn: {
        flex: 1,
        borderRadius: hp(5),
        paddingVertical: hp(1.2),
        marginHorizontal: wp(1),
        ...commonStyles.center,
    },
    acceptBtn: {
        backgroundColor: COLORS.green,
    },
    declineBtn: {
        backgroundColor: COLORS.red,
    },
    actionText: {
        ...TEXT_STYLE.textMedium,
        color: COLORS.white,
        fontWeight: 'bold',
    },
})