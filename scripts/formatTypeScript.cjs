const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");
const check = process.argv.includes("--check");
const ignored = new Set(["node_modules", ".git", ".expo", "dist"]);

function collectFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      return ignored.has(entry.name) ? [] : collectFiles(file);
    }
    return /\.tsx?$/.test(entry.name) ? [file] : [];
  });
}

const files = collectFiles(root);
const contents = new Map(files.map((file) => [file, fs.readFileSync(file, "utf8")]));
const host = {
  getCompilationSettings: () => ({ jsx: ts.JsxEmit.ReactJSX }),
  getScriptFileNames: () => files,
  getScriptVersion: () => "0",
  getScriptSnapshot: (file) => {
    const content = contents.get(file);
    return content === undefined ? undefined : ts.ScriptSnapshot.fromString(content);
  },
  getCurrentDirectory: () => root,
  getDefaultLibFileName: (options) => ts.getDefaultLibFilePath(options),
  fileExists: ts.sys.fileExists,
  readFile: ts.sys.readFile,
  readDirectory: ts.sys.readDirectory,
};
const service = ts.createLanguageService(host);
const settings = {
  ...ts.getDefaultFormatCodeSettings(),
  indentSize: 2,
  tabSize: 2,
  convertTabsToSpaces: true,
  newLineCharacter: "\r\n",
};

let changed = 0;
for (const file of files) {
  const original = contents.get(file);
  let formatted = original;
  const edits = service.getFormattingEditsForDocument(file, settings);
  for (const edit of edits.sort((a, b) => b.span.start - a.span.start)) {
    formatted = formatted.slice(0, edit.span.start) + edit.newText +
      formatted.slice(edit.span.start + edit.span.length);
  }
  formatted = formatted.replace(/\r\n|\r|\n/g, "\n")
    .replace(/[\t ]+$/gm, "").replace(/\n*$/, "\n").replace(/\n/g, "\r\n");
  if (formatted === original) continue;
  changed++;
  if (check) console.error(path.relative(root, file));
  else fs.writeFileSync(file, formatted);
}
service.dispose();
console.log(check
  ? `${files.length} TypeScript files checked; ${changed} need formatting.`
  : `${changed} of ${files.length} TypeScript files formatted (2 spaces, CRLF).`);
if (check && changed) process.exitCode = 1;
