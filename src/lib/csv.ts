// Lets Excel show ₹ and Indian languages correctly.
const byteOrderMark = "\uFEFF";

// Spreadsheets run text that starts like this as a formula.
const formulaStart = /^[=+\-@\t\r]/;

export function escapeFormula(text: string) {
  return formulaStart.test(text) ? `'${text}` : text;
}

// So a file from this app reads back the same.
export function unescapeFormula(text: string) {
  return text.startsWith("'") && formulaStart.test(text.slice(1))
    ? text.slice(1)
    : text;
}

export function toCsv(rows: string[][]) {
  const quote = (cell: string) =>
    /[",\r\n]|^\s|\s$/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell;
  return (
    byteOrderMark +
    rows.map((row) => `${row.map(quote).join(",")}\r\n`).join("")
  );
}

// Some banks use semicolons or tabs. The most common one in the first lines wins.
function findSeparator(text: string) {
  const start = text
    .split("\n", 20)
    .join("\n")
    .replace(/"[^"]*"/g, "");
  const count = (separator: string) => start.split(separator).length;
  return [",", ";", "\t"].toSorted((a, b) => count(b) - count(a))[0];
}

// Empty lines are left out. Quoted cells can have separators and line breaks.
export function parseCsv(file: string) {
  const text = file.replace(byteOrderMark, "").replace(/\r\n?/g, "\n");
  const separator = findSeparator(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let isQuoted = false;

  function endCell() {
    row.push(cell.trim());
    cell = "";
  }
  function endRow() {
    endCell();
    if (row.some(Boolean)) rows.push(row);
    row = [];
  }

  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    if (isQuoted) {
      if (character !== '"') cell += character;
      else if (text[index + 1] === '"') {
        cell += '"';
        index++;
      } else isQuoted = false;
    } else if (character === '"' && !cell.trim()) {
      cell = "";
      isQuoted = true;
    } else if (character === separator) endCell();
    else if (character === "\n") endRow();
    else cell += character;
  }
  endRow();
  return rows;
}
