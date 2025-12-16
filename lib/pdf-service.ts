import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

interface PDFExportOptions {
  title: string;
  elements: NodeListOf<Element>;
}

export const generateMagazinePDF = async ({ title, elements }: PDFExportOptions): Promise<void> => {
  // Comic Standard Spec: approx 6.625 x 10.25 (scaled for simplicity to similar ratio)
  // Using same high-res scaling logic
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'px',
    format: [1200, 1800] 
  });

  for (let i = 0; i < elements.length; i++) {
    const pageElement = elements[i] as HTMLElement;
    
    // The DOM element is 600px wide (preview).
    // Scale up for print quality
    const canvas = await html2canvas(pageElement, {
      scale: 2, 
      useCORS: true, 
      logging: false,
      width: 600, 
      height: 900
    });

    const imgData = canvas.toDataURL('image/jpeg', 1.0);
    
    if (i > 0) doc.addPage();
    
    doc.addImage(imgData, 'JPEG', 0, 0, 1200, 1800);
  }

  const safeTitle = title.replace(/\s+/g, '-').toLowerCase() || 'comic';
  doc.save(`${safeTitle}.pdf`);
};