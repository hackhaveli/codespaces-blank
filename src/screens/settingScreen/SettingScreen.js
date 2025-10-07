import { Alert, Linking, StyleSheet, View } from 'react-native';
import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { showFlash } from '../../helpers';
import { AppHeader } from '../../components';
import { IMAGES } from '../../assets/images';
import { useAuth, useLanguage } from '../../contexts';
import { COLORS, hp, SCREEN, TEXT_STYLE, wp } from '../../enums';
import { Button, Label, LanguageModal, Layout, Pressable, Scrollable, VectorIcon } from '../../common';
import OptimizedImage from '../../components/OptimizedImage';
// Removed calendar from profile; users set availability on detail screens
import firestore from '@react-native-firebase/firestore';

const SettingScreen = ({ navigation }) => {
  const { t } = useLanguage();
  const { currentUser, logoutUser } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [hasReservations, setHasReservations] = useState(false);
  const [loadingReservations, setLoadingReservations] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const fetchReservations = async () => {
      if (!currentUser?.uid) {
        setHasReservations(false);
        setLoadingReservations(false);
        return;
      }
      setLoadingReservations(true);
      try {
        const snapshot = await firestore()
          .collection('reservations')
          .where('sellarId', '==', currentUser.uid)
          .get();
        if (isMounted) setHasReservations(!snapshot.empty);
      } catch (error) {
        console.error(error);
        if (isMounted) {
          showFlash(t('errorFetchingReservations'));
          setHasReservations(false);
        }
      } finally {
        if (isMounted) setLoadingReservations(false);
      }
    };
    fetchReservations();
    return () => { isMounted = false; };
  }, [currentUser, t]);

  const handlePress = useCallback((type) => {
    if (currentUser?.uid) logoutUser();
    else if (type === 'register') navigation.navigate(SCREEN.REGISTER);
    else navigation.navigate(SCREEN.LOGIN);
  }, [currentUser, logoutUser, navigation]);

  const openWhatsApp = useCallback(() => {
    Linking.openURL('http://wa.me/224621414695');
  }, []);

  const handleRoute = useCallback((route) => {
    if (!currentUser?.uid) {
      showFlash(t('loginToContinue'));
      return;
    }
    navigation.navigate(route);
  }, [currentUser, navigation, t]);

  const rightComp = useCallback(() => (
    <View style={{ marginTop: 'auto' }}>
      <Pressable
        style={{ padding: 8, backgroundColor: COLORS.white, borderRadius: 10 }}
        onPress={handlePress}
      >
        <VectorIcon size={hp(3)} name="logout" type="MaterialIcons" color={COLORS.red} />
      </Pressable>
    </View>
  ), [handlePress]);

  const accountOptions = useMemo(() => [
    { label: t('myWallet'), screen: SCREEN.WALLET },
    { label: t('editProfile'), screen: SCREEN.EDIT_PROFILE },
    { label: t('myVehicles'), screen: SCREEN.MY_LISTENING_CAR },
    { label: t('myReal'), screen: SCREEN.MY_LISTENING_HOUSE },
    // Removed "Reservation Requests" from profile per requirements
  ], [t]);

  const generalOptions = useMemo(() => [
    
    { label: t('customerService'), onPress: openWhatsApp },
    { label: t('language'), onPress: () => setShowModal(true) },
    { label: t('deleteAccount'), screen: SCREEN.DELETE_ACCOUNT },
  ], [t, openWhatsApp]);

  const renderOption = (item, index) => (
    <Pressable
      key={index}
      style={styles.optionItem}
      onPress={() =>
        item.onPress ? item.onPress() : item.screen ? handleRoute(item.screen) : null
      }
    >
      <Label style={styles.optionText}>{item.label}</Label>
      {item.showBadge && <View style={styles.badge} />}
      <VectorIcon size={hp(2.3)} name="chevron-right" type="Octicons" color={COLORS.white} />
    </Pressable>
  );

  return (
    <Layout style={styles.container}>
      <View style={{ flex: 1 }}>
        <AppHeader title={t('myProfile')} rightComp={currentUser?.uid && rightComp()} />

        <Scrollable containerStyle={{ flexGrow: 1, paddingHorizontal: '5%' }}>
          <OptimizedImage
            imageData={currentUser?.profileImage || IMAGES.DUMMMY}
            style={styles.imageStyle}
          />
          <Label style={styles.nameText}>{currentUser?.name || t('guestUser')}</Label>

          {/* Account Information Section */}
          <Label style={styles.sectionTitle}>{t('accountInformation')}</Label>
          <View style={[styles.sectionContainer,{marginTop:hp(-1)}]}>
            
            {accountOptions.map(renderOption)}
          </View>

          {/* Availability management moved to Car/House detail screens */}
          {/* General Section */}
          <Label style={[styles.sectionTitle,{marginTop:hp(2)}]}>{t('general')}</Label>
          <View style={[styles.sectionContainer, { marginTop: hp(-1) }]}>
            
            {generalOptions.map(renderOption)}
          </View>

          {!currentUser?.uid && (
            <View style={{ marginTop: hp(3) }}>
              <Button onPress={() => handlePress("register")} style={styles.buttonView} text={t('signUp')} />
              <Button onPress={handlePress} style={styles.buttonView} text={t('login')} />
            </View>
          )}
          
        </Scrollable>
      </View>

      <LanguageModal visible={showModal} onClose={() => setShowModal(false)} />
    </Layout>
  );
};

export default SettingScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  imageStyle: {
    height: hp(11),
    width: hp(11),
    borderRadius: hp(10),
    marginVertical: hp(1),
    alignSelf: 'center',
  },
  nameText: {
    textAlign: 'center',
    ...TEXT_STYLE.textBold,
    fontSize: 16,
    marginBottom: hp(2),
  },
  sectionContainer: {
    backgroundColor: COLORS.primary,
    borderRadius: hp(1),
    padding: wp(3),
    shadowColor: COLORS.black,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 8,
  },
  sectionTitle: {
    color: COLORS.black,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: hp(2),
  },
  optionItem: {
    paddingVertical: hp(1.5),
    borderBottomWidth: 1,
    borderBottomColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionText: {
    color: COLORS.white,
    ...TEXT_STYLE.textMedium,
    flex: 1,
  },
  badge: {
    height: 10,
    width: 10,
    backgroundColor: COLORS.red,
    borderRadius: 10,
    marginRight: 10,
  },
  buttonView: {
    marginVertical: hp(1),
  },
});
