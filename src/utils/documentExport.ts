import { jsPDF } from 'jspdf';
import {
  AlignmentType,
  Document,
  HeadingLevel,
  Packer,
  PageBreak,
  Paragraph,
  TextRun,
} from 'docx';
import type { SchoolWorkProject, SeminarProject } from '../shared/types';
import { WORK_FORMAT_TEMPLATES } from './demoData';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function sanitizeFilename(raw: string): string {
  return (
    raw
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50) || 'documento-alfa'
  );
}

/**
 * Gera PDF em formato A4 seguindo padrões simplificados da ABNT
 * (margens 3cm sup/esq, 2cm inf/dir), capa, sumário, seções e referências.
 * 100% determinístico (0 tokens de IA).
 */
export function buildSchoolWorkPdfDocument(work: SchoolWorkProject): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = 210;
  const pageHeight = 297;
  const marginLeft = 30;
  const marginRight = 20;
  const marginTop = 30;
  const marginBottom = 20;
  const usableWidth = pageWidth - marginLeft - marginRight;

  // 1. Capa Escolar / Técnica
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text((work.institution || 'INSTITUIÇÃO DE ENSINO').toUpperCase(), pageWidth / 2, marginTop + 5, {
    align: 'center',
    maxWidth: usableWidth,
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(work.gradeOrCourse || 'Ensino Médio / Técnico', pageWidth / 2, marginTop + 14, {
    align: 'center',
    maxWidth: usableWidth,
  });
  doc.text(work.subject || 'Disciplina', pageWidth / 2, marginTop + 21, {
    align: 'center',
    maxWidth: usableWidth,
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(work.authorName || 'Estudante', pageWidth / 2, 95, {
    align: 'center',
    maxWidth: usableWidth,
  });

  doc.setFontSize(17);
  const titleLines = doc.splitTextToSize((work.title || 'Título do Trabalho').toUpperCase(), usableWidth);
  doc.text(titleLines, pageWidth / 2, 140, { align: 'center' });

  if (work.subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    const subLines = doc.splitTextToSize(work.subtitle, usableWidth);
    doc.text(subLines, pageWidth / 2, 140 + titleLines.length * 8 + 4, { align: 'center' });
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(WORK_FORMAT_TEMPLATES[work.format].label, pageWidth / 2, 220, {
    align: 'center',
    maxWidth: usableWidth,
  });

  doc.setFont('helvetica', 'bold');
  doc.text(work.cityYear || 'Brasil · 2026', pageWidth / 2, pageHeight - marginBottom - 10, {
    align: 'center',
  });

  // 2. Sumário
  doc.addPage();
  let y = marginTop;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('SUMÁRIO', pageWidth / 2, y, { align: 'center' });
  y += 14;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  for (const sec of work.sections) {
    const label = `${sec.number}. ${sec.title}`;
    doc.text(label, marginLeft, y, { maxWidth: usableWidth });
    y += 8;
  }
  doc.text('REFERÊNCIAS', marginLeft, y, { maxWidth: usableWidth });

  // 3. Corpo do Trabalho
  doc.addPage();
  y = marginTop;

  const ensurePageSpace = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - marginBottom) {
      doc.addPage();
      y = marginTop;
    }
  };

  for (const sec of work.sections) {
    ensurePageSpace(20);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(`${sec.number}. ${sec.title.toUpperCase()}`, marginLeft, y, { maxWidth: usableWidth });
    y += 8;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    const bodyText = sec.content?.trim() || '[Seção ainda sem conteúdo redigido]';
    const paragraphs = bodyText.split(/\n+/);
    for (const para of paragraphs) {
      const lines = doc.splitTextToSize(para.trim(), usableWidth);
      for (const line of lines) {
        ensurePageSpace(6);
        doc.text(line, marginLeft, y);
        y += 6;
      }
      y += 3;
    }
    y += 4;
  }

  // 4. Referências
  doc.addPage();
  y = marginTop;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('REFERÊNCIAS', pageWidth / 2, y, { align: 'center' });
  y += 12;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  const refs = work.references.length > 0 ? work.references : ['Nenhuma referência informada.'];
  for (const ref of refs) {
    const refLines = doc.splitTextToSize(ref.trim(), usableWidth);
    for (const line of refLines) {
      ensurePageSpace(6);
      doc.text(line, marginLeft, y);
      y += 6;
    }
    y += 4;
  }

  // Numeração de páginas a partir da página 2
  const totalPages = doc.getNumberOfPages();
  for (let i = 2; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(`${i}`, pageWidth - marginRight, 18, { align: 'right' });
  }

  return doc;
}

export function exportSchoolWorkToPdf(work: SchoolWorkProject): void {
  const doc = buildSchoolWorkPdfDocument(work);
  const blob = doc.output('blob');
  triggerDownload(blob, `${sanitizeFilename(work.title)}.pdf`);
}

/**
 * Gera documento DOCX real e editável no padrão ABNT simplificado (0 tokens de IA).
 */
export function buildSchoolWorkDocxDocument(work: SchoolWorkProject): Document {
  const children: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 120 },
      children: [
        new TextRun({
          text: (work.institution || 'INSTITUIÇÃO DE ENSINO').toUpperCase(),
          bold: true,
          size: 24,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 80 },
      children: [new TextRun({ text: work.gradeOrCourse || 'Ensino Médio / Técnico', size: 22 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 900 },
      children: [new TextRun({ text: work.subject || 'Disciplina', size: 22 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 1200 },
      children: [new TextRun({ text: work.authorName || 'Estudante', bold: true, size: 24 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 160 },
      children: [
        new TextRun({
          text: (work.title || 'TÍTULO DO TRABALHO').toUpperCase(),
          bold: true,
          size: 32,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 1600 },
      children: [new TextRun({ text: work.subtitle || '', size: 24 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 120 },
      children: [new TextRun({ text: WORK_FORMAT_TEMPLATES[work.format].label, size: 22 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({ text: work.cityYear || 'Brasil · 2026', bold: true, size: 22 }),
        new PageBreak(),
      ],
    }),
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      alignment: AlignmentType.CENTER,
      spacing: { after: 240 },
      children: [new TextRun({ text: 'SUMÁRIO', bold: true, size: 28 })],
    }),
    ...work.sections.map(
      (sec) =>
        new Paragraph({
          spacing: { after: 120 },
          children: [new TextRun({ text: `${sec.number}. ${sec.title}`, size: 24 })],
        })
    ),
    new Paragraph({
      spacing: { after: 240 },
      children: [new TextRun({ text: 'REFERÊNCIAS', size: 24 }), new PageBreak()],
    }),
  ];

  for (const sec of work.sections) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 240, after: 140 },
        children: [
          new TextRun({
            text: `${sec.number}. ${sec.title.toUpperCase()}`,
            bold: true,
            size: 26,
          }),
        ],
      })
    );

    const paragraphs = (sec.content?.trim() || '[Seção em desenvolvimento]').split(/\n+/);
    for (const para of paragraphs) {
      children.push(
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          spacing: { after: 160, line: 360 },
          children: [new TextRun({ text: para.trim(), size: 24 })],
        })
      );
    }
  }

  children.push(
    new Paragraph({
      children: [new PageBreak()],
    }),
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      alignment: AlignmentType.CENTER,
      spacing: { after: 240 },
      children: [new TextRun({ text: 'REFERÊNCIAS', bold: true, size: 28 })],
    })
  );

  const refs = work.references.length > 0 ? work.references : ['Nenhuma referência informada.'];
  for (const ref of refs) {
    children.push(
      new Paragraph({
        spacing: { after: 180 },
        children: [new TextRun({ text: ref.trim(), size: 22 })],
      })
    );
  }

  return new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1701, left: 1701, right: 1134, bottom: 1134 },
          },
        },
        children,
      },
    ],
  });
}

