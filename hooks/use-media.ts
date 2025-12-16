import React, { useRef, useState } from 'react';
import { ImageAttachment } from '../types';
import { processFileList } from '../lib/file-utils';

export const useMedia = (multiple: boolean = false) => {
  const [media, setMedia] = useState<ImageAttachment[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    try {
      const newAttachments = await processFileList(e.target.files);
      if (multiple) {
        setMedia(prev => [...prev, ...newAttachments]);
      } else {
        setMedia(newAttachments.slice(0, 1)); // Only take first if not multiple
      }
    } catch (error) {
      console.error("Error processing files", error);
    }
  };

  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  const clearMedia = () => setMedia([]);
  
  const removeMedia = (index: number) => {
    setMedia(prev => prev.filter((_, i) => i !== index));
  };

  return {
    media,
    setMedia, // Exposed for external setting if needed
    fileInputRef,
    handleFileChange,
    triggerUpload,
    clearMedia,
    removeMedia,
    primaryImage: media[0] || null
  };
};