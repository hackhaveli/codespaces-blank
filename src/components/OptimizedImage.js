import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import FastImage from 'react-native-fast-image';
import defaultImage from '../assets/default.jpg'; // <-- your default image path

const OptimizedImage = ({ imageData, style, ImageStyle, ...props }) => {
  const [useLowResOnly, setUseLowResOnly] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Format detection
  const { fullUri, lowResUri, localImage } = (() => {
    if (!imageData) {
      return {};
    } else if (typeof imageData === 'number') {
      // Static asset (require())
      return { localImage: imageData };
    } else if (typeof imageData === 'string' && imageData.trim().length > 0) {
      return { fullUri: imageData, lowResUri: imageData };
    } else if (
      imageData?.fullUrl?.trim().length > 0 ||
      imageData?.lowResUrl?.trim().length > 0
    ) {
      return { fullUri: imageData.fullUrl, lowResUri: imageData.lowResUrl };
    } else {
      return {};
    }
  })();

  useEffect(() => {
    const checkConnection = async () => {
      try {
        const netState = await NetInfo.fetch();
        const isVerySlow =
          netState.type === 'cellular' &&
          netState.details.cellularGeneration === '2g';
        setUseLowResOnly(isVerySlow);
      } catch (err) {
        console.error('NetInfo fetch error:', err);
      }
    };
    checkConnection();
  }, []);

  // Determine final source
  const finalSource = localImage
    ? localImage
    : fullUri || lowResUri
    ? { uri: useLowResOnly && lowResUri ? lowResUri : fullUri || lowResUri }
    : defaultImage;

  return (
    <View style={style}>
      {!loaded && !!lowResUri && !useLowResOnly && (
        <FastImage
          {...props}
          style={[StyleSheet.absoluteFill, { opacity: 0.5, ...style }]}
          source={{ uri: lowResUri }}
          resizeMode={FastImage.resizeMode.cover}
          blurRadius={2}
        />
      )}

      <FastImage
        {...props}
        style={[StyleSheet.absoluteFill, {...style}]}
        source={finalSource}
        resizeMode={FastImage.resizeMode.cover}
        onLoadEnd={() => setLoaded(true)}
      />

      {!loaded && <ActivityIndicator style={StyleSheet.absoluteFill} size="small" color="#aaa" />}
    </View>
  );
};

export default OptimizedImage;
