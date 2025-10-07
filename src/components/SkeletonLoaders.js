import React from "react";
import { View } from "react-native";
import SkeletonPlaceholder from "react-native-skeleton-placeholder";
import { hp } from "../enums"; // adjust import

const SkeletonLoader = ({ type = "card", count = 1 }) => {
  const renderSkeleton = () => {
    if (type === "header") {
      return (
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: hp(1.5),
          }}
        >
          <View style={{ width: "50%", height: hp(2.5), borderRadius: 6 }} />
          <View style={{ width: "20%", height: hp(2.5), borderRadius: 6 }} />
        </View>
      );
    }

    if (type === "card") {
      return (
        <View style={{ marginBottom: hp(2), borderRadius: 12, overflow: "hidden" }}>
          <View style={{ height: hp(20), borderRadius: 12 }} />
          <View style={{ marginTop: 10, width: "70%", height: hp(2), borderRadius: 6 }} />
          <View style={{ marginTop: 6, width: "50%", height: hp(2), borderRadius: 6 }} />
        </View>
      );
    }

    if (type === "listItem") {
      return (
        <View style={{ flexDirection: "row", alignItems: "center", marginBottom: hp(1.5) }}>
          <View style={{ width: hp(6), height: hp(6), borderRadius: hp(3) }} />
          <View style={{ marginLeft: 10, flex: 1 }}>
            <View style={{ width: "70%", height: hp(2), borderRadius: 6, marginBottom: 6 }} />
            <View style={{ width: "40%", height: hp(2), borderRadius: 6 }} />
          </View>
        </View>
      );
    }
  };

  return (
    <SkeletonPlaceholder
      speed={1200}
      backgroundColor="#E9ECEF"
      highlightColor="#F8F9FA"
      borderRadius={10}
    >
      {Array.from({ length: count }).map((_, index) => (
        <View key={index} style={{ marginTop: hp(1) }}>
          {renderSkeleton()}
        </View>
      ))}
    </SkeletonPlaceholder>
  );
};

export default SkeletonLoader;
