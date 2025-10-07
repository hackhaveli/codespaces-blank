import { StatusBar, StyleSheet, View } from 'react-native'
import React, { useEffect } from 'react'
import { COLORS } from './src/enums'
import Toast from 'react-native-toast-message'
import RootNavigator from './src/navigation/RootNavigation'
import { NavigationContainer } from '@react-navigation/native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { AppProvider, AuthProvider, LanguageProvider } from './src/contexts'
import { ThemeProvider } from './src/Theme/ThemeContext'

const App = () => {

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.white }}>
      <StatusBar backgroundColor={COLORS.primary} />
      <NavigationContainer
        theme={{
          dark: false,
          colors: {
            primary: COLORS.primary,
            background: COLORS.white,
            card: COLORS.white,
            text: COLORS.black,
            border: COLORS.grey,
            notification: COLORS.primary,
          },
          fonts: {
            regular: {
              fontFamily: 'Poppins-Regular',
              fontWeight: 'normal',
            },
            medium: {
              fontFamily: 'Poppins-Medium',
              fontWeight: '500',
            },
            bold: {
              fontFamily: 'Poppins-Bold',
              fontWeight: 'bold',
            },
            heavy: {
              fontFamily: 'Poppins-ExtraBold',
              fontWeight: '800',
            },
          },
        }}
      >
        <ThemeProvider>
          <LanguageProvider>
            <AuthProvider>
              <AppProvider>
                <GestureHandlerRootView style={{ flex: 1 }}>
                  <RootNavigator />
                </GestureHandlerRootView>
              </AppProvider>
            </AuthProvider>
          </LanguageProvider>
        </ThemeProvider>
      </NavigationContainer>
      <Toast />
    </View>
  )
}

export default App

const styles = StyleSheet.create({})