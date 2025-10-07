import { Alert, StyleSheet, View, TouchableOpacity, ScrollView, Image } from 'react-native';
import React, { useState } from 'react';
import ImagePicker from 'react-native-image-crop-picker';
import { emptyFunction, showFlash, validateImageFormat } from '../../helpers';
import { AppHeader } from '../../components';
import { useApp, useAuth, useLanguage } from '../../contexts';
import { addDocument, Delete, saveData, uploadImage } from '../../services';
import {
  COLORS,
  commonStyles,
  FIREBASE_COLLECTION,
  hp,
  KEYBOARD_TYPE,
  STORAGE,
  TEXT_STYLE,
} from '../../enums';
import {
  bedroomData,
  countryLocationData,
  houseTypeData,
  rentDurationDataForHouse,
} from '../../dummies';
import {
  Button,
  DropDown,
  Input,
  Label,
  Layout,
  SwitchBtn,
  VectorIcon,
} from '../../common';
import LoaderOverlay from '../../components/NewLoaderOverlay';

const AddHouseScreen = ({ navigation, route }) => {
  const { currentUser } = useAuth();
  const { triggerHouseRefresh } = useApp();

  const isEdit = route?.params?.isEdit;
  const item = route?.params?.item;

  const [images, setImages] = useState(item?.images?.map(x => ({ path: x })) || [null, null, null]);
  const [houseType, setHouseType] = useState(item?.houseType || '');
  const [bedroom, setBedroom] = useState(item?.bedroom || '');
  const [bathroom, setBathroom] = useState(item?.bathroom || '');
  const [kitchen, setKitchen] = useState(item?.kitchen || '');
  const [price, setPrice] = useState(item?.price || '');
  const [description, setDescription] = useState(item?.description || '');
  const [location, setLocation] = useState(item?.location || '');
  const [rentDuration, setRentDuration] = useState(item?.rentDuration || 'Not Selected');
  const [isRented, setIsRented] = useState(item?.isRented || false);

  const [loading, setLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const { t } = useLanguage();

  const validateForm = () => {
    if (!houseType) {
      showFlash(t('houseTypeRequired'));
      return false;
    }
    if (!rentDuration || rentDuration === 'Not Selected') {
      showFlash(t('rentDurationRequired'));
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    // Validate required fields
    if (!price.trim()) {
      showFlash(t('priceRequired'), 'error');
      return;
    }
    if (!location.trim()) {
      showFlash(t('locationRequired'), 'error');
      return;
    }

    try {
      setLoading(true);

      let uploadedImages = [];
      const newImages = images.filter(item => item && !(typeof item?.path === 'object') && !item?.fullUrl && !item?.lowUrl);

      const invalidImages = newImages.filter(item => !validateImageFormat(item?.path));
      if (invalidImages.length > 0) {
        showFlash(t('unsupportedImageFormats') || 'Some images have unsupported formats. Only JPG, JPEG, and PNG are allowed.', 'error');
        setLoading(false);
        return;
      }

      for (const item of newImages) {
        let uploaded = await uploadImage(item?.path, STORAGE.HOUSES);

        if (uploaded === 'false') {
          showFlash(t('imageUploadError'));
          setLoading(false);
          return;
        }
        uploadedImages.push(uploaded);
      }

      const existingImages = item?.images || [];

      let formData = {
        images: [...existingImages, ...uploadedImages].filter(Boolean),
        name: `${houseType} in ${location}`, // Auto-generate name from type + location
        houseType,
        rentDuration,
        bedroom,
        userId: currentUser?.uid,
        bathroom,
        kitchen,
        price,
        description,
        location,
        timestamp: new Date(), // Add timestamp for proper sorting
      };

      if (isEdit) {
        await saveData(FIREBASE_COLLECTION.HOUSES, item?.documentId, formData);
        showFlash(t('houseEditedSuccessfully') || 'House edited successfully!');
      } else {
        await addDocument(FIREBASE_COLLECTION.HOUSES, formData);
        showFlash(t('newHouseAddedSuccessfully') || 'New house added successfully!');
      }

      navigation.goBack();
      triggerHouseRefresh();
    } catch (error) {
      console.error('Error adding house data:', error);
      showFlash(t('somethingWentWrong'));
    } finally {
      setLoading(false);
    }
  };

  const translateData = array => array?.map(x => ({ label: t(x?.label), value: x?.value }));

  const onDeletePress = () => {
    Alert.alert(t('caution'), t('sureDeleteMessage'), [
      { text: t('delete'), onPress: handleDelete },
      { text: t('cancel'), onPress: emptyFunction },
    ]);
  };

  const handleDelete = async () => {
    setDeleteLoading(true);
    await Delete(FIREBASE_COLLECTION.HOUSES, item?.documentId);
    setDeleteLoading(false);
    navigation.goBack();
    showFlash(t('houseDeleteSuccess'));
    triggerHouseRefresh();
  };

  const toggleRental = async value => {
    setIsRented(value);
    await saveData(FIREBASE_COLLECTION.HOUSES, item?.documentId, { isRented: value });
  };

  // Image picker for each card
  const pickImage = async index => {
    try {
      const image = await ImagePicker.openPicker({
        width: 800,
        height: 600,
        cropping: true,
        mediaType: 'photo',
      });

      if (!validateImageFormat(image.path)) {
        showFlash(t('onlyJpgJpegPngAllowed') || 'Only JPG, JPEG, PNG are allowed', 'error');
        return;
      }

      const newImages = [...images];
      newImages[index] = { path: image.path, mime: image.mime };
      setImages(newImages);
    } catch (error) {
      if (error.code !== 'E_PICKER_CANCELLED') {
        console.error('ImagePicker Error:', error);
        showFlash(t('unableToPickImage') || 'Unable to pick the image.', 'error');
      }
    }
  };

  const removeImage = index => {
    const newImages = [...images];
    newImages[index] = null;
    setImages(newImages);
  };

  return (
    <Layout style={styles.container}>
      {loading && <LoaderOverlay />}

      <View style={styles.headerContainer}>
        <AppHeader
          title={isEdit ? t('editHouseApartment') : t('addHouseApartment')}
          leftComp={
            <VectorIcon
              size={hp(2.3)}
              name="arrowleft"
              type="AntDesign"
              color={COLORS.primary}
              onPress={() => navigation.goBack()}
            />
          }
          style={styles.headerStyle}
          titleStyle={styles.headerTitleStyle}
        />
      </View>

      <ScrollView contentContainerStyle={styles.formContainer}>
        {/* Image Upload Section */}
        <Label style={styles.sectionTitle}>{t('')}</Label>
        <View style={styles.imageSectionContainer}>
          {/* Image Picker Section */}
          {images.map((img, index) => {
            let cardStyle = [styles.imageCard];
            if (index === 0) cardStyle.push(styles.leftCard);
            if (index === 1) cardStyle.push(styles.middleCard);
            if (index === 2) cardStyle.push(styles.rightCard);

            return (
              <TouchableOpacity key={index} style={cardStyle} onPress={() => pickImage(index)}>
                {img?.path ? (
                  <>
                    <Image
                      source={{ uri: img.path }}
                      style={styles.imagePreview}
                      resizeMode="cover"
                    />
                    <TouchableOpacity style={styles.removeImageBtn} onPress={() => removeImage(index)}>
                      <VectorIcon name="closecircle" type="AntDesign" size={18} color={COLORS.red} />
                    </TouchableOpacity>
                  </>
                ) : (
                  <>
                    <View style={styles.plusCircle}>
                      <VectorIcon name="plus" type="AntDesign" size={20} color={COLORS.primary} />
                    </View>
                    <Label style={styles.addImageText}>{t('addImage')}</Label>
                  </>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* House Type */}
        <DropDown
          value={houseType}
          onChange={setHouseType}
          data={translateData(houseTypeData)}
          style={styles.enhancedInput}
          titleStyle={styles.inputLabel}
          placeholder={t('selecttype')}
        />

        {/* Bedrooms */}
        <DropDown
          value={bedroom}
          onChange={setBedroom}
          data={Array.from({ length: 11 }, (_, i) => ({ label: `${i}`, value: i.toString() }))}
          style={styles.enhancedInput}
          titleStyle={styles.inputLabel}
          placeholder={t('bedRooms')}
        />

        {/* Bathrooms */}
        <DropDown
          value={bathroom}
          onChange={setBathroom}
          data={Array.from({ length: 11 }, (_, i) => ({ label: `${i}`, value: i.toString() }))}
          style={styles.enhancedInput}
          titleStyle={styles.inputLabel}
          placeholder={t('bathRooms')}
        />

        {/* Kitchen */}
        <DropDown
          value={kitchen}
          onChange={setKitchen}
          data={Array.from({ length: 11 }, (_, i) => ({ label: `${i}`, value: i.toString() }))}
          style={styles.enhancedInput}
          titleStyle={styles.inputLabel}
          placeholder={t('kitchen')}
        />

        {/* Price & Rent Duration */}
        <View style={styles.priceContainer}>
          <Input
            value={price}
            onChange={setPrice}
            keyboard={KEYBOARD_TYPE.NUMERIC}
            placeholder={t('pricePlaceholders')}
            style={styles.enhancedInput}
            titleStyle={styles.inputLabel}
            text={'GNF'}
          />
          <DropDown
            value={rentDuration}
            onChange={setRentDuration}
            data={translateData(rentDurationDataForHouse)}
            style={styles.enhancedInput}
            titleStyle={styles.inputLabel}
            placeholder={t('pricePer')}
          />
        </View>

        {/* Description */}
        <Input
          multiline
          style={[styles.enhancedInput, styles.inputDesc]}
          value={description}
          onChange={setDescription}
          placeholder={t('descriptionPlaceholder')}
          titleStyle={styles.inputLabel}
        />

        {/* Location */}
        <DropDown
          data={countryLocationData}
          value={location}
          onChange={setLocation}
          style={styles.enhancedInput}
          titleStyle={styles.inputLabel}
          placeholder={t('locations')}
        />

        {/* Bottom Actions */}
        <View style={styles.bottomView}>
          {isEdit && (
            <>
              <View style={styles.switchContainer}>
                <Label style={styles.switchLabel}>{t('rented')}</Label>
                <SwitchBtn isSwitchOn={isRented} onToggle={x => toggleRental(x)} />
              </View>
              <Button
                text={t('delete')}
                isLoading={deleteLoading}
                onPress={onDeletePress}
                style={styles.deleteButton}
              />
            </>
          )}
          <Button
            text={isEdit ? t('save') : t('post')}
            isLoading={loading}
            onPress={handleSubmit}
            style={styles.submitButton}
          />
        </View>
      </ScrollView>
    </Layout>
  );
};

export default AddHouseScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  headerContainer: {
    backgroundColor: COLORS.white,
    paddingTop: hp(2),
    paddingBottom: hp(0),
    borderBottomLeftRadius: hp(2.5),
    borderBottomRightRadius: hp(2.5),
  },
  headerStyle: { backgroundColor: 'transparent', elevation: 0 },
  headerTitleStyle: { color: COLORS.primary, fontSize: hp(2.2), fontWeight: '600' },
  formContainer: { padding: hp(2) },
  sectionTitle: { fontSize: hp(2), fontWeight: '600', marginBottom: hp(1), color: COLORS.black },
  imageSectionContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderTopWidth: 2,
    borderColor: 'rgba(128,128,128,0.05)',
    borderRadius: hp(1.5),
    paddingVertical: hp(2),
    paddingHorizontal: hp(2),
    marginBottom: hp(3),
    backgroundColor: COLORS.white,
  },
  imageCard: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: hp(1.5),
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: hp(-1.2),
    paddingVertical: hp(3),
  },
  imagePreview: {
    width: '90%',
    height: hp(12),
    borderRadius: hp(1.5),
  },
  leftCard: { transform: [{ rotateZ: '-2deg' }, { translateY: hp(1) }] },
  middleCard: {
    transform: [{ translateY: -hp(1.5) }],
    zIndex: 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: -1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 4,
  },
  rightCard: { transform: [{ rotateZ: '2deg' }, { translateY: hp(1) }] },
  plusCircle: {
    width: hp(5),
    height: hp(5),
    borderRadius: hp(3),
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: hp(1),
  },
  addImageText: { fontSize: 13, color: COLORS.white, fontWeight: '500', textAlign: 'center' },
  removeImageBtn: {
    position: 'absolute',
    top: 5,
    right: 5,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderRadius: hp(2),
    padding: hp(0.3),
  },
  enhancedInput: {
    minHeight: hp(5),
    paddingVertical: hp(1),
    paddingHorizontal: 14,
    borderRadius: hp(5),
    backgroundColor: COLORS.lightBackground || '#FAFAFA',
    borderWidth: 1.5,
    borderColor: COLORS.white,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 5,
    marginBottom: hp(2),
  },
  inputLabel: { fontSize: hp(1.8), fontWeight: '600', color: COLORS.black, marginBottom: hp(0.5) },
  inputDesc: { height: hp(15), textAlignVertical: 'top' },
  priceContainer: { flexDirection: '', justifyContent: 'space-between', marginBottom: hp(2) },
  priceInput: { flex: 1, marginRight: hp(1) },
  durationDropdown: { flex: 1, marginLeft: hp(1) },
  bottomView: { marginBottom: hp(4), marginTop: hp(2) },
  switchContainer: {
    ...commonStyles.justifyView,
    backgroundColor: COLORS.white,
    padding: hp(2),
    borderRadius: hp(1),
    marginBottom: hp(2),
  },
  switchLabel: { ...TEXT_STYLE.bigTextMedium, fontSize: hp(1.9), fontWeight: '500' },
  deleteButton: { marginBottom: hp(1.5), backgroundColor: COLORS.red, borderRadius: hp(1) },
  submitButton: { backgroundColor: COLORS.primary, borderRadius: hp(1.5) },
});
