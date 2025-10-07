import React, { useEffect, useState } from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, Platform, Linking } from 'react-native';
import DeviceInfo from 'react-native-device-info';
import { getDocumentData } from '../services/firebaseServices';
import { COLORS, hp, wp } from '../enums';
import { useLanguage } from '../contexts';

// Compare version strings like "1.2.3"
export const compareVersions = (current, latest) => {
  const curr = current.split('.').map(Number);
  const latestArr = latest.split('.').map(Number);

  const maxLength = Math.max(curr.length, latestArr.length);
  for (let i = 0; i < maxLength; i++) {
    const a = curr[i] || 0;
    const b = latestArr[i] || 0;
    if (a < b) return true;  // update needed
    if (a > b) return false; // up-to-date
  }
  return false; // same version
};

export const UpdateModal = ({ visible = true }) => {
  const { t } = useLanguage();
  const [storeUrl, setStoreUrl] = useState('');

  useEffect(() => {
    const fetchVersionData = async () => {
      try {
        const versionDoc = await getDocumentData("MetaData", "Version");
        if (versionDoc?.StoreUrl) {
          setStoreUrl(versionDoc.StoreUrl);
        }
      } catch (err) {
        console.error("Error fetching version data:", err);
      }
    };

    fetchVersionData();
  }, []);

  const handleUpdate = () => {
    if (storeUrl) {
      Linking.openURL(storeUrl);
    }
  };

  return (
    <Modal transparent animationType="fade" visible={visible}>
      <View style={styles.overlay}>
        <View style={styles.container}>
          <Text style={styles.title}>{"🚨" + t("updateRequired")}</Text>
          <Text style={styles.message}>{t("updateMessage")}</Text>
          <TouchableOpacity style={styles.button} onPress={handleUpdate}>
            <Text style={styles.buttonText}>{t("update")}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export const checkForUpdate = async () => {
  try {
    const currentVersion = DeviceInfo.getVersion();
    const platform = Platform.OS;

    const versionDoc = await getDocumentData("MetaData", "Version");
    const latestVersion = versionDoc?.[platform.toLowerCase()];

    if (!latestVersion) return false;

    return compareVersions(currentVersion, latestVersion);
  } catch (error) {
    console.error("Update check failed:", error);
    return false;
  }
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    width: wp(80),
    backgroundColor: COLORS.white,
    borderRadius: 15,
    padding: hp(3),
    alignItems: 'center',
    elevation: 5,
  },
  title: {
    fontSize: hp(2.2),
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: hp(1.5),
    textAlign: 'center',
  },
  message: {
    fontSize: hp(1.8),
    color: COLORS.black,
    textAlign: 'center',
    marginBottom: hp(2),
  },
  button: {
    backgroundColor: COLORS.primary,
    paddingVertical: hp(1.2),
    paddingHorizontal: wp(10),
    borderRadius: 10,
  },
  buttonText: {
    color: COLORS.white,
    fontSize: hp(1.8),
    fontWeight: 'bold',
  },
});
