import { FlatList, StyleSheet, View } from 'react-native'
import React from 'react'
import { hp } from '../enums'
import HouseRentDetailView from './HouseRentDetailView'

const HouseRentView = ({ data }) => {
    return (
        <View>
            <FlatList
                data={data}
                bounces={false}
                overScrollMode='never'
                style={styles.drawerStyle}
                showsVerticalScrollIndicator={false}
                renderItem={({ item, index }) => (
                    <HouseRentDetailView
                        index={index}
                        item={item}
                    />
                )}
            />
        </View>
    )
}

export default HouseRentView

const styles = StyleSheet.create({
    drawerStyle: {
        paddingHorizontal: '5%',
        marginBottom: hp(22)
    }
})