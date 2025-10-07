import { StyleSheet } from 'react-native'
import React from 'react'
import { Pagination } from 'react-native-snap-carousel-v4'
import { hp,COLORS } from '../enums'

const CarouselDots = ({ dotsLength, activeIndex, activeDotStyle, inActiveDotStyle, activeColor }) => {
    return (
        <Pagination
            activeOpacity={1}
            dotsLength={dotsLength}
            inactiveDotOpacity={1}
            inactiveDotScale={0.6}
            activeDotIndex={activeIndex}
            containerStyle={styles.containerStyle}
            inactiveDotStyle={[styles.inactive_dot, inActiveDotStyle]}
            dotStyle={[styles.active_dot, activeDotStyle, { backgroundColor: activeColor ?? COLORS.primary }]}
        />
    )
}

export default CarouselDots

const styles = StyleSheet.create({
    containerStyle: {
        paddingVertical: hp(1.5),
    },
    active_dot: {
        width: hp(1.2),
        height: hp(1.2),
        borderRadius: hp(0.5),
        marginHorizontal: -10,
    },
    inactive_dot: {
        backgroundColor: COLORS.grey,
    }
});