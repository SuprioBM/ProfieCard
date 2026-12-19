import { profile, projects } from '../profile';

export const dynamic = 'force-static';

function escapeText(value) {
  return value.replace(/\\/g, '\\\\').replace(/\r\n?|\n/g, '\\n').replace(/[,;]/g, '\\$&');
}

// RFC 6350 folds at 75 UTF-8 octets, including the continuation space.
function fold(line) {
  const encoder = new TextEncoder();
  let size = 0;
  let result = '';
  for (const character of line) {
    const length = encoder.encode(character).length;
    if (size + length > 75) {
      result += '\r\n ';
      size = 1;
    }
    result += character;
    size += length;
  }
  return result;
}

export function GET() {
  const notes = [
    profile.bio,
    'Remote worldwide',
    profile.degree + ', ' + profile.university,
    ...projects.map(project => project.name + ' — ' + project.description + ' ' + project.href),
    'GitHub ' + profile.github,
    'LinkedIn ' + profile.linkedin,
  ];
  // Preserve the published full name without guessing a family-name split.
  const lines = [
    'BEGIN:VCARD',
    'VERSION:4.0',
    'FN:' + escapeText(profile.name),
    'TITLE:' + escapeText(profile.role),
    'EMAIL;TYPE=work:work@supriobiswas.me',
    'TEL;VALUE=uri:tel:+8801812222020',
    'ADR:;;;Dhaka;;;Bangladesh',
    'URL;PREF=1:' + profile.portfolio,
    'URL:' + profile.github,
    'URL:' + profile.linkedin,
    'NOTE:' + escapeText(notes.join('\n')),
    'END:VCARD',
  ];
  return new Response(lines.map(fold).join('\r\n') + '\r\n', {
    headers: {
      'Content-Type': 'text/vcard; charset=utf-8',
      'Content-Disposition': 'attachment; filename="Suprio-Biswas-Mugdha.vcf"',
    },
  });
}
