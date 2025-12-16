import { ImageAttachment } from '../types';

export const cleanBase64 = (base64: string): string => {
  return base64.replace(/^data:image\/\w+;base64,/, "");
};

export const readFileAsAttachment = (file: File): Promise<ImageAttachment> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve({
          file,
          previewUrl: reader.result,
          base64: reader.result,
          mimeType: file.type,
        });
      } else {
        reject(new Error('Failed to read file'));
      }
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const processFileList = async (fileList: FileList | null): Promise<ImageAttachment[]> => {
  if (!fileList || fileList.length === 0) return [];
  
  const files = Array.from(fileList);
  return Promise.all(files.map(readFileAsAttachment));
};