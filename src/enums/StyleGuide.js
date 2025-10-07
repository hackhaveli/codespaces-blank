import { Dimensions, StyleSheet } from 'react-native'
import { widthPercentageToDP as wp, heightPercentageToDP as hp } from 'react-native-responsive-screen'

const ACTIVE_OPACITY = 0.8
const WIDTH = Dimensions.get('window').width
const HEIGHT = Dimensions.get('window').height

const COLORS = {
    primary: "#3596D8",
    // secondary: "#FFFFFF",
    tertiary: "#f2f3f4f3",
    black: "#222222",
    white: "#FFFFFF",
    black_60: 'rgba(0,0,0,0.68)',
    black_2: '#142953',
    blue_2: '#DDE6FF',
    dark_blue: '#0858D1',
    secondary: '#0165FC',
    grey: '#D9D9D9',
    primary: '#3498DB',
    background: '#ffffff',
    darkGrey: '#646464',
    light: '#E6E6E6',
    red: '#FF0000',
    green: '#28A745',         // WhatsApp clicks
    blue: '#1E90FF',          // Phone calls
    orange: '#FD7E14',        // Feedbacks
    cyan: '#17A2B8',          // Cars rented
    teal: '#20C997',          // Houses rented
    success: '#28C76F',       // Sold or rented
    info: '#00CFE8',          // Total cars
    darkBlue: '#0056B3',      // Total houses
    light_Black: 'rgba(0,0,0,0.9)'
}

export const LIGHT_MODE = {
    white: '#ffffff',
    black: '#000000',
    background: '#ffffff',
    text: '#000000',
    input: '#ffffff',
    border: '#646464',
    light: '#E6E6E6',
    light2: '#EDEDED',
    icon: '#000000',

    primary: '#2248CF',
    // darkGrey: '#838383',
    // darkGrey2: '#777E90',
    // darkGrey3: '#4D4D4D',
    // grey: '#A1A1A1',
    // lightGrey: '#EDEDED',
    // lightGrey2: '#CACACA',
    // lightGrey3: '#BDBDBD',

}
export const DARK_MODE = {
    white: '#ffffff',
    black: '#000000',
    background: '#0D0D0D',
    text: '#ffffff',
    input: '#2a2a2a',
    border: '#4D4D4D',
    light: '#646464',
    light2: '#EDEDED',
    icon: '#EDEDED',
    primary: '#2248CF',
}


const FLASH_POSITION = {
    TOP: 'top',
    BOTTOM: 'bottom'
}

const FONT = {
    bold: 'Poppins-Bold',
    medium: 'Poppins-Medium',
    regular: 'Poppins-Regular',
    semiBold: 'Poppins-SemiBold',
    extraBold: 'Poppins-ExtraBold',
}

const TEXT_STYLE = StyleSheet.create({
    titleExtraBold: {
        fontFamily: FONT.extraBold,
        fontSize: 25,
    },
    titleBold: {
        fontFamily: FONT.bold,
        fontSize: 25,
    },
    titleSemiBold: {
        fontFamily: FONT.semiBold,
        fontSize: 20,
    },
    smallTitleBold: {
        fontFamily: FONT.bold,
        fontSize: 17,
    },
    smallTitleSemiBold: {
        fontFamily: FONT.semiBold,
        fontSize: 17,
    },
    smallTitleMedium: {
        fontFamily: FONT.medium,
        fontSize: 22,
    },
    smallTitleRegular: {
        fontFamily: FONT.regular,
        fontSize: 17,
    },
    bigText: {
        fontFamily: FONT.regular,
        fontSize: 15,
    },
    bigTextSemiBold: {
        fontFamily: FONT.semiBold,
        fontSize: 15,
    },
    bigTextMedium: {
        fontFamily: FONT.medium,
        fontSize: 15,
    },
    bigTextBold: {
        fontFamily: FONT.bold,
        fontSize: 15,
    },
    text: {
        fontFamily: FONT.regular,
        fontSize: 13,
    },
    textSemiBold: {
        fontFamily: FONT.semiBold,
        fontSize: 13,
    },
    textMedium: {
        fontFamily: FONT.medium,
        fontSize: 13,
    },
    textBold: {
        fontFamily: FONT.bold,
        fontSize: 13,
    },
    smallText: {
        fontFamily: FONT.regular,
        fontSize: 11,
    },
    smallTextSemiBold: {
        fontFamily: FONT.semiBold,
        fontSize: 11,
    },
    smallTextMedium: {
        fontFamily: FONT.medium,
        fontSize: 11,
    },
    smallTextBold: {
        fontFamily: FONT.bold,
        fontSize: 11,
    },
    textSmall: {
        fontFamily: FONT.regular,
        fontSize: 12,
    },
    textSmallBold: {
        fontFamily: FONT.bold,
        fontSize: 12,
    },
    textExtraSmallBold: {
        fontFamily: FONT.bold,
        fontSize: 10,
    },
    mediumTextBold: {
        fontFamily: FONT.bold,
        fontSize: 14,
    },
})

const commonStyles = StyleSheet.create({
    horizontalView: {
        alignItems: 'center',
        flexDirection: 'row',
    },
    horizontalView_m05: {
        alignItems: 'center',
        flexDirection: 'row',
        marginVertical: hp(0.5),
    },
    horizontalView_m1: {
        alignItems: 'center',
        flexDirection: 'row',
        marginVertical: hp(1),
    },
    justifyView: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between'
    },
    justifyView_m05: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginVertical: hp(0.5),
    },
    justifyView_m1: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginVertical: hp(1),
    },
    justifyView_m2: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginVertical: hp(2),
    },
    center: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    shadow_5: {
        elevation: 5,
        shadowColor: COLORS.primary,
        shadowOffset: {
            width: 1,
            height: 2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
    },
    shadow_3: {
        elevation: 3,
        shadowColor: COLORS.primary,
        shadowOffset: {
            width: 0,
            height: 1,
        },
        shadowOpacity: 0.22,
        shadowRadius: 2.22,
    },
    shadowDefault: {
        elevation: 5,
        shadowOffset: { height: 5, width: 0 },
        shadowOpacity: 0.3,
        shadowRadius: 10
    },
    shadow_10: {
        elevation: 10,
        shadowColor: COLORS.primary,
        shadowOffset: {
            width: 0,
            height: 5,
        },
        shadowOpacity: 0.34,
        shadowRadius: 6.27,
    },
    shadow_20: {
        elevation: 20,
        shadowColor: COLORS.primary,
        shadowOffset: {
            width: 0,
            height: 10,
        },
        shadowOpacity: 0.51,
        shadowRadius: 13.16,
    },
    noPadding: {
        paddingTop: 0,
        paddingLeft: 0,
        paddingRight: 0,
        paddingBottom: 0,
        paddingStart: 0,
        paddingEnd: 0,
    },
    noMargin: {
        marginTop: 0,
        marginLeft: 0,
        marginRight: 0,
        marginBottom: 0,
        marginStart: 0,
        marginEnd: 0,
    },
})

export { HEIGHT, WIDTH, wp, hp, FONT, ACTIVE_OPACITY, COLORS, FLASH_POSITION, TEXT_STYLE, commonStyles }