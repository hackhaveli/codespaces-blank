
import React from 'react';
import { View } from 'react-native';
import SkeletonPlaceholder from 'react-native-skeleton-placeholder';

export const HomeSkeleton = ({len=2, activeTab = 0 }) => {
  return (
    <SkeletonPlaceholder
      speed={1000}
      highlightColor="#dcdcdc"
      backgroundColor="#c0c0c0"
      borderRadius={10}
    >
      {[...Array(len)].map((_, i) => (
        <View
          key={i}
          style={{
            flexDirection: 'row',
            marginBottom: 20,
            paddingHorizontal: '5%',
            alignItems: 'center',
          }}
        >
          {/* Image block */}
          <View
            style={{
              width: 100,
              height: 100,
              borderRadius: 10,
              backgroundColor: 'rgba(192,192,192,0.8)',
            }}
          />

          {/* Text block */}
          <View style={{ marginLeft: 12, flex: 1 }}>
            <View
              style={{
                width: '80%',
                height: 20,
                marginBottom: 6,
                backgroundColor: 'rgba(192,192,192,0.8)',
              }}
            />
            <View
              style={{
                width: '60%',
                height: 20,
                backgroundColor: 'rgba(192,192,192,0.8)',
              }}
            />
            {activeTab === 1 && (
              <View
                style={{
                  width: '40%',
                  height: 20,
                  marginTop: 6,
                  backgroundColor: 'rgba(192,192,192,0.8)',
                }}
              />
            )}
          </View>
        </View>
      ))}
    </SkeletonPlaceholder>
  );
};

