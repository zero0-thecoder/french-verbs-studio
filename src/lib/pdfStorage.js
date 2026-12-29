import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';

export const MAX_PDF_BYTES = 4 * 1024 * 1024; // 4 MB cap
const CHUNK_SIZE = 650000; // Base64 chars per Firestore doc (< 1 MiB limit)

export function formatFileSize(bytes) {
  const num = Number(bytes) || 0;
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(0)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}

export async function validateAndReadPdf(file) {
  if (!file) throw new Error('No file selected.');
  const name = String(file.name || 'document.pdf').trim();
  const isPdfName = name.toLowerCase().endsWith('.pdf');
  const isPdfType = !file.type || file.type === 'application/pdf';
  if (!isPdfName && !isPdfType) {
    throw new Error('Please choose a valid PDF file (.pdf).');
  }
  if (file.size === 0) {
    throw new Error('This PDF file appears to be empty.');
  }
  if (file.size > MAX_PDF_BYTES) {
    throw new Error(`PDF exceeds the ${formatFileSize(MAX_PDF_BYTES)} limit. Please compress it and try again.`);
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const header = String.fromCharCode(
    bytes[0] || 0,
    bytes[1] || 0,
    bytes[2] || 0,
    bytes[3] || 0,
    bytes[4] || 0
  );
  if (header !== '%PDF-') {
    throw new Error('This file does not have a valid PDF header.');
  }

  // Convert ArrayBuffer to base64 safely in chunks (avoids call-stack overflow)
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
  }
  const base64 = btoa(binary);

  return {
    fileName: name.slice(0, 200),
    size: file.size,
    base64,
  };
}

export async function deletePdfChunks(lessonId, kind = null) {
  const chunksCol = collection(db, 'lessonAssets', lessonId, 'chunks');
  const snap = await getDocs(chunksCol);
  const toDelete = snap.docs.filter((d) => (!kind ? true : d.data().kind === kind));
  if (toDelete.length === 0) return;

  const batch = writeBatch(db);
  toDelete.forEach((d) => batch.delete(d.ref));
  await batch.commit();
}

export async function uploadPdfChunks({
  lessonId,
  kind,
  base64,
  accessTier,
  isPublished,
  userId,
}) {
  // Remove any stale chunks of this kind before writing new ones
  await deletePdfChunks(lessonId, kind);

  const chunks = [];
  for (let offset = 0; offset < base64.length; offset += CHUNK_SIZE) {
    chunks.push(base64.slice(offset, offset + CHUNK_SIZE));
  }
  if (chunks.length === 0) {
    throw new Error('PDF data is empty.');
  }
  if (chunks.length > 20) {
    throw new Error('PDF is too large to store. Please upload a file under 4 MB.');
  }

  // Write chunks cleanly in batches (<= 10 per batch to stay well under payload limits)
  for (let start = 0; start < chunks.length; start += 4) {
    const batch = writeBatch(db);
    const slice = chunks.slice(start, start + 4);
    slice.forEach((chunkData, i) => {
      const chunkIndex = start + i;
      const chunkId = `${kind}_${chunkIndex}`;
      batch.set(doc(db, 'lessonAssets', lessonId, 'chunks', chunkId), {
        lessonId,
        kind,
        chunkIndex,
        totalChunks: chunks.length,
        data: chunkData,
        accessTier,
        isPublished,
        updatedBy: userId,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  }

  return chunks.length;
}

export async function syncAssetAccess({ lessonId, accessTier, isPublished, userId }) {
  const chunksCol = collection(db, 'lessonAssets', lessonId, 'chunks');
  const snap = await getDocs(chunksCol);
  if (snap.empty) return;

  const batch = writeBatch(db);
  snap.docs.forEach((d) => {
    const current = d.data();
    if (current.accessTier !== accessTier || current.isPublished !== isPublished) {
      batch.update(d.ref, {
        accessTier,
        isPublished,
        updatedBy: userId,
        updatedAt: serverTimestamp(),
      });
    }
  });
  await batch.commit();
}

export function formatLessonPdfName({ sessionNumber, kind }) {
  const num = Math.max(1, parseInt(sessionNumber, 10) || 1);
  if (kind === 'practice') {
    return `FrancoFlow Session ${num}- Practice Workbook`;
  }
  return `FrancoFlow Session ${num}- Teaching Guide`;
}

export function formatLessonPdfFileName({ sessionNumber, kind }) {
  return `${formatLessonPdfName({ sessionNumber, kind })}.pdf`;
}

export async function loadPdfData({ lessonId, kind, totalChunks }) {
  const count = Math.max(0, Number(totalChunks) || 0);
  if (count === 0) {
    throw new Error('No PDF chunks are attached to this lesson yet.');
  }

  const chunkRefs = Array.from({ length: count }, (_, idx) =>
    doc(db, 'lessonAssets', lessonId, 'chunks', `${kind}_${idx}`)
  );
  const snaps = await Promise.all(chunkRefs.map((ref) => getDoc(ref)));

  const parts = [];
  for (let i = 0; i < snaps.length; i += 1) {
    if (!snaps[i].exists()) {
      throw new Error('Part of this PDF could not be loaded. Please try refreshing.');
    }
    parts.push(snaps[i].data().data || '');
  }

  const fullBase64 = parts.join('');
  const binary = atob(fullBase64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }

  const blob = new Blob([bytes], { type: 'application/pdf' });
  const blobUrl = URL.createObjectURL(blob);
  return { bytes, blobUrl };
}

export async function loadPdfBlobUrl({ lessonId, kind, totalChunks }) {
  const { blobUrl } = await loadPdfData({ lessonId, kind, totalChunks });
  return blobUrl;
}