export async function exportSchoolWorkToDocx(work: SchoolWorkProject): Promise<void> {
  const docx = buildSchoolWorkDocxDocument(work);
  const blob = await Packer.toBlob(docx);
  triggerDownload(blob, `${sanitizeFilename(work.title)}.docx`);
}

export function exportSeminarToPdf(seminar: SeminarProject): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const margin = 20;
  const usableWidth = 170;
  let y = 24;

  const ensureSpace = (h: number) => {
    if (y + h > 275) {
      doc.addPage();
      y = 22;
    }
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('ROTEIRO DE SEMINÁRIO E ESTRUTURA DE SLIDES', margin, y);
  y += 8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(
    `${seminar.title} · ${seminar.subject} · ${seminar.totalMinutes} min · ${seminar.groupSize} integrante(s)`,
    margin,
    y,
    { maxWidth: usableWidth }
  );
  y += 12;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('1. Roteiro Cronometrado por Integrante', margin, y);
  y += 8;

  for (const turn of seminar.turns) {
    ensureSpace(26);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(`${turn.speaker} (${turn.minutes} min) — ${turn.role}`, margin, y, {
      maxWidth: usableWidth,
    });
    y += 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const speechLines = doc.splitTextToSize(turn.speechScript, usableWidth);
    for (const line of speechLines) {
      ensureSpace(5);
      doc.text(line, margin, y);
      y += 5;
    }
    doc.setFont('helvetica', 'italic');
    const cueLines = doc.splitTextToSize(`Dica de palco: ${turn.keyCue}`, usableWidth);
    for (const line of cueLines) {
      ensureSpace(5);
      doc.text(line, margin, y);
      y += 5;
    }
    y += 4;
  }

  ensureSpace(16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('2. Estrutura dos Slides', margin, y);
  y += 8;

  for (const slide of seminar.slides) {
    ensureSpace(24);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(`Slide ${slide.slideNumber}: ${slide.title}`, margin, y, { maxWidth: usableWidth });
    y += 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    for (const bullet of slide.bullets) {
      const bLines = doc.splitTextToSize(`• ${bullet}`, usableWidth);
      for (const line of bLines) {
        ensureSpace(5);
        doc.text(line, margin + 2, y);
        y += 5;
      }
    }
    doc.setFont('helvetica', 'italic');
    const tipLines = doc.splitTextToSize(`Visual sugerido: ${slide.visualTip}`, usableWidth);
    for (const line of tipLines) {
      ensureSpace(5);
      doc.text(line, margin + 2, y);
      y += 5;
    }
    y += 4;
  }

  const blob = doc.output('blob');
  triggerDownload(blob, `seminario-${sanitizeFilename(seminar.title)}.pdf`);
}
