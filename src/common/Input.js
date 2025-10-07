import { TextInput, View, ViewStyle, TextStyle, StyleSheet } from 'react-native';
import React, { useState } from 'react';
import { KEYBOARD_TYPE, COLORS, hp, wp, commonStyles, TEXT_STYLE } from '../enums';
import { SVG } from '../assets/svgs';
import Label from './Label';
import { isIOS } from '../helpers';

const Input = (props) => {
  const {
    hideTitle = false,
    editable = true,
    placeholder = '',
    value,
    style,
    title,
    onChange,
    onChangeText,
    multiline,
    titleStyle,
    isPassword = false,
    inputStyle,
    color = COLORS.darkGrey,
    leftIcon,
    rightIcon,
    keyboard = KEYBOARD_TYPE.DEFAULT,
    cursorColor = COLORS.primary,
  } = props;

  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(isPassword);

  const PasswordIcon = showPassword ? SVG.EyeClosed : SVG.Eye;

  return (
    <>
      {title && !hideTitle && (
        <View style={[styles.labelContainer, titleStyle]}>
          <Label style={styles.label}>{title}</Label>
        </View>
      )}
      <View
        style={[
          styles.container,
          isFocused && styles.focusedInput,
          style,
          !editable && { borderColor: COLORS.grey }
        ]}
      >
        {leftIcon && (
          <View style={styles.icon}>
            {leftIcon}
          </View>
        )}
        <TextInput
          editable={editable}
          value={value}
          blurOnSubmit={false}
          multiline={multiline}
          keyboardType={keyboard}
          placeholder={placeholder}
          cursorColor={cursorColor}
          placeholderTextColor={color}
          secureTextEntry={isPassword && showPassword}
          onChangeText={onChangeText || onChange}
          style={[styles.input, multiline && { textAlignVertical: 'top' }, inputStyle, !editable && { color: COLORS.darkGrey }]
          }
          onFocus={(e) => {
            setIsFocused(true);
            if (props?.onFocus) props.onFocus(e); // also call parent handler if passed
          }}
          onBlur={(e) => {
            setIsFocused(false);
            if (props?.onBlur) props.onBlur(e); // also call parent handler if passed
          }}
        />
        <View style={styles.icon}>
          {isPassword ? (
            <PasswordIcon
              height={hp(2.5)}
              width={hp(2.5)}
              onPress={() => setShowPassword((prev) => !prev)}
            />
          ) : (
            rightIcon
          )}
        </View>
      </View>
    </>
  );
};

export default Input;

const styles = StyleSheet.create({
  container: {
    height: hp(6.5),
    borderRadius: hp(1.2),
    paddingHorizontal: '4%',
    ...commonStyles.horizontalView,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.lightGrey,
    marginBottom: hp(0.2),
    marginTop: hp(0.7),
  },
  input: {
    height: '100%',
    flex: 1,
    ...TEXT_STYLE.text,
    paddingBottom: -3,
    paddingTop: isIOS() ? -hp(0.7) : hp(0.3),
    color: COLORS.black,
    justifyContent: 'center',
  },
  icon: {
    marginRight: wp(1),
  },
  labelContainer: {
    ...commonStyles.horizontalView,
    marginTop: hp(0.8),
  },
  label: {
    ...TEXT_STYLE.bigTextMedium,
    fontSize: 13,
    color: COLORS.black,
  },
  focusedInput: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
  },
});
