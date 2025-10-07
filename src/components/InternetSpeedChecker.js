import NetInfo from '@react-native-community/netinfo';

const checkNetworkSpeed = async () => {
  const state = await NetInfo.fetch();
  const isSlow =
    state.details.downlink < 1 || // less than 1 Mbps
    state.type === 'cellular' && state.details.cellularGeneration === '2g';

  return isSlow;
};

export default checkNetworkSpeed;