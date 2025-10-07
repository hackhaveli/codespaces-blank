import React, { createContext, useContext, useEffect, useCallback, useState } from 'react'
import i18n from 'i18next'
import { KEYS } from '../enums'
import { en, es, fr } from '../languages'
import { emptyFunction } from '../helpers'
import { initReactI18next, useTranslation } from 'react-i18next'
import AsyncStorage from '@react-native-async-storage/async-storage'

const resources = {
    en: { translation: en },
    es: { translation: es },
    fr: { translation: fr },
}

i18n
    .use(initReactI18next)
    .init({
        resources,
        lng: 'en',
        fallbackLng: 'en',
        interpolation: {
            escapeValue: false,
        },
    })

const LanguageContext = createContext({
    t: (text) => { },
    changeLanguage: emptyFunction,
    currentLanguage: 'fr',
})

export const useLanguage = () => useContext(LanguageContext)

export const LanguageProvider = ({ children }) => {
    const { t, i18n } = useTranslation()
    const [currentLanguage, setCurrentLanguage] = useState(i18n?.language)

    useEffect(() => {
        getSavedLanguage()
    }, [])

    const getSavedLanguage = useCallback(async () => {
        const savedLanguage = await AsyncStorage.getItem(KEYS.LANGUAGE)
        if (savedLanguage) {
            setCurrentLanguage(savedLanguage)
            i18n.changeLanguage(savedLanguage)
        }
    }, [])

    const changeLanguage = async (lng) => {
        setCurrentLanguage(lng)
        i18n.changeLanguage(lng)
        await AsyncStorage.setItem(KEYS.LANGUAGE, lng)
    }

    return (
        <LanguageContext.Provider value={{
            t,
            changeLanguage,
            currentLanguage,
        }}>
            {children}
        </LanguageContext.Provider>
    )
} 
