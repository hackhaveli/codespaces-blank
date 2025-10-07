import { View, StyleSheet, Modal, TouchableOpacity } from 'react-native'
import React, { useState } from 'react'
import { useAuth } from '../contexts'
import { Image, Label, Pressable, VectorIcon } from '../common'
import { COLORS, commonStyles, hp, TEXT_STYLE, wp } from '../enums'
import OptimizedImage from './OptimizedImage'

const ImageComponent = ({ item }) => {
    const { currentUser } = useAuth()
    const isSender = item?.sender == currentUser?.uid

    const [modalVisible, setModalVisible] = useState(false)

    return (
        <View>
            <View style={[styles.mainContainer, isSender && { flexDirection: 'row-reverse' }]}>
                <View style={[styles.messageContainer, isSender && styles.senderContainer]}>
                    <Pressable onPress={() => setModalVisible(true)}>
                        <OptimizedImage
                            imageData={item.fileUrl}
                            style={styles.imageStyle}
                        />
                    </Pressable>

                    <View style={[{ flexDirection: 'row', alignItems: 'center' }, isSender && { justifyContent: 'flex-end' }]}>
                        <Label style={[styles.smallLabel, isSender && styles.sendLabel]}>
                            {item?.timestamp?.seconds
                                ? new Date(item.timestamp.seconds * 1000).toLocaleTimeString()
                                : ''}
                        </Label>

                        {isSender &&
                            <VectorIcon
                                size={hp(1.8)}
                                type={'Ionicons'}
                                color={COLORS.white}
                                style={{ marginLeft: wp(1) }}
                                name={item?.read ? 'checkmark-done' : 'checkmark'}
                            />
                        }
                    </View>
                </View>
            </View>

            {/* Fullscreen Image Modal */}
            <Modal
                visible={modalVisible}
                transparent={true}
                animationType="fade"
            >
                <View style={styles.modalContainer}>
                    <OptimizedImage
                        imageData={item.fileUrl}
                        style={styles.imageStyle}
                    />

                    <TouchableOpacity
                        style={styles.closeButton}
                        onPress={() => setModalVisible(false)}
                    >
                        <VectorIcon
                            name="close"
                            type="Ionicons"
                            size={hp(3)}
                            color={COLORS.white}
                        />
                    </TouchableOpacity>
                </View>
            </Modal>
        </View>
    )
}

export default ImageComponent

const styles = StyleSheet.create({
    mainContainer: {
        flexDirection: 'row',
        paddingVertical: hp(1),
    },
    messageContainer: {
        maxWidth: '75%',
        borderRadius: hp(1.5),
        borderTopLeftRadius: 0,
        paddingTop: hp(1.5),
        paddingHorizontal: hp(1.5),
        backgroundColor: COLORS.blue_2,
    },
    senderContainer: {
        borderTopLeftRadius: hp(1.5),
        borderTopRightRadius: 0,
        backgroundColor: COLORS.primary,
    },
    smallLabel: {
        ...TEXT_STYLE.text,
        fontSize: 11,
        textAlign: 'right',
        marginTop: hp(1.2),
        marginBottom: hp(0.7),
        color: COLORS.darkGrey,
    },
    sendLabel: {
        color: COLORS.light,
    },
    imageStyle: {
        height: hp(20),
        width: wp(50),
        borderRadius: hp(1),
        backgroundColor: COLORS.grey
    },
    modalContainer: {
        flex: 1,
        backgroundColor: COLORS.light_Black,
        ...commonStyles.center
    },
    fullImage: {
        width: wp(90),
        height: hp(60),
        borderRadius: hp(1),
        resizeMode: 'contain',
    },
    closeButton: {
        position: 'absolute',
        top: hp(6),
        right: wp(5),
        backgroundColor: COLORS.darkGrey,
        padding: hp(1),
        borderRadius: hp(5),
    },
})
