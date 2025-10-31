export const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        // The result is a data URL like "data:image/png;base64,iVBORw0KGgo..."
        // We need to strip the prefix to get just the base64 data.
        if (typeof reader.result !== 'string') {
            return reject(new Error('File could not be read as a string.'));
        }
        const base64String = reader.result.split(',')[1];
        resolve(base64String);
      };
      reader.onerror = (error) => reject(error);
    });
  };
  