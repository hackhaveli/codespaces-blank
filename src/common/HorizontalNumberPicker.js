// common/HorizontalNumberPicker.js
import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { COLORS, TEXT_STYLE, hp, wp } from '../enums'

const HorizontalNumberPicker = ({ 
  title, 
  value, 
  onChange, 
  min = 0, 
  max = 999999, 
  step = 1 
}) => {
  const increase = () => {
    if (value < max) onChange(String(Number(value || 0) + step))
  }

  const decrease = () => {
    if (value > min) onChange(String(Number(value || 0) - step))
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.rightContainer}>
        <TouchableOpacity style={styles.btn} onPress={decrease}>
          <Text style={styles.btnText}>-</Text>
        </TouchableOpacity>

        <Text style={styles.value}>{value || 0}</Text>

        <TouchableOpacity style={styles.btn} onPress={increase}>
          <Text style={styles.btnText}>+</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

export default HorizontalNumberPicker

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: hp(1),
  },
  title: {
    ...TEXT_STYLE.bigTextMedium,
    color: COLORS.black,
  },
  rightContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  btn: {
    width: wp(8),
    height: wp(8),
    borderRadius: wp(2),
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: wp(1),
  },
  btnText: {
    color: COLORS.white,
    fontSize: hp(2.2),
    fontWeight: 'bold',
  },
  value: {
    ...TEXT_STYLE.bigTextMedium,
    minWidth: wp(10),
    textAlign: 'center',
    color: COLORS.black,
  },
})
