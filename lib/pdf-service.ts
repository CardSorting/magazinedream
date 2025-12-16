import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { MagazineArtifact } from '../types';

interface PDFExportOptions {
  title: string;
  elements: NodeListOf<Element>;
}

export const generateMagazinePDF = async ({ title, elements }: PDFExportOptions): Promise<void> => {
  // KDP Spec: 1200x1920px (Portrait)
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'px',
    format: [1200, 1920] 
  });

  for (let i = 0; i < elements.length; i++) {
    const pageElement = elements[i] as HTMLElement;
    
    // Render scale: The DOM element is 600px wide (preview).
    // We need 1200px wide output. Scale = 2.
    const canvas = await html2canvas(pageElement, {
      scale: 2, 
      useCORS: true, 
      logging: false,
      width: 600, 
      height: 960
    });

    const imgData = canvas.toDataURL('image/jpeg', 1.0);
    
    if (i > 0) doc.addPage();
    
    // Add image to PDF filling the 1200x1920 page exactly
    doc.addImage(imgData, 'JPEG', 0, 0, 1200, 1920);
  }

  const safeTitle = title.replace(/\s+/g, '-').toLowerCase() || 'magazine';
  doc.save(`${safeTitle}-issue.pdf`);
};