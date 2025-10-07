import { Alert, StyleSheet, View } from 'react-native'
import React, { useState } from 'react'
import { emptyFunction, showFlash, validateImageFormat } from '../../helpers'
import { AppHeader, GalleryPicker } from '../../components'
import { useApp, useAuth, useLanguage } from '../../contexts'
import { addDocument, Delete, saveData, uploadImage } from '../../services'
import { COLORS, commonStyles, FIREBASE_COLLECTION, hp, KEYBOARD_TYPE, STORAGE, TEXT_STYLE, wp } from '../../enums'
import { bedroomData, countryLocationData, houseTypeData, rentDurationData } from '../../dummies'
import { Button, ModernDropDown as DropDown, Input, Label, Layout, NumberPicker, Scrollable, SwitchBtn, VectorIcon } from '../../common'
import LoaderOverlay from '../../components/NewLoaderOverlay'

const smaple = ({ navigation, route }) => {
    const { currentUser } = useAuth()
    const { triggerHouseRefresh } = useApp()

    const isEdit = route?.params?.isEdit
    const item = route?.params?.item

    const [images, setImages] = useState(item?.images?.map(x => ({ path: x })) || [])
    // const [name, setName] = useState(item?.name || '')
    const [houseType, setHouseType] = useState(item?.houseType || '')
    const [bedroom, setBedroom] = useState(item?.bedroom || '')
    // const [productType, setProductType] = useState(item?.type || '')
    const [bathroom, setBathroom] = useState(item?.bathroom || '')
    const [kitchen, setKitchen] = useState(item?.kitchen || '')
    const [price, setPrice] = useState(item?.price || '')
    const [description, setDescription] = useState(item?.description || '')
    const [location, setLocation] = useState(item?.location || '')
    // const [contactNumber, setContactNumber] = useState(item?.contactNumber || '')
    // const [whatsapp, setWhatsapp] = useState(item?.whatsapp || '')
    const [rentDuration, setRentDuration] = useState(item?.rentDuration || 'Not Selected')
    const [isRented, setIsRented] = useState(item?.isRented || false)

    // const [countryCode, setCountryCode] = useState('+224')
    const [loading, setLoading] = useState(false)
    const [deleteLoading, setDeleteLoading] = useState(false)

    const { t } = useLanguage()

    const validateForm = () => {
        // if (images?.length < 5) {
        //     showFlash(t('select5Images'))
        //     return false
        // }
        // if (!name) {
        //     showFlash(t('nameRequired'))
        //     return false
        // }
        if (!houseType) {
            showFlash(t('houseTypeRequired'))
            return false
        }
        // if (!productType) {
        //     showFlash('Please select rent/sale option.')
        //     return false
        // }
        if (!rentDuration || rentDuration == "Not Selected") {
            showFlash(t('rentDurationRequired'))
            return false
        }
        // if (!bedroom) {
        //     showFlash(t('bedroomsRequired'))
        //     return false
        // }
        // if (!bathroom) {
        //     showFlash(t('bathroomsRequired'))
        //     return false
        // }
        // if (!kitchen) {
        //     showFlash(t('kitchensRequired'))
        //     return false
        // }
        // if (!price?.trim()) {
        //     showFlash(t('priceRequired'))
        //     return false
        // }
        // if (isNaN(price)) {
        //     showFlash(t('priceNumberRequired'))
        //     return false
        // }
        // if (!description?.trim()) {
        //     showFlash(t('descriptionRequired'))
        //     return false
        // }
        // if (!location?.trim()) {
        //     showFlash(t('locationRequired'))
        //     return false
        // }
        // if (!contactNumber?.trim()) {
        //     showFlash(t('contactNumberRequired'))
        //     return false
        // }
        // if (!whatsapp?.trim()) {
        //     showFlash(t('whatsappNumberRequired'))
        //     return false
        // }
        return true
    }

    const handleSubmit = async () => {
        if (!validateForm()) return


        try {
            setLoading(true)

            let uploadedImages = []
            const newimages = images.filter(item => !(typeof item?.path == "object") && !item?.fullUrl && !item.lowUrl)

            // Validate image formats before upload
            const invalidImages = newimages.filter(item => !validateImageFormat(item?.path));
            if (invalidImages.length > 0) {
                showFlash(t('unsupportedImageFormats') || 'Some images have unsupported formats. Only JPG, JPEG, and PNG are allowed.', 'error');
                return;
            }

            for (const item of newimages) {
                let uploaded = await uploadImage(item?.path, STORAGE.HOUSES);

                if (uploaded === 'false') {
                    showFlash(t('imageUploadError'));
                    return;
                }

                uploadedImages.push(uploaded); // should return { fullUrl, lowResUrl }
            }

            const existingImages = item?.images || [];

            let formData = {
                images: [...existingImages, ...uploadedImages],
                // name,
                houseType: houseType,
                // type: productType,
                rentDuration,
                bedroom,
                userId: currentUser?.uid,
                bathroom,
                kitchen,
                price,
                description,
                location,
                // contactNumber: countryCode + contactNumber,
                // whatsapp: countryCode + whatsapp,
            }

            // if (productType === 'rent') {
            //     formData.rentDuration = rentDuration
            // }

            if (isEdit) {
                await saveData(FIREBASE_COLLECTION.HOUSES, item?.documentId, formData)
                showFlash(t('houseEditedSuccessfully') || 'House edited successfully!', 'success')
                navigation.goBack()
                triggerHouseRefresh()
            } else {
                await addDocument(FIREBASE_COLLECTION.HOUSES, formData)
                showFlash(t('newHouseAddedSuccessfully') || 'New house added successfully!', 'success')
                navigation.goBack()
                triggerHouseRefresh()
            }

        } catch (error) {
            console.error("Error adding house data:", error)
            showFlash(t('somethingWentWrong'))
        } finally {
            setLoading(false)
        }
    }

    const translateData = (array) => {
        return array?.map(x => ({ label: t(x?.label), value: x?.value }))
    }

    const onDeletePress = () => {
        Alert.alert(t('caution'), t('sureDeleteMessage'), [
            { text: t('delete'), onPress: handleDelete, },
            { text: t('cancel'), onPress: emptyFunction, },
        ])
    }

    const handleDelete = async () => {
        setDeleteLoading(true)
        await Delete(FIREBASE_COLLECTION.HOUSES, item?.documentId)
        setDeleteLoading(false)
        navigation.goBack()
        showFlash(t('houseDeleteSuccess'))
        triggerHouseRefresh()

    }

    const toggleRental = async (value) => {
        setIsRented(value)
        await saveData(FIREBASE_COLLECTION.HOUSES, item?.documentId, { isRented: value })
    }

    const rightComp = () => {
        return (
            <Button
                style={{ backgroundColor: "transparent" }}
                text={isEdit ? t('save') : t('post')}
                isLoading={loading}
                onPress={handleSubmit}
                textStyle={{ fontSize: 18, color: COLORS?.primary }}
            />
        )
    }

    return (
        <Layout style={styles.container}>
            {loading && <LoaderOverlay />}

            <Scrollable hasInput>
                <AppHeader title={isEdit ? t('editHouseApartment') : t('addHouseApartment')}
                    rightComp={rightComp()} leftComp={<VectorIcon size={hp(2.3)} name='arrowleft' type='AntDesign' color={COLORS.black} onPress={() => navigation.goBack()} />}
                />
                <View style={{ paddingHorizontal: '4%' }}>

                    <View style={{ flexWrap: "wrap", flexDirection: "row", gap: wp(2) }}>

                        {/* <Input
                        title={t('name')}
                        value={name}
                        onChange={setName}
                        placeholder={t('houseNamePlaceholder')}
                    /> */}
                        <DropDown
                            dropDownContainerWidth={310}
                            title={t('type')}
                            value={houseType}
                            onChange={setHouseType}
                            data={translateData(houseTypeData)}
                        />
                        {/* <DropDown
                        title={t('rentSale')}
                        value={productType}
                        onChange={setProductType}
                        data={translateData(carRentSaleData)}
                    /> */}
                        <DropDown
                            title={t('bedRooms')}
                            value={bedroom}
                            onChange={setBedroom}
                            data={bedroomData}
                        />
                        <DropDown
                            title={t('bathRooms')}
                            value={bathroom}
                            onChange={setBathroom}
                            data={bedroomData}
                        />
                        <DropDown
                            title={t('kitchen')}
                            value={kitchen}
                            onChange={setKitchen}
                            data={bedroomData}
                        />


                        {/* {productType === 'rent' && */}
                        <DropDown
                            dropDownContainerWidth={125}

                            title={t('pricePer')}
                            value={rentDuration}
                            onChange={setRentDuration}
                            data={translateData(rentDurationData)}
                            placeholder={t('rentDurationPlaceholder')}
                        />

                        <DropDown
                            dropDownContainerWidth={125}

                            title={t('location')}
                            data={countryLocationData}
                            value={location}
                            onChange={setLocation}
                        />
                    </View>

                    <Input
                        style={{
                            borderWidth: 0, backgroundColor: COLORS?.primary,
                        }}
                        inputStyle={{ fontSize: 16 }}
                        hideTitle={true}
                        title={t('price')}
                        value={price}
                        color={COLORS.black}
                        cursorColor={COLORS.black}
                        onChange={setPrice}
                        keyboard={KEYBOARD_TYPE.NUMERIC}
                        placeholder={t('pricePlaceholder')}
                    />
                    {/* } */}
                    <Input
                        hideTitle={true}
                        title={t('description')}
                        multiline
                        style={[styles.inputDesc, { borderWidth: 1 }]}
                        value={description}
                        onChange={setDescription}
                        placeholder={t('descriptionPlaceholder')}
                    />


                    {/* <Label style={styles.contactNumberText}>{t('contactNumber')}</Label>
                    <NumberPicker
                        number={contactNumber}
                        code={countryCode}
                        setNumber={setContactNumber}
                        setCode={setCountryCode}
                        hideLimit
                    />
                    <Label style={styles.contactNumberText}>{t('whatsapp')}</Label>
                    <NumberPicker
                        number={whatsapp}
                        code={countryCode}
                        setNumber={setWhatsapp}
                        setCode={setCountryCode}
                        hideLimit
                    /> */}

                    <GalleryPicker data={images} onSelect={setImages} />

                    <View style={styles.bottomView}>
                        {isEdit &&
                            <>
                                <View style={styles.switchContainer}>
                                    <Label style={styles.switchLabel}>{t('rented')}</Label>
                                    <SwitchBtn isSwitchOn={isRented} onToggle={(x) => toggleRental(x)} />
                                </View>
                                <Button
                                    text={t('delete')}
                                    isLoading={deleteLoading}
                                    onPress={onDeletePress}
                                    style={styles.deleteButton}
                                />
                            </>
                        }

                    </View>


                    {/* <Button
                        text={t('save')}
                        isLoading={loading}
                        onPress={handleSubmit}
                        style={styles.buttonStyle}
                    /> */}

                </View>
            </Scrollable>
        </Layout>
    )
}

