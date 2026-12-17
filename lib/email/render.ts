// Pure helpers: {{placeholders}} and address lists.

export type Values = Record<string, string>;

const EMAIL = /^[^\s@,;<>"()]+@[^\s@,;<>"()]+\.[^\s@,;<>"()]+$/;

export const isEmail = (value: string) => value.length <= 254 && EMAIL.test(value);

export function parseAddresses(list: string): string[] {
  return [...new Set(list.split(/[,;\n]/).map((a) => a.trim()).filter(isEmail))];
}

export const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const PLACEHOLDER = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

const label = (key: string) => key.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());

function detailsTable(values: Values): string {
  const rows = Object.entries(values)
    .filter(([, value]) => value)
    .map(
      ([key, value]) =>
        `<tr><th align="left" valign="top" style="padding:4px 12px 4px 0">${escapeHtml(label(key))}</th>` +
        `<td style="padding:4px 0;white-space:pre-wrap">${escapeHtml(value)}</td></tr>`
    );
  return `<table style="border-collapse:collapse">${rows.join('')}</table>`;
}

export function renderHtml(template: string, values: Values): string {
  return template.replace(PLACEHOLDER, (_, key) =>
    key === 'details_table' ? detailsTable(values) : escapeHtml(values[key] ?? '')
  );
}

export function renderText(template: string, values: Values): string {
  return template.replace(PLACEHOLDER, (_, key) => values[key] ?? '').replace(/[\r\n]+/g, ' ').trim();
}

// The acknowledgement goes to whatever address was typed into a public form,
// so it must not carry the sender's own text: only a short, plain first name.
export function acknowledgementValues(values: Values): Values {
  const name = (values.first_name ?? '').trim();
  const plain = name.length <= 60 && /^[\p{L}\p{M}' -]+(\. ?[\p{L}\p{M}' -]+)*\.?$/u.test(name) && !/\.\p{L}{2,}/u.test(name);
  return { first_name: plain ? name : 'Sir/Madam' };
}
