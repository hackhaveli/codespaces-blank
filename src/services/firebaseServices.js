// [UNCHANGED IMPORTS]
import { getApp } from '@react-native-firebase/app';
import firestore, {
  doc,
  getDoc,
  setDoc,
  getDocs,
  query,
  collection,
  where,
  orderBy,
  limit,
  startAfter,
  deleteDoc,
  serverTimestamp
} from '@react-native-firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from '@react-native-firebase/storage';
import { STORAGE, ROUTES, IMAGE_UPLOAD_URL } from '../enums/AppEnums';
import convertToBase64 from '../components/Converter';
import ImageResizer from 'react-native-image-resizer';

const app = getApp();
const db = firestore();
const storage = getStorage(app);

// Save/Update document
export async function saveData(collectionPath, docId, jsonObject, merge = true) {
  try {
    await setDoc(doc(db, collectionPath, docId), jsonObject, { merge });
    return true;
  } catch (error) {
    console.error('Error writing document: ', error);
    throw error;
  }
}

// Add new document
export const addDocument = async (collectionPath, jsonObject) => {
  try {
    const docRef = doc(collection(db, collectionPath));
    const formattedData = {
      ...jsonObject,
      documentId: docRef.id,
      createdAt: serverTimestamp(),
    };
    await setDoc(docRef, formattedData, { merge: true });
    return docRef;
  } catch (error) {
    console.error('Error creating document: ', error);
    throw error;
  }
};

// Simple where query
// Note: this utility already exists below; keep only one definition

async function uploadFile(localUri, storageRef) {
  try {
    if (!localUri) throw new Error('Invalid local URI');
    const uploadUri = localUri.startsWith('file://') ? localUri : `file://${localUri}`;
    await storageRef.putFile(uploadUri);
    return await storageRef.getDownloadURL();
  } catch (error) {
    console.error(`uploadFile failed for ${storageRef.fullPath}:`, error);
    throw error;
  }
}

export const uploadImage = async (localUri, folder = 'images') => {
  if (!localUri) throw new Error('uploadImage requires a valid localUri');

  try {
    const highQuality = await ImageResizer.createResizedImage(localUri, 1280, 1280, 'JPEG', 50);
    const lowQuality = await ImageResizer.createResizedImage(localUri, 100, 100, 'JPEG', 30);

    const getFilename = (uri) => {
      if (!uri) throw new Error('Invalid URI for filename extraction');
      return uri.substring(uri.lastIndexOf('/') + 1);
    };

    const highQualityFilename = getFilename(highQuality.uri);
    const lowQualityFilename = getFilename(lowQuality.uri).replace(/\.(\w+)$/, '_low.$1');

    const highQualityRef = getStorage().ref(`${folder}/${highQualityFilename}`);
    const lowQualityRef = getStorage().ref(`${folder}/${lowQualityFilename}`);

    const [fullUrl, lowResUrl] = await Promise.all([
      uploadFile(highQuality.uri, highQualityRef),
      uploadFile(lowQuality.uri, lowQualityRef),
    ]);

    return { fullUrl, lowResUrl };
  } catch (error) {
    console.error('uploadImage error:', error);
    throw error;
  }
};

// Get single document
export const getDocumentData = async (collectionPath, docId) => {
  if (!collectionPath || !docId) {
    console.error('Invalid Firestore path params', { collectionPath, docId });
    return null;
  }

  try {
    const docRef = doc(db, collectionPath, docId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists) {
      const data = { id: docSnap.id, ...docSnap.data() };
      return data;
    } else {
      console.warn(`Document not found at ${collectionPath}/${docId}`);
      return null;
    }
  } catch (error) {
    if (error?.code === 'firestore/unavailable') {
      console.warn('Firestore temporarily unavailable, retrying...', { collectionPath, docId });
      await new Promise(resolve => setTimeout(resolve, 500));
      try {
        const docRef = doc(db, collectionPath, docId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = { id: docSnap.id, ...docSnap.data() };
          return data;
        }
        return null;
      } catch (retryError) {
        console.error('Retry also failed for getDocumentData:', retryError);
        return null;
      }
    }

    console.error('Error fetching document:', error, 'Collection:', collectionPath, 'DocId:', docId);
    return null;
  }
};

