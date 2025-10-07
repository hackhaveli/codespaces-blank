import { View, FlatList, StyleSheet, Modal } from 'react-native';
import React, { useRef, useState } from 'react';
import { Label, Pressable } from '../common';
import { COLORS, hp, TEXT_STYLE, wp } from '../enums';
import ImageViewer from 'react-native-image-zoom-viewer';
import OptimizedImage from './OptimizedImage'; // Adjust path if needed

const ImageSlider = ({ images = [], height = hp(25), width = wp(80), showOneImage = false, ...props }) => {
  const [visible, setVisible] = useState(false);
  const [index, setIndex] = useState(0);
  const flatListRef = useRef(null);

  const onViewImage = (i) => {
    setIndex(i);
    setVisible(true);
  };

  const onMomentumScrollEnd = (e) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    const currentIndex = Math.round(offsetX / (width + wp(3)));
    setIndex(currentIndex);
  };

  const formattedImages = (images || []).map((img) =>
    typeof img === 'string'
      ? { url: img }
      : { url: img?.fullUrl || '' }
  );

  const renderItem = ({ item, index }) => (
    <Pressable onPress={() => onViewImage(index)} style={[styles.imageWrapper, { height, width }, props?.wrapper]}>
      <OptimizedImage
        {...props}
        imageData={item}
        style={[styles.image, { height, width }]}
      />
      <Label style={styles.numberText}>{`${index + 1} / ${images.length}`}</Label>
    </Pressable>
  );

  // If a single hero image is desired, render without FlatList for true edge-to-edge
  const shouldRenderSingle = showOneImage || (Array.isArray(images) && images.length <= 1);

  return (
    <View style={[styles.container, { height }]}>      
      {shouldRenderSingle ? (
        <Pressable onPress={() => onViewImage(0)} style={[styles.imageWrapper, { height, width: '100%' }, props?.wrapper]}>
          <OptimizedImage
            {...props}
            imageData={images && images[0]}
            style={[styles.image, { height, width: '100%' }]}
          />
          {!!images?.length && <Label style={styles.numberText}>{`1 / ${images.length}`}</Label>}
        </Pressable>
      ) : (
        <FlatList
          horizontal
          data={images}
          ref={flatListRef}
          decelerationRate="fast"
          renderItem={renderItem}
          snapToInterval={width + wp(3)}
          keyExtractor={(_, i) => i.toString()}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onMomentumScrollEnd}
          contentContainerStyle={{ columnGap: wp(3) }}
        />
      )}

      <Modal
        visible={visible}
        transparent={true}
        onRequestClose={() => setVisible(false)}
      >
        <ImageViewer
          imageUrls={formattedImages}
          index={index}
          onSwipeDown={() => setVisible(false)}
          enableSwipeDown
          renderIndicator={(currentIndex, allSize) => (
            <Label style={styles.modalIndicator}>
              {currentIndex} / {allSize}
            </Label>
          )}
          backgroundColor="black"
        />
      </Modal>
    </View>
  );
};

export default ImageSlider;

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginBottom: hp(2),
  },
  imageWrapper: {
    borderRadius: hp(1),
    overflow: 'hidden',
  },
  image: {
    borderRadius: hp(1),
  },
  numberText: {
    position: 'absolute',
    bottom: hp(1.5),
    right: wp(4),
    color: COLORS.white,
    ...TEXT_STYLE.bigTextBold,
    fontSize: hp(2),
  },
  modalIndicator: {
    position: 'absolute',
    top: hp(7),
    alignSelf: 'center',
    color: COLORS.white,
    fontSize: hp(2),
  },
});
