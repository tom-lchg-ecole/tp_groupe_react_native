import { apiClient } from './client';
import type { GarmentPhoto } from './types';

type Envelope<T> = { data: T };
type UploadMimeType = 'image/jpeg' | 'image/png' | 'image/webp';
type PresignedUpload = { objectKey: string; uploadUrl: string; expiresIn: number };

const supportedMimeTypes: UploadMimeType[] = ['image/jpeg', 'image/png', 'image/webp'];

function uploadMimeType(blob: Blob): UploadMimeType {
  const mimeType = blob.type.toLocaleLowerCase();
  if (!supportedMimeTypes.includes(mimeType as UploadMimeType)) {
    throw new Error('Le format de la photo doit être JPEG, PNG ou WebP.');
  }
  return mimeType as UploadMimeType;
}

/** Uploads a local Expo URI through the API presign/confirm sequence. */
export async function uploadGarmentPhoto(garmentId: string, uri: string): Promise<GarmentPhoto> {
  const localResponse = await fetch(uri);
  if (!localResponse.ok) throw new Error('Impossible de lire la photo sélectionnée.');
  const blob = await localResponse.blob();
  const mimeType = uploadMimeType(blob);
  const sizeBytes = blob.size;

  const presign = await apiClient.request<Envelope<PresignedUpload>>(`/garments/${garmentId}/photos/presign`, {
    method: 'POST',
    body: { mimeType, sizeBytes },
  });
  await apiClient.requestPresigned<void>(presign.data.uploadUrl, {
    method: 'PUT',
    headers: { 'content-type': mimeType },
    body: blob,
  });
  const confirmation = await apiClient.request<Envelope<GarmentPhoto>>(`/garments/${garmentId}/photos/confirm`, {
    method: 'POST',
    body: { mimeType, sizeBytes, objectKey: presign.data.objectKey },
  });
  return confirmation.data;
}
