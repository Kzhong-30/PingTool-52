import fs from 'fs';

const apiRoutes = [
  'src/app/api/auth/login/route.ts',
  'src/app/api/auth/register/route.ts',
  'src/app/api/auth/logout/route.ts',
  'src/app/api/assignments/[id]/route.ts',
  'src/app/api/forum/posts/route.ts',
  'src/app/api/forum/posts/[id]/route.ts',
  'src/app/api/forum/posts/[id]/comments/route.ts',
  'src/app/api/forum/comments/[id]/route.ts',
  'src/app/api/teacher/courses/route.ts',
  'src/app/api/teacher/courses/[id]/route.ts',
  'src/app/api/teacher/lessons/route.ts',
  'src/app/api/teacher/lessons/[id]/route.ts',
  'src/app/api/teacher/assignments/route.ts',
  'src/app/api/teacher/assignments/[id]/route.ts',
  'src/app/api/teacher/submissions/route.ts',
  'src/app/api/teacher/submissions/[id]/grade/route.ts',
];

const pages = [
  'src/app/teacher/submissions/page.tsx',
  'src/app/sheet-music/upload/page.tsx',
  'src/app/courses/page.tsx',
  'src/app/forum/page.tsx',
  'src/app/sheet-music/page.tsx',
  'src/app/teacher/courses/page.tsx',
  'src/app/assignments/page.tsx',
];

const dynamicExport = "export const dynamic = 'force-dynamic';";

function fixDuplicateDynamic(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n');
  const newLines = [];
  let foundDynamic = false;
  
  for (const line of lines) {
    if (line.trim() === dynamicExport) {
      if (!foundDynamic) {
        newLines.push(line);
        foundDynamic = true;
      }
    } else {
      newLines.push(line);
    }
  }
  
  const newContent = newLines.join('\n');
  if (newContent !== content) {
    fs.writeFileSync(filePath, newContent);
    console.log(`Fixed duplicate in: ${filePath}`);
  }
}

function addDynamicToApiRoute(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  
  if (content.includes(dynamicExport)) {
    console.log(`Already has dynamic: ${filePath}`);
    return;
  }
  
  const lines = content.split('\n');
  const importEndIndex = lines.findIndex((line, i) => {
    const isImport = line.startsWith('import ');
    const nextLine = lines[i + 1];
    return isImport && nextLine && !nextLine.startsWith('import ') && nextLine.trim() !== '';
  });
  
  if (importEndIndex !== -1) {
    lines.splice(importEndIndex + 1, 0, '', dynamicExport, '');
  } else {
    const firstNonEmpty = lines.findIndex(line => line.trim() !== '');
    if (firstNonEmpty !== -1) {
      lines.splice(firstNonEmpty, 0, dynamicExport, '');
    }
  }
  
  fs.writeFileSync(filePath, lines.join('\n'));
  console.log(`Added dynamic to API route: ${filePath}`);
}

function addDynamicToPage(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  
  if (content.includes(dynamicExport)) {
    console.log(`Already has dynamic: ${filePath}`);
    return;
  }
  
  const lines = content.split('\n');
  let insertIndex = 0;
  
  if (lines[0]?.trim() === "'use client'") {
    insertIndex = 1;
    while (insertIndex < lines.length && lines[insertIndex].trim() === '') {
      insertIndex++;
    }
  } else {
    while (insertIndex < lines.length && lines[insertIndex].trim() === '') {
      insertIndex++;
    }
  }
  
  const importEndIndex = lines.findIndex((line, i) => {
    const isImport = line.startsWith('import ');
    const nextLine = lines[i + 1];
    return isImport && nextLine && !nextLine.startsWith('import ') && nextLine.trim() !== '';
  });
  
  if (importEndIndex !== -1) {
    insertIndex = importEndIndex + 1;
  }
  
  lines.splice(insertIndex, 0, '', dynamicExport, '');
  fs.writeFileSync(filePath, lines.join('\n'));
  console.log(`Added dynamic to page: ${filePath}`);
}

console.log('=== Fixing API routes ===');
fixDuplicateDynamic('src/app/api/auth/me/route.ts');
for (const route of apiRoutes) {
  addDynamicToApiRoute(route);
}

console.log('\n=== Fixing pages ===');
for (const page of pages) {
  addDynamicToPage(page);
}

console.log('\n=== Done! ===');
