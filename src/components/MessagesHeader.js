import { StatusBar, StyleSheet, View } from 'react-native'
import React from 'react'
import { IMAGES } from '../assets/images'
import { useNavigation } from '@react-navigation/native'
import { VectorIcon, Image, Label, Pressable } from '../common'
import { hp, COLORS, commonStyles, wp, TEXT_STYLE } from '../enums'
import OptimizedImage from './OptimizedImage'

const MessagesHeader = ({ data }) => {
    const { goBack } = useNavigation()

    return (
        <View style={styles.header}>

            <StatusBar backgroundColor={COLORS.white} barStyle={'dark-content'} />

            <Pressable style={styles.backButton} onPress={() => goBack()}>
                <VectorIcon name='chevron-back' type='Ionicons' color={COLORS.black_2} />
            </Pressable>
            <View style={styles.headerData}>
                <OptimizedImage
                    imageData={data?.profileImage || IMAGES.DUMMMY}
                    style={styles.profileImage}
                />

                <Label variant='h5b' style={styles.title} numberOfLines={1}>{data?.name}</Label>
            </View>
        </View>
    )
}

export default MessagesHeader

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: '4%',
        paddingVertical: hp(1.2),
        borderBottomWidth: 1,
        borderBottomColor: COLORS.light,
    },
    backButton: { marginRight: wp(3) },
    headerData: {
        flex: 1,
        ...commonStyles.horizontalView,
    },
    profileImage: {
        height: hp(6),
        width: hp(6),
        marginRight: wp(3),
        borderRadius: hp(6),
        backgroundColor: COLORS.light,
    },
    title: {
        ...TEXT_STYLE.bigTextSemiBold,
        flex: 1, color: COLORS.black_2,
    },
})