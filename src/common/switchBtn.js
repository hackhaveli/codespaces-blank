import React from 'react'
import ToggleSwitch from 'toggle-switch-react-native'
import { COLORS } from '../enums'

const SwitchBtn = ({ isSwitchOn, onToggle }) => {
  return (
    <ToggleSwitch
      isOn={isSwitchOn}
      size={'small'}
      offColor={COLORS.grey}
      onColor={COLORS.primary}
      onToggle={isOn => onToggle(isOn)}
      thumbOnStyle={{ backgroundColor: COLORS.white }}
      thumbOffStyle={{ backgroundColor: COLORS.white }}
    />
  )
}

export default SwitchBtn
