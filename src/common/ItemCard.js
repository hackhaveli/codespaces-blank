import { StyleSheet, Text, View } from 'react-native'
import React, { useEffect, useState } from 'react'
import Image from './Image'
import Label from './Label'
import Pressable from './Pressable'
import VectorIcon from './VectorIcon'
import { formatNumber, formatPrice } from '../helpers'
import { useAuth, useLanguage } from '../contexts'
import { useNavigation } from '@react-navigation/native'
import { addDocument, Delete, getCollectionDataDoubleWhere } from '../services'
import { COLORS, commonStyles, FIREBASE_COLLECTION, hp, SCREEN, TEXT_STYLE, wp } from '../enums'
import { ImageSlider } from '../components'
import OptimizedImage from '../components/OptimizedImage'

const ItemCard = ({ item, showImageSlider = true, ...props }) => {
    const navigation = useNavigation()
    const { t } = useLanguage()
    const { currentUser } = useAuth()
    const [savedOffer, setSavedOffer] = useState({})

    useEffect(() => {
        if (currentUser?.uid) {
            fetchSaved()
        }
    }, [currentUser?.uid])

    const fetchSaved = async () => {
        const saved = await getCollectionDataDoubleWhere(
            FIREBASE_COLLECTION.OFFERS,
            'userId',
            currentUser?.uid,
            'listingId',
            item?.documentId
        )
        setSavedOffer(saved?.[0] || {})
    }

    const checkUser = (callback) => {
        if (!currentUser?.uid) {
            navigation.navigate(SCREEN.LOGIN)
        } else {
            callback && callback()
        }
    }

    const toggleSave = () => {
        if (savedOffer?.documentId) {
            handleUnsave()
        } else {
            handleSave()
        }
    }

    const handleSave = async () => {
        const formattedOffer = {
            listingId: item.documentId,
            userId: currentUser?.uid,
            type: 'house',
        }

        await addDocument(FIREBASE_COLLECTION.OFFERS, formattedOffer)
        fetchSaved()
    }

    const handleUnsave = async () => {
        if (savedOffer?.documentId) {
            await Delete(FIREBASE_COLLECTION.OFFERS, savedOffer?.documentId)
            fetchSaved()
        }
    }

    const renderBottomDetails = () => {
        const isHouse = !!item?.bedroom || !!item?.bathroom || !!item?.kitchen

        const details = isHouse
            ? [
                { 
                    key: item?.bedroom, 
                    label: t('bedRooms'),
                    icon: { type: "MaterialCommunityIcons", name: "bed-outline" } 
                },
                { 
                    key: item?.bathroom, 
                    label: t('bathRooms'),
                    icon: { type: "MaterialCommunityIcons", name: "bathtub-outline" } 
                },
                { 
                    key: item?.kitchen, 
                    label: t('kitchen'),
                    icon: { type: "MaterialCommunityIcons", name: "silverware-fork-knife" } 
                },
            ]
            : [
                { 
                    key: item?.year, 
                    label: '',
                    icon: { type: "MaterialCommunityIcons", name: "calendar-month-outline" } 
                },
                { 
                    key: item?.mileage, 
                    label: '',
                    icon: { type: "MaterialCommunityIcons", name: "speedometer" } 
                },
                { 
                    key: item?.fuel, 
                    label: '',
                    icon: { type: "MaterialCommunityIcons", name: "gas-station-outline" } 
                },
                { 
                    key: item?.transmission, 
                    label: '',
                    icon: { type: "MaterialCommunityIcons", name: "car-shift-pattern" } 
                },
            ]

        return (
            <View style={styles.detailsRow}>
                {details
                    .filter(d => d.key) // don't render empty values
                    .map((d, idx) => (
                        <View key={idx} style={styles.detailItem}>
                            <View style={styles.iconWithLabel}>
                                <VectorIcon
                                    type={d.icon.type}
                                    name={d.icon.name}
                                    size={hp(2)}
                                    color={COLORS.black}
                                />
                                <Text style={styles.detailText}>{d.key}</Text>
                                {d.label ? <Text style={[styles.labelText, {marginLeft: wp(0.3)}]}>{d.label}</Text> : null}
                            </View>
                        </View>
                    ))}
            </View>
        )
    }

    return (
        <View style={[styles.container, props.style]}>
            <Pressable onPress={props?.onPress}>
                <View style={styles.imageWrapper}>
                    {/*  Rent/Sale Badge (LEFT) */}
                    <View
                        style={[
                            styles.statusBadge,
                            { 
                                left: hp(1), 
                                backgroundColor: `${
                                    item?.rentDuration?.toLowerCase() === "forsale" 
                                        ? COLORS.orange.replace(')', ', 0.9)') 
                                        : COLORS.blue.replace(')', ', 0.9)')
                                }`,
                                opacity: 0.9
                            },
                        ]}
                    >
                        <Label style={styles.badgeText}>
                            {item?.rentDuration?.toLowerCase() === "forsale" ? t("forSale") : t("forRent")}
                        </Label>
                    </View>

                    {/* Available Badge (RIGHT) */}
                    <View
                        style={[
                            styles.statusBadge,
                            { 
                                backgroundColor: COLORS.green.replace(')', ', 0.9)'),
                                right: hp(1),
                                opacity: 0.9
                            },
                        ]}
                    >
                        <Label style={styles.badgeText}>
                            {t('available')}
                        </Label>
                    </View>

                    {showImageSlider && <ImageSlider images={item.images} width={wp(90)} />
                    }
                    {!showImageSlider && (
                        <OptimizedImage
                            imageData={
                                typeof item?.images?.[0] === "string"
                                    ? { fullUrl: item.images[0], lowResUrl: item.images[0] }
                                    : item?.images?.[0]
                            }
                            style={styles.imageView}
                        />
                    )}
                </View>

                <View style={[styles.bottomContainer, { paddingTop: !showImageSlider ? hp(1) : 0 }]}>
                    <View style={styles.justifyView}>
                        <View style={{ maxWidth: wp(65) }}>
                            <Label numberOfLines={1} style={styles.nameText}>
                                {item?.title || item?.name || item?.houseType || t('property')}
                                {item?.model && ` - ${item.model}`}
                            </Label>
                        </View>

                        {/* Save button */}
                        <Pressable style={{ padding: 10, elevation: 5, borderRadius: hp(3), backgroundColor: COLORS.white }} onPress={() => checkUser(toggleSave)}>
                            <VectorIcon
                                name={savedOffer.documentId ? "bookmark" : "bookmark-outline"}
                                type="Ionicons"
                                size={20}
                                color={savedOffer.documentId ? COLORS.primary : COLORS.black}
                            />
                        </Pressable>
                    </View>

                    <View style={{ flexDirection: "row", alignItems: "flex-start", gap: wp(1) }}>
                        <VectorIcon
                            size={hp(2)}
                            type={"Ionicons"}
                            color={COLORS.black}
                            name="location-outline"
                        />
                        <Label style={styles.descStyle} numberOfLines={1}>
                            {item?.location}
                        </Label>
                    </View>

                    <Label style={styles.priceText}>
                        GNF {formatPrice(item?.price)}
                        <Label style={[styles.priceText, { fontSize: 13 }]}>
                            {" / "}
                            {t(item?.rentDuration)}
                        </Label>
                    </Label>

                    {renderBottomDetails(item)}


                </View>
            </Pressable>
        </View>
    )
}

