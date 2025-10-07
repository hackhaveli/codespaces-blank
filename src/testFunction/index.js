// import firestore from '@react-native-firebase/firestore';
// import { houseTypeData, vehicleTypeData } from '../dummies';

// /**
//  * Deletes documents from a collection whose houseType
//  * does not match the allowed types in houseTypeData.
//  * @param {string} collectionName - Firestore collection to clean.
//  */
// export const deleteInvalidHouseTypes = async (collectionName) => {
//   try {
//     const allowedTypes = vehicleTypeData.map(item => item.value);

//     const snapshot = await firestore().collection(collectionName).get();

//     if (snapshot.empty) {
//       console.log(`No documents found in ${collectionName}`);
//       return;
//     }

//     console.log(`Found ${snapshot.size} documents, checking houseType values...`);

//     const BATCH_SIZE = 500;
//     let batch = firestore().batch();
//     let processed = 0;
//     let deletedCount = 0;

//     snapshot.forEach((doc, idx) => {
//       const data = doc.data();

//       if (!allowedTypes.includes(data.type)) {
//         batch.delete(doc.ref);
//         deletedCount++;
//         console.log(`Deleting doc ${doc.id}: type '${data.type}' not allowed`);
//       }

//       processed++;

//       // Commit batch every BATCH_SIZE
//       if (processed % BATCH_SIZE === 0) {
//         batch.commit();
//         batch = firestore().batch();
//       }
//     });

//     // Commit any remaining deletions
//     await batch.commit();

//     console.log(`✅ Done! Deleted ${deletedCount} invalid documents.`);
//   } catch (error) {
//     console.error('Error deleting invalid type documents:', error);
//   }
// };
