import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useLanguage } from '../contexts';
import { COLORS, hp, wp } from '../enums';
import VectorIcon from '../common/VectorIcon';

const PriceRangeFilter = ({ onPriceRangeChange, selectedRange }) => {
  const { t } = useLanguage();
  const [modalVisible, setModalVisible] = useState(false);
  const [customMinPrice, setCustomMinPrice] = useState('');
  const [customMaxPrice, setCustomMaxPrice] = useState('');

  const formatter = useMemo(() => {
    try {
      return new Intl.NumberFormat();
    } catch {
      return { format: (value) => Number(value).toLocaleString() };
    }
  }, []);

  const handleClear = () => {
    onPriceRangeChange(null);
    setCustomMinPrice('');
    setCustomMaxPrice('');
    setModalVisible(false);
  };

  const handleCustomRangeApply = () => {
    const min = customMinPrice ? parseInt(customMinPrice, 10) : 0;
    const max = customMaxPrice ? parseInt(customMaxPrice, 10) : Infinity;
    
    if (min >= 0 && (max === Infinity || max >= min)) {
      onPriceRangeChange({
        key: 'custom',
        min,
        max,
      });
      setModalVisible(false);
    }
  };

  const getSelectedLabel = () => {
    if (!selectedRange) return t('priceRange');
    const minLabel = formatter.format(selectedRange.min ?? 0);
    const maxLabel = selectedRange.max === Infinity ? '∞' : formatter.format(selectedRange.max ?? 0);
    return `${minLabel} - ${maxLabel} GNF`;
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.filterButton}
        onPress={() => setModalVisible(true)}
      >
        <VectorIcon name="filter" type="Feather" size={hp(2.3)} color={COLORS.primary} />
        <Text style={[
          styles.filterText,
          !selectedRange && styles.placeholderText
        ]} numberOfLines={1}>
          {getSelectedLabel()}
        </Text>
        <VectorIcon name="chevron-down" type="Feather" size={hp(1.8)} color={COLORS.darkGrey} />
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.keyboardAvoidingView}
          >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('priceFilter')}</Text>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={styles.closeButton}
              >
                <VectorIcon name="x" type="Feather" size={hp(2.5)} color={COLORS.darkGrey} />
              </TouchableOpacity>
            </View>

            <ScrollView 
              style={styles.scrollContainer}
              showsVerticalScrollIndicator={true}
              bounces={false}
              contentContainerStyle={styles.scrollContent}
            >
            <View style={styles.rangeList}>
              <TouchableOpacity
                key="custom-range"
                style={[
                  styles.rangeItem,
                  selectedRange?.key === 'custom' && styles.selectedRangeItem,
                ]}
                onPress={() => setModalVisible(true)}
              >
                <Text
                  style={[
                    styles.rangeText,
                    selectedRange?.key === 'custom' && styles.selectedRangeText,
                  ]}
                >
                  {t('customRange')}
                </Text>
                {selectedRange?.key === 'custom' && (
                  <VectorIcon name="check" type="Feather" size={hp(2)} color={COLORS.primary} />
                )}
              </TouchableOpacity>
            </View>

            {/* Custom Range Input */}
            <View style={styles.customRangeContainer}>
              <Text style={styles.customRangeTitle}>{t('customRange')}</Text>
              <View style={styles.inputRow}>
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>{t('minPrice')}</Text>
                  <TextInput
                    style={styles.input}
                    value={customMinPrice}
                    onChangeText={setCustomMinPrice}
                    placeholder="0"
                    keyboardType="numeric"
                      placeholderTextColor={COLORS.darkGrey}
                  />
                </View>
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>{t('maxPrice')}</Text>
                  <TextInput
                    style={styles.input}
                    value={customMaxPrice}
                    onChangeText={setCustomMaxPrice}
                    placeholder="∞"
                    keyboardType="numeric"
                      placeholderTextColor={COLORS.darkGrey}
                  />
                </View>
              </View>
              <TouchableOpacity
                style={styles.applyButton}
                onPress={handleCustomRangeApply}
              >
                <Text style={styles.applyButtonText}>{t('applyFilter')}</Text>
              </TouchableOpacity>
            </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.clearButton}
                onPress={handleClear}
              >
                <Text style={styles.clearButtonText}>{t('clearFilter')}</Text>
              </TouchableOpacity>
            </View>
          </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    paddingHorizontal: wp(3),
    paddingVertical: hp(1.2),
    borderRadius: hp(1.2),
    height: hp(5),
    gap: wp(2),
  },
  filterText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.black,
    marginLeft: wp(2),
  },
  placeholderText: {
    color: COLORS.darkGrey,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  keyboardAvoidingView: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: hp(2),
    borderTopRightRadius: hp(2),
    maxHeight: hp(75),
    minHeight: hp(45),
  },
  scrollContainer: {
    maxHeight: hp(55),
  },
  scrollContent: {
    paddingBottom: hp(2),
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: wp(5),
    paddingVertical: hp(2),
    borderBottomWidth: 1,
    borderBottomColor: COLORS.light,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.black,
  },
  closeButton: {
    padding: wp(1),
  },
  rangeList: {
    paddingVertical: hp(1),
    flexGrow: 1,
  },
  rangeItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: wp(5),
    paddingVertical: hp(2),
    borderBottomWidth: 1,
    borderBottomColor: COLORS.light,
    minHeight: hp(6),
  },
  selectedRangeItem: {
    backgroundColor: COLORS.primary + '10',
  },
  rangeText: {
    fontSize: 16,
    color: COLORS.black,
  },
  selectedRangeText: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  customRangeContainer: {
    paddingHorizontal: wp(5),
    paddingVertical: hp(2),
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
  },
  customRangeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.black,
    marginBottom: hp(1),
  },
  inputRow: {
    flexDirection: 'row',
    gap: wp(3),
  },
  inputContainer: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 14,
    color: COLORS.darkGrey,
    marginBottom: hp(0.5),
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.light,
    borderRadius: hp(0.8),
    paddingHorizontal: wp(3),
    paddingVertical: hp(1),
    fontSize: 16,
    color: COLORS.black,
  },
  applyButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: hp(1.2),
    borderRadius: hp(0.8),
    marginTop: hp(1.5),
    alignItems: 'center',
  },
  applyButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
  modalFooter: {
    paddingHorizontal: wp(5),
    paddingVertical: hp(2),
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
  },
  clearButton: {
    backgroundColor: COLORS.red,
    paddingVertical: hp(1.2),
    borderRadius: hp(0.8),
    alignItems: 'center',
  },
  clearButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
});

export default PriceRangeFilter;
