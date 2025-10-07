import { View, StyleSheet } from 'react-native'
import * as ui from '../screens'
import { isIOS } from '../helpers'
import { If, Label } from '../common'
import { bottomIcons } from '../dummies'
import { useApp, useLanguage } from '../contexts'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { COLORS, commonStyles, hp, SCREEN, TEXT_STYLE, wp } from '../enums'
import React from 'react'

const BottomNavigation = () => {
    const Tab = createBottomTabNavigator()
    const { hasUnreadMessages } = useApp()
    const { t } = useLanguage()

    const renderIcon = React.useCallback(
        (routeName) => ({ focused }) => {
            const item = bottomIcons[routeName]
            const showDot = item?.title === 'messages' && hasUnreadMessages

            return (
                <View style={[styles.tabContainer, item.title && { marginTop: hp(6) }]}>
                    <View>
                        {focused ? item?.activeIcon : item?.iconName}
                        {showDot && <View style={styles.redDot} />}
                    </View>
                    {item?.title && (
                        <Label style={[styles.text, focused ? styles.blueText : styles.redText]}>
                            {t(item.title)}
                        </Label>
                    )}
                </View>
            )
        },
        [hasUnreadMessages, t]
    )

    return (
        <Tab.Navigator
            lazy={false} // Preload all tabs upfront
            detachInactiveScreens={false} // Keep inactive tabs mounted
            screenOptions={({ route }) => ({
                headerShown: false,
                // animation: "fade",
                tabBarHideOnKeyboard: true,
                sceneStyle: { backgroundColor: COLORS.white },
                tabBarShowLabel: false,
                tabBarItemStyle: {
                    paddingRight: 0,
                    paddingLeft: 0,
                },
                tabBarStyle: {
                    height: isIOS() ? hp(11) : hp(9),
                    backgroundColor: COLORS.white,
                    borderTopWidth: 0,
                    paddingHorizontal: '1%',
                    paddingBottom: isIOS() ? hp(2) : hp(0),
                },
                tabBarIcon: renderIcon(route.name),
            })}
        >
            <Tab.Screen name={SCREEN.HOME} component={ui.HomeScreen} />
            <Tab.Screen name={SCREEN.CHAT} component={ui.ChatScreen} />
            <Tab.Screen name={SCREEN.ADD_PRODUCT} component={ui.AddProductScreen} />
            <Tab.Screen name={SCREEN.RESERVATIONS} component={ui.ReservationsScreen} />
            <Tab.Screen name={SCREEN.SETTING} component={ui.SettingScreen} />
        </Tab.Navigator>
    )
}

export default React.memo(BottomNavigation)

const styles = StyleSheet.create({
    tabContainer: {
        height: '100%',
        width: wp(22),
        // backgroundColor:'red',
        ...commonStyles.center,
    },
    text: {
        ...TEXT_STYLE.textMedium,
        fontSize: 12,
        paddingVertical: hp(0.5),
        textAlign: 'center',
    },
    blueText: {
        color: COLORS.primary,
    },
    redText: {
        color: COLORS.grey,
    },
    redDot: {
        height: hp(0.7),
        width: hp(0.7),
        borderRadius: hp(0.7),
        backgroundColor: COLORS.red,
        position: 'absolute',
        top: 0,
        right: 0,
    },
})
