import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { useAuth, useLanguage } from '../contexts';
import { Button, Input, Label, VectorIcon } from '../common';
import { COLORS, hp, TEXT_STYLE, SCREEN } from '../enums';
import { validateEmail, showFlash } from '../helpers';
import { useNavigation } from '@react-navigation/native';

const EmailPromptModal = ({ 
  visible, 
  onClose, 
  titleText = 'Add Your Email', 
  messageText = 'Add your email to switch to email-based login for future sessions.',
  warningText = 'We will send a verification code to confirm your email.'
}) => {
  const { t } = useLanguage();
  const { sendOtp } = useAuth();
  const navigation = useNavigation();
  
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    try {
      if (!email?.trim()) {
        setError(t('enterEmailRequired') || 'Please enter your email');
        return;
      }
      if (!validateEmail(email)) {
        setError(t('enterValidEmail') || 'Please enter a valid email');
        return;
      }

      setError('');
      setLoading(true);
      await sendOtp(email);
      showFlash(t('otpSent') || 'We have sent you a verification code.');
      onClose && onClose();
      navigation.navigate(SCREEN.OTP, { email, isEmailUpdate: true });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (!visible) return null;

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.centeredView}>
        <View style={styles.modalView}>
          <View style={styles.header}>
            <Label style={styles.title}>{titleText}</Label>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <VectorIcon name="close" type="AntDesign" size={hp(2.5)} color={COLORS.black} />
            </TouchableOpacity>
          </View>
          
          <Label style={styles.message}>{messageText}</Label>
          {warningText ? <Label style={styles.warning}>{warningText}</Label> : null}
          
          <Input
            placeholder="Enter your email"
            value={email}
            onChange={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            containerStyle={styles.inputContainer}
          />
          
          {error ? <Label style={styles.errorText}>{error}</Label> : null}
          
          <Button
            text="Submit"
            onPress={handleSubmit}
            isLoading={loading}
            style={styles.submitButton}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 20,
  },
  modalView: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  title: {
    ...TEXT_STYLE.textSemiBold,
    fontSize: hp(2.2),
    color: COLORS.black,
    flex: 1,
  },
  closeButton: {
    padding: 5,
  },
  message: {
    ...TEXT_STYLE.textMedium,
    color: COLORS.darkGrey,
    marginBottom: 10,
  },
  warning: {
    ...TEXT_STYLE.textMedium,
    color: COLORS.orange,
    marginBottom: 20,
    fontStyle: 'italic',
  },
  inputContainer: {
    marginBottom: 15,
  },
  errorText: {
    color: COLORS.red,
    marginBottom: 10,
    ...TEXT_STYLE.textMedium,
  },
  submitButton: {
    marginTop: 10,
  },
});

export default EmailPromptModal;
