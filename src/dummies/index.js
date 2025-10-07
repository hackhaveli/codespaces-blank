import { VectorIcon } from '../common'
import { IMAGES } from '../assets/images'
import { COLORS, hp, SCREEN } from '../enums'

export const onBoardingData = [
    {
        title: 'rentOrBuy',
        description: 'helpYouFind',
        image: IMAGES.slider_1,
    },
    {
        title: 'buyingNewHouse',
        description: 'haveLargeListing',
        image: IMAGES.slider_2,
    },
    {
        title: 'sellRentHouse',
        description: 'doYouHaveIssue',
        image: IMAGES.slider_3,
    },
]

export const fuelData = [
    { label: 'gasoline', value: 'gasoline', },
    { label: 'diesel', value: 'diesel', },
]

export const airConditioner = [
    { label: 'yes', value: 'yes', },
    { label: 'no', value: 'no', },
]

export const carRentSaleData = [
    { label: 'rent', value: 'rent', },
    { label: 'sale', value: 'sale', },
]

export const houseTypeData = [
  { label: 'apartmentsFurnishedRooms', value: 'Apartment/FurnishedRoom' },
  { label: 'FurnishedHouse', value: 'FurnishedHouse' },
//   { label: 'Apartment/UnfurnishedRoom', value: 'Apartment/UnfurnishedRoom' },
//   { label: 'UnfurnishedHouse', value: 'UnfurnishedHouse' },
//   { label: 'Motel', value: 'Motel' },
//   { label: 'Hotel', value: 'Hotel' },
//   { label: 'Office/CommercialSpace', value: 'Office/CommercialSpace' },
//   { label: 'Land', value: 'Land' }
];


export const vehicleTypeData = [
  { label: 'Car', value: 'Car' },
//   { label: 'Motorbike', value: 'Motorbike' },
//   { label: 'Tricycle', value: 'Tricycle' },
//   { label: 'PickupTruck', value: 'PickupTruck' },
//   { label: 'Truck', value: 'Truck' },
//   { label: 'Bus/Minibus', value: 'Bus/Minibus' },
//   { label: 'Tractor', value: 'Tractor' },
//   { label: 'ConstructionVehicle', value: 'ConstructionVehicle' },
//   { label: 'Trailer', value: 'Trailer' },
//   { label: 'Jetski', value: 'Jetski' },
//   { label: 'Boat', value: 'Boat' },
//   { label: 'Quad/ATV', value: 'Quad/ATV' },
//   { label: 'Bicycle/Scooter', value: 'Bicycle/Scooter' }
];



export const bedroomData = [
    { label: '0', value: '0', },
    { label: '1', value: '1', },
    { label: '2', value: '2', },
    { label: '3', value: '3', },
    { label: '4', value: '4', },
    { label: '5', value: '5', },
    { label: '6', value: '6', },
    { label: '7', value: '7', },
    { label: '8', value: '8', },
    { label: '9', value: '9', },
    { label: '10', value: '10', },
]

export const bottomIcons = {
    [SCREEN.HOME]: { iconName: <VectorIcon size={hp(3)} name='home' type='Entypo' color={COLORS.grey} />, activeIcon: <VectorIcon size={hp(3)} name='home' type='Entypo' color={COLORS.primary} />, title: 'home' },
    [SCREEN.CHAT]: { iconName: <VectorIcon size={hp(3)} name='chatbubble-ellipses-outline' type='Ionicons' color={COLORS.grey} />, activeIcon: <VectorIcon size={hp(3)} name='chatbubble-ellipses-outline' type='Ionicons' color={COLORS.primary} />, title: 'messages' },
    [SCREEN.ADD_PRODUCT]: { iconName: <VectorIcon size={hp(3)} name='add-circle' type='Ionicons' color={COLORS.grey} />, activeIcon: <VectorIcon size={hp(3)} name='add-circle' type='Ionicons' color={COLORS.primary} />, title: 'add' },
    [SCREEN.RESERVATIONS]: { iconName: <VectorIcon size={hp(2.7)} name='calendar-check-o' type='FontAwesome' color={COLORS.grey} />, activeIcon: <VectorIcon size={hp(2.7)} name='calendar-check-o' type='FontAwesome' color={COLORS.primary} />, title: 'reservations' },
    [SCREEN.SETTING]: { iconName: <VectorIcon size={hp(3)} name='torso-female' type='Foundation' color={COLORS.grey} />, activeIcon: <VectorIcon size={hp(3)} name='torso-female' type='Foundation' color={COLORS.primary} />, title: 'profile' },
}