export default smaple

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: '5%',
    },
    imageContainer: {
        alignItems: 'center',
        marginTop: hp(2),
    },
    addButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.lightGrey,
        padding: hp(1),
        borderRadius: hp(1),
    },
    addText: {
        marginLeft: 10,
        fontSize: 16,
        color: COLORS.primary,
    },
    listStyle: {
        paddingVertical: hp(1),
    },
    addMoreButton: {
        alignSelf: 'center',
        marginTop: hp(2),
        backgroundColor: COLORS.primary,
        padding: hp(1),
        borderRadius: hp(1),
    },
    addMoreText: {
        color: COLORS.white,
        fontSize: 14,
    },
    inputDesc: {
        height: hp(7)
    },
    bottomView: {
        marginBottom: hp(2),
        marginTop: hp(1.5),
    },
    deleteButton: {
        marginBottom: hp(0.5),
        backgroundColor: COLORS.red,
    },
    contactNumberText: {
        ...TEXT_STYLE.bigTextMedium,
        fontSize: 13,
        color: COLORS.black,
        marginTop: hp(1)
    },
    switchContainer: {
        ...commonStyles.justifyView,
        marginVertical: hp(1),
    },
    switchLabel: {
        ...TEXT_STYLE.bigTextMedium,
        color: COLORS.black,
    },
})