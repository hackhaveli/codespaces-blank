import { FlatList, StyleSheet, View } from 'react-native'
import React from 'react'
import { hp } from '../enums'
import HouseSaleDetailView from './HouseSaleDetailView'

const HouseSaleView = ({ data }) => {
    return (
        <View>
            <FlatList
                data={data}
                bounces={false}
                overScrollMode='never'
                style={styles.drawerStyle}
                showsVerticalScrollIndicator={false}
                renderItem={({ item, index }) => (
                    <HouseSaleDetailView
                        index={index}
                        item={item}
                    />
                )}
            />
        </View>
    )
}

export default HouseSaleView

const styles = StyleSheet.create({
    drawerStyle: {
        paddingHorizontal: '5%',
        marginBottom: hp(22),
    }
})
