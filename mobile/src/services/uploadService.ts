import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import { apiRequest } from './apiClient';

interface CloudinarySignature {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
}

export async function pickAndUploadImage(
  folder: 'avatars' | 'gym-logos',
): Promise<string | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    throw new Error('Media library permission is required to pick an image.');
  }

  const picked = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
  });

  if (picked.canceled || !picked.assets[0]) {
    return null;
  }

  const asset = picked.assets[0];
  const sig = await apiRequest<CloudinarySignature>('/uploads/signature', {
    method: 'POST',
    body: { folder },
  });

  const form = new FormData();
  const fileName = asset.fileName ?? `${folder}-${Date.now()}.jpg`;

  if (Platform.OS === 'web') {
    if (asset.file) {
      form.append('file', asset.file);
    } else {
      const response = await fetch(asset.uri);
      const blob = await response.blob();
      form.append('file', blob, fileName);
    }
  } else {
    form.append('file', {
      uri: asset.uri,
      type: asset.mimeType ?? 'image/jpeg',
      name: fileName,
    } as unknown as Blob);
  }
  form.append('api_key', sig.apiKey);
  form.append('timestamp', String(sig.timestamp));
  form.append('folder', sig.folder);
  form.append('signature', sig.signature);

  const uploadRes = await fetch(
    `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`,
    {
      method: 'POST',
      body: form,
    },
  );

  const data = (await uploadRes.json().catch(() => ({}))) as {
    secure_url?: string;
    error?: { message?: string };
  };

  if (!uploadRes.ok || !data.secure_url) {
    throw new Error(data.error?.message ?? 'Cloudinary image upload failed.');
  }

  return data.secure_url;
}

