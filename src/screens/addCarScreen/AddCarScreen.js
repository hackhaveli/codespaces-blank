import { Alert, StyleSheet, View, TouchableOpacity, ScrollView, Image, Platform } from 'react-native';
import React, { useState, useEffect } from 'react';
import ImagePicker from 'react-native-image-crop-picker';
import { emptyFunction, showFlash, validateImageFormat } from '../../helpers';
import { AppHeader } from '../../components';
import { useApp, useAuth, useLanguage } from '../../contexts';
import { calculateCarPrice, getPriceRange } from '../../utils/pricingUtils';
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
import { airConditioner, countryLocationData, fuelData, rentDurationData, transition_DATA } from '../../dummies';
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

const AddCarScreen = ({ navigation, route }) => {
  const { currentUser } = useAuth();
  const { triggerCarRefresh } = useApp();

  const isEdit = route?.params?.isEdit;
  const item = route?.params?.item;

  const { t } = useLanguage();

  const [images, setImages] = useState(item?.images?.map(x => ({ path: x })) || [null, null, null]);
  const [brand, setBrand] = useState(item?.brand || '');
  const [model, setModel] = useState(item?.model || '');
  const [year, setYear] = useState(item?.year || '');
  const [transmission, setTransmission] = useState(item?.transmission || '');
  const [fuel, setFuel] = useState(item?.fuel || '');
  const [conditioner, setConditioner] = useState(item?.airConditioner || '');
  const [mileage, setMileage] = useState(item?.mileage || '');
  const [price, setPrice] = useState(item?.price || '');
  const [suggestedPrice, setSuggestedPrice] = useState('');
  const [priceRange, setPriceRange] = useState({ min: 1000, max: 50000, suggested: 1500 });
  const [description, setDescription] = useState(item?.description || '');
  const [location, setLocation] = useState(item?.location || '');
  const [rentDuration, setRentDuration] = useState(item?.rentDuration || 'Not Selected');
  const [isRented, setIsRented] = useState(item?.isRented || false);

  const [loading, setLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Request permissions for media library
  useEffect(() => {
    (async () => {
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') showFlash(t('somethingWentWrong'), 'info');
      }
    })();
  }, []);

  const validateForm = () => {
    if (!rentDuration || rentDuration === 'Not Selected') {
      showFlash(t('rentDurationRequired'));
      return false;
    }
    return true;
  };

  const pickImage = async (index) => {
    try {
      const image = await ImagePicker.openPicker({
        width: 800,
        height: 600,
        cropping: true,
        mediaType: 'photo',
      });
      if (!validateImageFormat(image.path)) {
        showFlash('Only JPG, JPEG, PNG are allowed', 'error');
        return;
      }
      const newImages = [...images];
      newImages[index] = { path: image.path, mime: image.mime };
      setImages(newImages);
    } catch (error) {
      if (error.code !== 'E_PICKER_CANCELLED') {
        console.error('ImagePicker Error:', error);
        showFlash('Unable to pick the image.', 'error');
      }
    }
  };

  const removeImage = (index) => {
    const newImages = [...images];
    newImages[index] = null;
    setImages(newImages);
  };

  const translateData = (array) => array?.map(x => ({ label: t(x?.label), value: x?.value }));

  const handleSubmit = async () => {
    if (!validateForm()) return;
    
    // Validate required fields
    if (!brand.trim()) {
      showFlash(t('brandRequired'), 'error');
      return;
    }
    if (!model.trim()) {
      showFlash(t('modelRequired'), 'error');
      return;
    }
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
        showFlash('Some images have unsupported formats. Only JPG, JPEG, and PNG are allowed.', 'error');
        setLoading(false);
        return;
      }
      for (const item of newImages) {
        let uploaded = await uploadImage(item?.path, STORAGE.CARS);
        if (uploaded === 'false') {
          showFlash(t('imageUploadError'));
          setLoading(false);
          return;
        }
        uploadedImages.push(uploaded);
      }
      const existingImages = item?.images || [];
      const formData = {
        images: [...existingImages, ...uploadedImages].filter(Boolean),
        name: `${brand} ${model}`, // Auto-generate name from brand + model
        brand,
        model,
        year,
        transmission,
        fuel,
        airConditioner: conditioner,
        mileage,
        price,
        description,
        location,
        rentDuration,
        userId: currentUser?.uid,
        timestamp: new Date(), // Add timestamp for proper sorting
      };
      if (isEdit) await saveData(FIREBASE_COLLECTION.CARS, item?.documentId, formData);
      else await addDocument(FIREBASE_COLLECTION.CARS, formData);
      showFlash(isEdit ? t('carEditedSuccess') : t('newCarAddedSuccess'));
      navigation.goBack();
      triggerCarRefresh();
    } catch (error) {
      console.error('Error adding car:', error);
      showFlash(t('somethingWentWrong'));
    } finally {
      setLoading(false);
    }
  };

  const onDeletePress = () => {
    showFlash(t('caution'), 'info');
  };

  const handleDelete = async () => {
    setDeleteLoading(true);
    await Delete(FIREBASE_COLLECTION.CARS, item?.documentId);
    setDeleteLoading(false);
    showFlash(t('carDeleteSuccess'));
    navigation.goBack();
    triggerCarRefresh();
  };

  const toggleRental = async (value) => {
    setIsRented(value);
    await saveData(FIREBASE_COLLECTION.CARS, item?.documentId, { isRented: value });
  };

  return (
    <Layout style={styles.container}>
      {loading && <LoaderOverlay />}

      <ScrollView contentContainerStyle={styles.formContainer}>
        <View style={styles.headerContainer}>
          <AppHeader
            title={isEdit ? t('editCar') : t('addCar')}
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

        {/* Image Picker Section */}
        <Label style={styles.sectionTitle}>{t('')}</Label>
        <View style={styles.imageSectionContainer}>
          {images.map((img, index) => {
            let cardStyle = [styles.imageCard];
            if (index === 0) cardStyle.push(styles.leftCard);
            if (index === 1) cardStyle.push(styles.middleCard);
            if (index === 2) cardStyle.push(styles.rightCard);

            return (
              <TouchableOpacity key={index} style={cardStyle} onPress={() => pickImage(index)}>
                {img?.path ? (
                  <>
                    <Image source={{ uri: img.path }} style={styles.selectedImage} resizeMode="cover" />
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

        {/* Car Inputs */}
        <Input 
          style={styles.enhancedInput} 
          placeholder={t('enterthenameofcar')} 
          value={brand} 
          onChange={setBrand} 
        />
        <Input 
          style={styles.enhancedInput} 
          placeholder={t('modelPlaceholder')} 
          value={model} 
          onChange={setModel} 
        />
        <Input 
          style={styles.enhancedInput} 
          placeholder={t('yearPlaceholders')} 
          value={year} 
          onChange={setYear} 
          keyboardType={KEYBOARD_TYPE.NUMERIC} 
        />
        <DropDown 
          style={styles.enhancedInput} 
          value={transmission} 
          onChange={setTransmission} 
          data={translateData(transition_DATA)} 
          placeholder={t('transmission')}
        />
        <DropDown 
          style={styles.enhancedInput} 
          value={fuel} 
          onChange={setFuel} 
          data={translateData(fuelData)} 
          placeholder={t('fuelType')}
        />
        <DropDown 
          style={styles.enhancedInput} 
          value={conditioner} 
          onChange={setConditioner} 
          data={translateData(airConditioner)} 
          placeholder={t('airConditioner')}
        />
        <Input 
          style={styles.enhancedInput} 
          placeholder={t('mileage')} 
          value={mileage} 
          onChange={setMileage} 
          keyboardType={KEYBOARD_TYPE.NUMERIC}
        />
        <Input 
          style={styles.enhancedInput} 
          placeholder={t('price')} 
          value={price} 
          onChange={setPrice} 
          keyboardType={KEYBOARD_TYPE.NUMERIC}
        />
        <Input 
          style={[styles.enhancedInput, styles.inputDesc]} 
          multiline 
          placeholder={t('descriptionPlaceholder')} 
          value={description} 
          onChange={setDescription} 
        />
        <DropDown 
          style={styles.enhancedInput} 
          value={location} 
          onChange={setLocation} 
          data={countryLocationData} 
          placeholder={t('selectLocation')}
        />
        <DropDown
          style={styles.enhancedInput}
          value={rentDuration}
          onChange={setRentDuration}
          data={translateData(rentDurationData)}
          placeholder={t('rentDuration')}
        />

        {/* Bottom Buttons */}
        <View style={styles.bottomView}>
          {isEdit && (
            <>
              <View style={styles.switchContainer}>
                <Label style={styles.switchLabel}>{t('rented')}</Label>
                <SwitchBtn isSwitchOn={isRented} onToggle={toggleRental} />
              </View>
              <Button text={t('delete')} isLoading={deleteLoading} onPress={onDeletePress} style={styles.deleteButton} />
            </>
          )}
          <Button text={isEdit ? t('save') : t('post')} onPress={handleSubmit} style={styles.submitButton} />
        </View>
      </ScrollView>
    </Layout>
  );
};

export default AddCarScreen;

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
  removeImageBtn: { position: 'absolute', top: 5, right: 5 },

  // ✅ Added fixed size for selected images
  selectedImage: {
    width: hp(12),
    height: hp(12),
    borderRadius: hp(1.5),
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
  inputDesc: { height: hp(15), textAlignVertical: 'top' },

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
