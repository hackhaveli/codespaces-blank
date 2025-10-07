import { FlatList, StyleSheet, View } from 'react-native'
import React from 'react'
import { hp } from '../enums'
import CarDataView from './CarDataView'

const CarRentView = ({ data }) => {
    return (
        <View>
            <FlatList
                data={data}
                bounces={false}
                overScrollMode='never'
                style={styles.drawerStyle}
                showsVerticalScrollIndicator={false}
                renderItem={({ item, index }) => (
                    <CarDataView
                        index={index}
                        item={item}
                    />
                )}
            />
        </View>
    )
}

export default CarRentView

const styles = StyleSheet.create({
    drawerStyle: {
        paddingHorizontal: '5%',
        marginBottom: hp(22)
    }
})
