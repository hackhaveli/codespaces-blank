import { StyleSheet, View } from 'react-native'
import React, { useCallback } from 'react'
import { openGallery, validateImageFormat, showFlash } from '../helpers'
import { useLanguage } from '../contexts'
import { COLORS, hp, wp } from '../enums'
import { Image, Label, Pressable, VectorIcon } from '../common'
import DraggableFlatList from 'react-native-draggable-flatlist'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import OptimizedImage from './OptimizedImage'

const GalleryPicker = ({ data, onSelect }) => {
    const { t } = useLanguage()

    const pickImage = async () => {
        try {
            const result = await openGallery({ multiple: true, maxFiles: 5 })
            
            // Filter out unsupported image formats
            const validImages = result.filter(image => {
                if (Array.isArray(result)) {
                    return validateImageFormat(image.path);
                } else {
                    return validateImageFormat(result.path);
                }
            });
            
            if (Array.isArray(result)) {
                if (validImages.length !== result.length) {
                    showFlash('Some images were skipped. Only JPG, JPEG, and PNG formats are supported.', 'info');
                }
                onSelect(prev => [...prev, ...validImages]);
            } else {
                if (validImages.length > 0) {
                    onSelect(prev => [...prev, ...validImages]);
                }
            }
        } catch (error) {
            console.error('Error picking images:', error);
        }
    }

    const handleDragEnd = ({ data }) => {
        onSelect(data)
    }

    const renderItem = useCallback(({ item, drag }) => (
        <Pressable onLongPress={drag} style={styles.imageWrapper}>
            {item?.path && (
                <OptimizedImage
                    imageData={item.path}
                    style={styles.imageStyle}
                />
            )}

        </Pressable>
    ), [])

    return (
        <GestureHandlerRootView style={{ flex: 1 }}>

            <View>
                <View style={styles.imageContainer}>
                    {data?.length === 0 ? (
                        <Pressable onPress={pickImage} style={styles.addButton}>
                            <VectorIcon size={hp(2.3)} name='pluscircleo' type='AntDesign' color={COLORS.primary} />
                            <Label style={styles.addText}>{t('addImages')}</Label>
                        </Pressable>
                    ) : (
                        <DraggableFlatList
                            horizontal
                            data={data}
                            onDragEnd={handleDragEnd}
                            renderItem={renderItem}
                            style={{ maxHeight: hp(15) }}
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.listStyle}
                            keyExtractor={(_, index) => `draggable-${index}`}
                        />
                        // <DraggableFlatList
                        //     horizontal
                        //     data={data}
                        //     onDragEnd={handleDragEnd}
                        //     keyExtractor={(item, index) => `draggable-${index}`}
                        //     renderItem={renderItem}
                        //     showsHorizontalScrollIndicator={false}
                        //     contentContainerStyle={styles.listStyle}
                        // />
                    )}
                </View>

                {data?.length < 5 && data?.length > 0 && (
                    <Pressable onPress={pickImage} style={styles.addMoreButton}>
                        <Label style={styles.addMoreText}>{t('addMoreImages')}</Label>
                    </Pressable>
                )}
            </View>
        </GestureHandlerRootView>
    )
}

export default GalleryPicker

const styles = StyleSheet.create({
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
    listStyle: {
        columnGap: wp(2),
    },
    imageStyle: {
        height: hp(14),
        width: wp(40),
        borderRadius: hp(2),
    },
    imageWrapper: {
        padding: 2,
    },
})