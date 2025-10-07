import { ActivityIndicator, Text, View } from 'react-native';
import { COLORS, WIDTH } from '../enums';

const LoaderOverlay = () => {
  return (
    <View style={{
      flex: 1,
      position: 'absolute',
      top: 0,
      height: '100%',
      width: WIDTH,
      backgroundColor: 'rgba(0, 0, 0, 0.4)',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 999
    }}>
      <View style={{
        padding: 20,
        justifyContent: 'center',
        alignItems: "center",
        gap: 10,
        borderRadius: 20,
        backgroundColor: 'white',
        shadowColor: '#000',
        shadowOpacity: 0.3,
        shadowOffset: { width: 0, height: 4 },
        shadowRadius: 8,
        elevation: 10
      }}>
        <ActivityIndicator size="large" color={COLORS.primary || '#3B82F6'} />
        <Text style={{ textAlign: 'center', color: COLORS?.primary, fontWeight: '600', }}>Loading..</Text>
      </View>
    </View>
  );
};

export default LoaderOverlay;
