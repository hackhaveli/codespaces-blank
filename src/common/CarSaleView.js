import { FlatList, StyleSheet, View } from 'react-native'
import React from 'react'
import { hp } from '../enums'
import CarSaleDataView from './CarSaleDataView'

const CarSaleView = ({ data }) => {
    return (
        <View>
            <FlatList
                overScrollMode='never'
                style={styles.drawerStyle}
                showsVerticalScrollIndicator={false}
                bounces={false}
                data={data}
                renderItem={({ item, index }) => (
                    <CarSaleDataView
                        index={index}
                        item={item}
                    />
                )}
            />
        </View>
    )
}

export default CarSaleView

const styles = StyleSheet.create({
    drawerStyle: {
        paddingHorizontal: '5%',
        marginBottom: hp(22)
    }
})