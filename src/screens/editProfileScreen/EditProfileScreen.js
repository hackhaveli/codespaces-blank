import { StyleSheet, View, TouchableOpacity, Text } from 'react-native'
import React, { useState } from 'react'
import { showFlash } from '../../helpers'
import { COLORS, hp,wp, KEYS, FIREBASE_COLLECTION } from '../../enums'
import { useAuth, useLanguage } from '../../contexts'
import { Button, Input, Layout, Scrollable, VectorIcon } from '../../common'
import AsyncStorage from '@react-native-async-storage/async-storage'
import firestore from '@react-native-firebase/firestore'
import auth from '@react-native-firebase/auth'

const EditProfileScreen = ({ navigation }) => {
    const { t } = useLanguage()
    const { currentUser, updateUser } = useAuth()

    const [loading, setLoading] = useState(false)
    const [name, setName] = useState(currentUser?.name || '')
    const [email, setEmail] = useState(currentUser?.email || '')
    const [currentPassword, setCurrentPassword] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')

    const [showCurrentPass, setShowCurrentPass] = useState(false)
    const [showNewPass, setShowNewPass] = useState(false)
    const [showConfirmPass, setShowConfirmPass] = useState(false)

    const handleUpdateProfile = async () => {
        if (!name?.trim()) {
            showFlash(t('nameRequired'), 'error');
            return;
        }
        if (!email?.trim()) {
            showFlash(t('emailRequired'), 'error');
            return;
        }
        if (newPassword && newPassword !== confirmPassword) {
            showFlash(t('passwordsDoNotMatch'), 'error');
            return;
        }

        setLoading(true);
        try {
            // First update the user data
            const updatedUser = { ...currentUser, name, email };
            
            // Update user data in context, which will handle Firestore and AsyncStorage
            await updateUser(updatedUser);

            // Handle email update if changed
            if (email !== currentUser.email) {
                try {
                    await auth().currentUser.updateEmail(email);
                } catch (error) {
                    if (error.code === 'auth/requires-recent-login') {
                        showFlash(t('reauthenticationRequired'), 'error');
                        return;
                    }
                    throw error;
                }
            }

            // Handle password update if new password is provided
            if (newPassword) {
                try {
                    const credential = auth.EmailAuthProvider.credential(
                        currentUser.email,
                        currentPassword
                    );
                    await auth().currentUser.reauthenticateWithCredential(credential);
                    await auth().currentUser.updatePassword(newPassword);
                } catch (error) {
                    console.error('Password update error:', error);
                    showFlash(t('incorrectCurrentPassword'), 'error');
                    return;
                }
            }

            showFlash(t('profileUpdateSuccess'), 'success');
            navigation.goBack();
        } catch (error) {
            console.error('EditProfile error:', error);
            const errorMessage = error.code === 'auth/wrong-password' 
                ? t('incorrectCurrentPassword') 
                : error.message || t('somethingWentWrong');
            showFlash(errorMessage, 'error');
        } finally {
            setLoading(false);
        }
    }

    return (
        <Layout style={styles.container}>
            <View style={styles.container}>
                <Scrollable hasInput>

                    {/* Image Box */}
                    <View style={styles.imageBox}>
                        <VectorIcon name="user" type="AntDesign" size={hp(10)} color={COLORS.gray} />
                        <TouchableOpacity style={styles.cameraIcon}>
                            <VectorIcon name="camera" type="Feather" size={hp(2.5)} color={COLORS.white} />
                        </TouchableOpacity>
                    </View>

                    {/* Name below Image Box */}
                    <Text style={styles.imageName}>{name || t('enterYourName')}</Text>

                    {/* Name Input */}
                    <Input
                        value={name}
                        onChange={setName}
                        placeholder={t('enterYourName')}
                        style={{ borderWidth: 0, marginBottom: hp(2) }} // add margin
                        inputStyle={styles.input}
                    />

                    {/* Email Input */}
                    <Input
                        value={email}
                        onChange={setEmail}
                        placeholder={t('enterYourEmail')}
                        style={{ borderWidth: 0, marginBottom: hp(2) }} // add margin
                        inputStyle={styles.input}
                        keyboardType="email-address"
                        autoCapitalize="none"
                    />

                    {/* Current Password */}
                    <View style={styles.inputContainer}>
                        <Input
                            value={currentPassword}
                            onChange={setCurrentPassword}
                            placeholder={t('enterCurrentPassword')}
                            style={{ flex: 1, borderWidth: 0, marginBottom: hp(2) }} // add margin
                            inputStyle={styles.input}
                            secureTextEntry={!showCurrentPass}
                        />
                        <TouchableOpacity
                            style={styles.eyeIcon}
                            onPress={() => setShowCurrentPass(!showCurrentPass)}
                        >
                            <VectorIcon
                                name={showCurrentPass ? 'eye' : 'eyeo'}
                                type='AntDesign'
                                size={hp(2.8)}
                                color={COLORS.gray}
                            />
                        </TouchableOpacity>
                    </View>

                    {/* New Password */}
                    <View style={styles.inputContainer}>
                        <Input
                            value={newPassword}
                            onChange={setNewPassword}
                            placeholder={t('enterNewPassword')}
                            style={{ flex: 1, borderWidth: 0, marginBottom: hp(2) }} // add margin
                            inputStyle={styles.input}
                            secureTextEntry={!showNewPass}
                        />
                        <TouchableOpacity
                            style={styles.eyeIcon}
                            onPress={() => setShowNewPass(!showNewPass)}
                        >
                            <VectorIcon
                                name={showNewPass ? 'eye' : 'eyeo'}
                                type='AntDesign'
                                size={hp(2.8)}
                                color={COLORS.gray}
                            />
                        </TouchableOpacity>
                    </View>

                    {/* Confirm Password */}
                    <View style={styles.inputContainer}>
                        <Input
                            value={confirmPassword}
                            onChange={setConfirmPassword}
                            placeholder={t('confirmPasswords')}
                            style={{ flex: 1, borderWidth: 0, marginBottom: hp(2) }} // add margin
                            inputStyle={styles.input}
                            secureTextEntry={!showConfirmPass}
                        />
                        <TouchableOpacity
                            style={styles.eyeIcon}
                            onPress={() => setShowConfirmPass(!showConfirmPass)}
                        >
                            <VectorIcon
                                name={showConfirmPass ? 'eye' : 'eyeo'}
                                type='AntDesign'
                                size={hp(2.8)}
                                color={COLORS.gray}
                            />
                        </TouchableOpacity>
                    </View>

                    <Button
                        text={t('save')}
                        isLoading={loading}
                        onPress={handleUpdateProfile}
                        style={styles.buttonStyle}
                    />
                </Scrollable>
            </View>
        </Layout>
    )
}

export default EditProfileScreen

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
        paddingHorizontal: '5%',
    },
    buttonStyle: {
        marginVertical: hp(3),
        height:hp(6),
        width:wp(50),
        alignSelf:'center'
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: hp(2),
        position: 'relative',
    },
    input: {
        flex: 1,
        minHeight: hp(5),
        paddingVertical: hp(1),
        paddingHorizontal: 14,
        borderRadius: hp(8),
        backgroundColor: COLORS.white,
        borderWidth: 1,
        borderColor: '#B0B0B0', // only gray border
        fontSize: 14,
        color: COLORS.black,
    },
    eyeIcon: {
        position: 'absolute',
        right: 12,
        padding: 10,
    },
    imageBox: {
        height: hp(15),
        width: hp(15),
        borderRadius: hp(15) / 2,
        backgroundColor: COLORS.lightGray,
        justifyContent: 'center',
        alignItems: 'center',
        alignSelf: 'center',
        marginVertical: hp(2),
        borderColor:'gray',
        borderWidth:1,
        
    },
    cameraIcon: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: COLORS.primary,
        borderRadius: hp(3),
        padding: 6,
    },
    imageName: {
        textAlign: 'center',
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.primary,
        marginBottom: hp(2),
    },
})
