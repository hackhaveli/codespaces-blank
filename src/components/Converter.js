const convertToBase64 = async (fileUri) => {
    try {
        const response = await fetch(fileUri);
        const blob = await response.blob();

        return await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result.split(',')[1]); // get base64 without prefix
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    } catch (error) {
        console.error('convertToBase64 error:', error);
        throw error;
    }
};

export default convertToBase64;