// Get all documents
export const getCollectionData = async (collectionPath) => {
  try {
    const snap = await getDocs(collection(db, collectionPath));
    return snap.docs.map(doc => ({ ...doc.data(), doc_id: doc.id }));
  } catch (error) {
    console.error(error);
    return [];
  }
};

// Get documents with order
export const getCollectionDataWithOrder = async (collectionPath) => {
  try {
    const q = query(collection(db, collectionPath), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ ...doc.data(), doc_id: doc.id }));
  } catch (error) {
    console.error(error);
    return [];
  }
};

// Where condition
export const getCollectionDataWhere = async (collectionPath, key, value, op = '==') => {
  try {
    const q = query(collection(db, collectionPath), where(key, op, value));
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ ...doc.data(), doc_id: doc.id || '' }));
  } catch (error) {
    console.error(error);
    return [];
  }
};

// Where + OrderBy
export const getCollectionDataWhereByOrder = async (collectionPath, key, value, op = '==') => {
  try {
    const q = query(
      collection(db, collectionPath),
      where(key, op, value),
      orderBy('createdAt', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ ...doc.data(), doc_id: doc.id || '' }));
  } catch (error) {
    console.error(error);
    return [];
  }
};

// Double where
export const getCollectionDataDoubleWhere = async (
  collectionPath,
  key1,
  val1,
  key2,
  val2,
  op1 = '==',
  op2 = '=='
) => {
  try {
    const q = query(
      collection(db, collectionPath),
      where(key1, op1, val1),
      where(key2, op2, val2)
    );
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ ...doc.data(), doc_id: doc.id || '' }));
  } catch (error) {
    console.error(error);
    return [];
  }
};

// Delete document
export const Delete = async (collectionPath, docId) => {
  try {
    await deleteDoc(doc(db, collectionPath, docId));
  } catch (error) {
    console.error(error);
    throw error;
  }
};

// ✅ Pagination with inequality + order fix
export const paginateFirestoreCollection = async ({
  collectionPath,
  whereField = null,
  whereValue = null,
  extraWheres = [],
  orderByField = null,
  pageSize = 10,
  lastDoc = null,
}) => {
  try {
    const constraints = [];

    // Main where
    if (whereField && whereValue !== null && whereValue !== undefined) {
      constraints.push(where(whereField, '==', whereValue));
    }

    // Extra where conditions
    let inequalityField = null;
    if (Array.isArray(extraWheres) && extraWheres.length > 0) {
      extraWheres.forEach(w => {
        if (w?.field && w?.value !== undefined && w?.value !== null) {
          constraints.push(where(w.field, w.op || '==', w.value));
          if (['<', '<=', '>', '>='].includes(w.op)) {
            inequalityField = w.field;
          }
        }
      });
    }

    // Order handling
    if (inequalityField) {
      constraints.push(orderBy(inequalityField, 'desc'));
      if (orderByField && orderByField !== inequalityField) {
        constraints.push(orderBy(orderByField, 'desc'));
      }
    } else if (orderByField) {
      constraints.push(orderBy(orderByField, 'desc'));
    }

    // Pagination
    if (lastDoc) {
      constraints.push(startAfter(lastDoc));
    }

    // Limit
    constraints.push(limit(pageSize));

    const q = query(collection(db, collectionPath), ...constraints);
    const snap = await getDocs(q);

    const data = snap.docs.map(doc => ({
      id: doc.id || '',
      ...(doc.data() ?? {}),
    }));

    const lastVisible = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : lastDoc;

    return {
      data,
      lastVisible,
      isEnd: snap.docs.length < pageSize,
    };
  } catch (error) {
    console.error('Pagination error:', error);
    return { data: [], lastVisible: lastDoc, isEnd: true };
  }
};