export const transition_DATA = [
    { label: 'manual', value: 'manual', },
    { label: 'automatic', value: 'automatic', },
]

export const rentDurationData = [
    { label: 'day', value: 'day', },
    { label: 'week', value: 'week', },
    { label: 'month', value: 'month', },
    // { label: 'forSale', value: 'forSale', },
]

export const rentDurationDataForHouse = [
    { label: 'day', value: 'day', },
    { label: 'week', value: 'week', },
    { label: 'month', value: 'month', },
]

export const countryLocationData = [
    { label: 'Conakry', value: 'Conakry' },
    { label: 'Nzérékoré', value: 'Nzérékoré' },
    { label: 'Kankan', value: 'Kankan' },
    { label: 'Kindia', value: 'Kindia' },
    { label: 'Labé', value: 'Labé' },
    { label: 'Boké', value: 'Boké' },
    { label: 'Mamou', value: 'Mamou' },
    { label: 'Siguiri', value: 'Siguiri' },
    { label: 'Kissidougou', value: 'Kissidougou' },
    { label: 'Fria', value: 'Fria' },
    { label: 'Macenta', value: 'Macenta' },
    { label: 'Guéckédou', value: 'Guéckédou' },
    { label: 'Coyah', value: 'Coyah' },
    { label: 'Kamsar', value: 'Kamsar' },
    { label: 'Faranah', value: 'Faranah' },
    { label: 'Dabola', value: 'Dabola' },
    { label: 'Pita', value: 'Pita' },
    { label: 'Dalaba', value: 'Dalaba' },
    { label: 'Dinguiraye', value: 'Dinguiraye' },
    { label: 'Dubréka', value: 'Dubréka' },
    { label: 'Forécariah', value: 'Forécariah' },
    { label: 'Télimélé', value: 'Télimélé' },
    { label: 'Beyla', value: 'Beyla' },
    { label: 'Kérouané', value: 'Kérouané' },
    { label: 'Mandiana', value: 'Mandiana' },
    { label: 'Kouroussa', value: 'Kouroussa' },
    { label: 'Koundara', value: 'Koundara' },
    { label: 'Mali', value: 'Mali' },
    { label: 'Lélouma', value: 'Lélouma' },
    { label: 'Lola', value: 'Lola' },
    { label: 'Yomou', value: 'Yomou' },
    { label: 'Gaoual', value: 'Gaoual' },
    { label: 'Tougué', value: 'Tougué' },
    { label: 'Boffa', value: 'Boffa' },
    { label: 'Koubia', value: 'Koubia' },
]

export const filtersData = [
    { key: 'all', value: 'all', },
    { key: 'pending', value: 'pending', },
    { key: 'cancelled', value: 'cancelled', },
    { key: 'confirmed', value: 'confirmed', },
]

export const mockNotifications = [
    {
        id: '1',
        title: 'New Message Received',
        body: 'You have a new message from John Doe.',
        createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(), // 5 minutes ago
    },
    {
        id: '2',
        title: 'Offer Expiring Soon',
        body: 'Your 20% discount on car rentals expires in 2 hours.',
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
    },
    {
        id: '3',
        title: 'New Property Listed',
        body: 'A new house in your area has been listed.',
        createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
    },
    {
        id: '4',
        title: 'Payment Successful',
        body: 'Your transaction of $299.99 was successful.',
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days ago
    },
    {
        id: '5',
        title: 'System Update',
        body: 'We’ve improved your app experience with a new update.',
        createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(), // 1 week ago
    },
]