export default ItemCard

const styles = StyleSheet.create({
    container: {
        minWidth: wp(75),
        paddingBottom: hp(2),
        backgroundColor: COLORS.white,
        borderRadius: hp(1),
        marginVertical: hp(1),
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    imageWrapper: {
        position: 'relative',
    },
    imageView: {
        borderBottomWidth: 0.2,
        elevation: 2,
        height: hp(23),
        width: '100%',
        borderTopEndRadius: hp(1),
        borderTopStartRadius: hp(1),
    },
    statusBadge: {
        position: "absolute",
        top: hp(1),
        zIndex: 1,
        paddingHorizontal: wp(3),
        paddingTop: hp(0.6),
        paddingBottom: hp(0.35),
        borderRadius: hp(2),
    },
    badgeText: {
        color: COLORS.white,
        ...TEXT_STYLE.textExtraSmallBold,
    },
    bottomContainer: {
        paddingHorizontal: hp(1.7),
    },
    justifyView: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    nameText: {
        color: COLORS.black,
        ...TEXT_STYLE.bigTextBold,
        fontSize: hp(2.2),
    },
    titleStyle: {
        color: COLORS.white,
        fontSize: hp(1.6), // smaller for compact card
        fontWeight: "700",
        marginBottom: hp(0.2),
    },
    descStyle: {
        fontSize: hp(1.5),
        color: COLORS.black,
        opacity: 0.9,
    },
    priceText: {
        marginTop: hp(1),
        ...TEXT_STYLE.textBold,
        fontSize: 16,
        color: COLORS.primary
    },
    detailsRow: {
        paddingTop: hp(1.5),
        flexDirection: 'row',
        justifyContent: 'flex-start',
        marginTop: hp(1),
        paddingHorizontal: wp(3),
    },
    detailItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginRight: wp(4),
    },
    iconWithLabel: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginRight: wp(1),
    },
    detailText: {
        ...TEXT_STYLE.textMedium,
        fontSize: hp(1.6),
        color: COLORS.black,
        marginLeft: wp(0.5),
    },
    labelText: {
        ...TEXT_STYLE.text,
        fontSize: hp(1.2),
        color: COLORS.darkGrey,
        marginTop: hp(0.2),
    },
})
