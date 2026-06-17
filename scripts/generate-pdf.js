const fs = require('fs');
const path = require('path');

const pages = [
  {
    title: '小星星 - 吉他谱',
    subtitle: '简单版 C大调',
    lines: [
      '1 1 5 5 6 6 5 -',
      '4 4 3 3 2 2 1 -',
      '5 5 4 4 3 3 2 -',
      '5 5 4 4 3 3 2 -',
      '1 1 5 5 6 6 5 -',
      '4 4 3 3 2 2 1 -',
    ],
  },
  {
    title: '第二页 - 练习提示',
    subtitle: '',
    lines: [
      '1. Use metronome for steady rhythm',
      '2. Clear notes, proper finger placement',
      '3. Start slow, gradually speed up',
      '4. Practice 15-20 minutes daily',
      '5. Proper hand posture important',
      '6. Ask teacher when confused',
    ],
  },
];

let objects = [];

const numPages = pages.length;
const contentStartIdx = 3;
const font1Idx = contentStartIdx + numPages;
const font2Idx = font1Idx + 1;
const totalObjects = font2Idx + 1;

for (let i = 0; i < numPages; i++) {
  const page = pages[i];
  let content = 'BT\n';
  content += '/F1 24 Tf\n';
  content += '72 720 Td\n';
  content += `(${page.title}) Tj\n`;
  content += '0 -36 Td\n';
  content += '/F2 14 Tf\n';
  if (page.subtitle) {
    content += `(${page.subtitle}) Tj\n`;
    content += '0 -50 Td\n';
  } else {
    content += '0 -20 Td\n';
  }
  content += '/F2 13 Tf\n';
  page.lines.forEach((line) => {
    content += `(${line}) Tj\n`;
    content += '0 -28 Td\n';
  });
  content += 'ET\n';

  const contentLen = Buffer.byteLength(content, 'latin1');
  const contentObj = `<< /Length ${contentLen} >>\nstream\n${content}endstream`;
  const pageObj = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${
    contentStartIdx + i
  } 0 R /Resources << /Font << /F1 ${font1Idx} 0 R /F2 ${font2Idx} 0 R >> >> >>`;

  objects[contentStartIdx + i - 1] = pageObj;
  objects[font1Idx - 1 + i] = contentObj;
}

objects[0] = '<< /Type /Catalog /Pages 2 0 R >>';

const kids = pages.map((_, i) => `${3 + i} 0 R`).join(' ');
objects[1] = `<< /Type /Pages /Kids [${kids}] /Count ${numPages} >>`;

objects[font1Idx - 1] =
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>';
objects[font2Idx - 1] =
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';

let pdf = '%PDF-1.4\n';
let currentOffset = 9;
const offsets = [];

for (let i = 0; i < totalObjects; i++) {
  offsets.push(currentOffset);
  const objStr = `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  pdf += objStr;
  currentOffset += Buffer.byteLength(objStr, 'latin1');
}

const xrefOffset = currentOffset;
let xref = `xref\n0 ${totalObjects + 1}\n`;
xref += '0000000000 65535 f \n';
for (let i = 0; i < totalObjects; i++) {
  xref += `${offsets[i].toString().padStart(10, '0')} 00000 n \n`;
}

const trailer = `trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

pdf += xref + trailer;

const outputPath = path.join(
  __dirname,
  '..',
  'public',
  'uploads',
  'pdf',
  'sample-sheet-music.pdf'
);
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, pdf, 'latin1');
console.log(`PDF created: ${Buffer.byteLength(pdf, 'latin1')} bytes`);
console.log(`Output: ${outputPath}`);
