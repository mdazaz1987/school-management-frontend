import { toJpeg } from '../utils/photo';
import { PdfPage, pdfOfPictures } from '../utils/pdf';
import apiService from './api';
import { uploadFile } from './uploads';

export interface StudentDocument {
  id: string;
  name: string;
  filename: string;
  addedByName?: string;
  createdAt: string;
}

/** A document that is not sent yet: one PDF, or the pictures of its pages. */
export interface NewDocument {
  id: number;
  name: string;
  files: File[];
}

export const isPdf = (file: File) => file.type === 'application/pdf' || /\.pdf$/i.test(file.name);

// Enough to read and print a paper; every backup keeps a copy of these files, so they must stay small
const LONGEST_SIDE = 1800;
const QUALITY = 0.75;

async function asOneFile({ name, files }: NewDocument): Promise<File> {
  const title = `${name}.pdf`;
  if (isPdf(files[0])) return new File([files[0]], title, { type: 'application/pdf' });
  const pages: PdfPage[] = [];
  for (const file of files) {
    const { blob, width, height } = await toJpeg(file, LONGEST_SIDE, QUALITY).catch(() => {
      throw new Error('This picture cannot be opened. Use a JPG or PNG picture, or a PDF.');
    });
    pages.push({ jpeg: new Uint8Array(await new Response(blob).arrayBuffer()), width, height });
  }
  return new File([pdfOfPictures(pages)], title, { type: 'application/pdf' });
}

export const studentDocumentService = {
  list: (studentId: string) => apiService.get<StudentDocument[]>(`/student-documents/${studentId}`),

  async add(studentId: string, document: NewDocument): Promise<StudentDocument> {
    return uploadFile(`/student-documents/${studentId}`, await asOneFile(document), { name: document.name });
  },

  /** Sends one after the other and says which arrived, so that a second try does not send those again. */
  async addAll(studentId: string, documents: NewDocument[], onAdded: (document: NewDocument) => void): Promise<void> {
    for (const document of documents) {
      await this.add(studentId, document);
      onAdded(document);
    }
  },

  file: (studentId: string, id: string) => apiService.blob(`/student-documents/${studentId}/${id}/file`),

  delete: (studentId: string, id: string) => apiService.delete<void>(`/student-documents/${studentId}/${id}`),
};
