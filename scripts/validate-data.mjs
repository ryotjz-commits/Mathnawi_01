import fs from 'node:fs';
import path from 'node:path';

const dataDir = path.resolve('src/data');
const manifestPath = path.join(dataDir, 'library.json');
const errors = [];

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    errors.push(`${path.relative(process.cwd(), file)}: ${error.message}`);
    return null;
  }
}

const manifest = readJson(manifestPath);
if (!manifest || !Array.isArray(manifest.books)) {
  errors.push('src/data/library.json harus memiliki properti "books" berupa array.');
} else {
  const ids = new Set();
  for (const [bookIndex, book] of manifest.books.entries()) {
    if (!book || typeof book.id !== 'string' || !book.id.trim()) {
      errors.push(`books[${bookIndex}] tidak memiliki id yang valid.`);
    } else if (ids.has(book.id)) {
      errors.push(`ID buku duplikat: ${book.id}`);
    } else ids.add(book.id);

    if (!Array.isArray(book.sections) || book.sections.length === 0) {
      errors.push(`Buku ${book?.id || bookIndex} tidak memiliki sections.`);
      continue;
    }

    for (const [sectionIndex, section] of book.sections.entries()) {
      if (!section || typeof section.id !== 'string' || !section.id.trim()) {
        errors.push(`Buku ${book.id}: sections[${sectionIndex}] tidak memiliki id valid.`);
      } else if (ids.has(section.id)) {
        errors.push(`ID buku/subbab duplikat: ${section.id}`);
      } else ids.add(section.id);

      if (typeof section?.file !== 'string' || !section.file.trim()) {
        errors.push(`Subbab ${section?.id || sectionIndex} tidak memiliki nama file.`);
        continue;
      }
      const target = path.resolve(dataDir, section.file);
      if (!target.startsWith(`${dataDir}${path.sep}`) || !fs.existsSync(target) || !fs.statSync(target).isFile()) {
        errors.push(`File subbab tidak ditemukan atau tidak valid: ${section.file}`);
        continue;
      }
      const content = readJson(target);
      if (!(Array.isArray(content) || (content && Array.isArray(content.chapters)))) {
        errors.push(`${section.file}: format harus berupa array bait atau objek dengan chapters.`);
      }
    }
  }
}

for (const entry of fs.readdirSync(dataDir, { withFileTypes: true })) {
  if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
  readJson(path.join(dataDir, entry.name));
}

if (errors.length) {
  console.error('Validasi data gagal:');
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log('Validasi data berhasil: seluruh JSON valid dan semua file subbab pada manifest tersedia.');
}
