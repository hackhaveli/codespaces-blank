  import React from "react";
  import { FlatList, View, Text, RefreshControl, StyleSheet } from "react-native";
  import ItemCard from "../common/ItemCard";
  import { COLORS, hp, wp } from "../enums";

  const SearchResults = ({ t, searchText, data, refreshing, onRefresh, onPress }) => {
    const statusMessage = !searchText?.trim()
      ? t("startTyping")
      : data.length > 0
      ? `${data.length} ${t("itemsFound")}`
      : t("noResults");

    return (
      <View style={{ flex: 1 }}>
        {/* Status bar */}
        <View style={styles.statusBar}>
          <Text style={styles.statusText}>{statusMessage}</Text>
        </View>

        <FlatList
          data={data}
          keyExtractor={(item, index) => item?.id ?? index.toString()}
          renderItem={({ item, index }) => (
            <ItemCard
              item={item}
              index={index}
              onPress={() => onPress(item)}
              showImageSlider={false}
            />
          )}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          showsVerticalScrollIndicator={false}
        />
      </View>
    );
  };

  export default React.memo(SearchResults);

  const styles = StyleSheet.create({
    statusBar: {
      paddingVertical: hp(1),
      alignItems: "center",
      justifyContent: "center",
      borderBottomWidth: 0.5,
      borderColor: COLORS.darkGrey,
    },
    statusText: { fontSize: 14, fontWeight: "500", color: COLORS.black },
    list: { padding: wp(4), rowGap: hp(1.5) },
  });
