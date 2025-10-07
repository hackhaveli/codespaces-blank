import { View, StyleSheet } from 'react-native'
import React from 'react'
import { useAuth } from '../contexts'
import { Label, VectorIcon } from '../common'
import { COLORS, hp, TEXT_STYLE, wp } from '../enums'

const MessageView = ({ item }) => {
    const { currentUser } = useAuth()
    const isSender = item?.sender === currentUser?.uid

    return (
        <View>
            <View style={[styles.mainContainer, isSender && { flexDirection: 'row-reverse' }]}>
                <View style={[styles.messageContainer, isSender && styles.senderContainer]}>
                    <Label style={[styles.message, isSender && styles.senderMessage]}>
                        {item?.message}
                    </Label>
                    <View style={[{ flexDirection: 'row', alignItems: 'center' }, isSender && { justifyContent: 'flex-end', }]}>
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
        </View>
    )
}

export default MessageView

const styles = StyleSheet.create({
    mainContainer: {
        flexDirection: 'row',
        paddingVertical: hp(1),
    },
    messageContainer: {
        backgroundColor: COLORS.blue_2,
        paddingHorizontal: '5%',
        paddingVertical: hp(0.7),
        borderRadius: hp(1.5),
        maxWidth: '75%',
        borderTopLeftRadius: 0,
    },
    senderContainer: {
        borderTopLeftRadius: hp(1.5),
        borderTopRightRadius: 0,
        backgroundColor: COLORS.primary,
    },
    userImage: {
        height: hp(4),
        width: hp(4),
        marginRight: '2%',
        borderRadius: hp(4),
        backgroundColor: COLORS.lightGrey,
    },
    message: {
        ...TEXT_STYLE.textMedium,
        fontSize: 14,
        color: COLORS.black,
    },
    senderMessage: {
        color: COLORS.white,
    },
    smallLabel: {
        ...TEXT_STYLE.text,
        fontSize: 11,
        color: COLORS.darkGrey,
        textAlign: 'right',
        marginTop: hp(0.2),
        marginBottom: hp(0.2),
    },
    sendLabel: {
        color: COLORS.light,
    },
    imageContainer: {
        maxWidth: '75%',
    },
    leftImageContainer: {
        alignSelf: 'flex-start',
    },
    messageImage: {
        height: hp(25),
        width: wp(50),
        borderRadius: hp(1.5),
        marginTop: hp(0.5),
    },
})