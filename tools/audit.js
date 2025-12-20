const fs = require('fs');
const path = require('path');

function readText(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

function listJsFiles(jsDir) {
  return fs
    .readdirSync(jsDir)
    .filter((f) => f.toLowerCase().endsWith('.js'))
    .sort();
}

function countOccurrences(haystack, needle) {
  if (!needle) return 0;
  let count = 0;
  let idx = 0;
  while (true) {
    idx = haystack.indexOf(needle, idx);
    if (idx === -1) break;
    count += 1;
    idx += needle.length;
  }
  return count;
}

function stripStringsAndComments(code) {
  let out = '';
  let i = 0;
  let inLineComment = false;
  let inBlockComment = false;
  let inString = null;
  let escape = false;

  while (i < code.length) {
    const c = code[i];
    const n = code[i + 1];

    if (inLineComment) {
      if (c === '\n') {
        inLineComment = false;
        out += '\n';
      } else {
        out += ' ';
      }
      i += 1;
      continue;
    }

    if (inBlockComment) {
      if (c === '*' && n === '/') {
        inBlockComment = false;
        out += '  ';
        i += 2;
        continue;
      }
      out += c === '\n' ? '\n' : ' ';
      i += 1;
      continue;
    }

    if (inString) {
      if (escape) {
        escape = false;
        out += ' ';
        i += 1;
        continue;
      }
      if (c === '\\') {
        escape = true;
        out += ' ';
        i += 1;
        continue;
      }
      if (c === inString) {
        inString = null;
        out += ' ';
        i += 1;
        continue;
      }
      out += c === '\n' ? '\n' : ' ';
      i += 1;
      continue;
    }

    if (c === '/' && n === '/') {
      inLineComment = true;
      out += '  ';
      i += 2;
      continue;
    }

    if (c === '/' && n === '*') {
      inBlockComment = true;
      out += '  ';
      i += 2;
      continue;
    }

    if (c === '\'' || c === '"' || c === '`') {
      inString = c;
      out += ' ';
      i += 1;
      continue;
    }

    out += c;
    i += 1;
  }

  return out;
}

function collectIdsFromHtml(htmlText) {
  const ids = new Set();
  const re = /\bid=\"([^\"]+)\"/g;
  let m;
  while ((m = re.exec(htmlText))) {
    ids.add(m[1]);
  }
  return ids;
}

function collectGetElementByIdArgs(codeText) {
  const ids = new Set();
  const re = /getElementById\((['\"])([^'\"]+)\1\)/g;
  let m;
  while ((m = re.exec(codeText))) {
    ids.add(m[2]);
  }
  return ids;
}

function collectElementsKeysFromApp(appText) {
  const keys = [];
  let inElements = false;
  for (const line of appText.split(/\r?\n/)) {
    if (!inElements) {
      if (line.includes('const elements') && line.includes('{')) {
        inElements = true;
      }
      continue;
    }

    if (line.trim().startsWith('};')) break;

    if (!line.includes('document.getElementById')) continue;

    const idx = line.indexOf(':');
    if (idx < 0) continue;

    const key = line.slice(0, idx).trim();
    if (key) keys.push(key);
  }
  return keys;
}

function collectFunctionDecls(strippedCode) {
  const names = [];
  const re = /\bfunction\s+([A-Za-z0-9_]+)\s*\(/g;
  let m;
  while ((m = re.exec(strippedCode))) {
    names.push(m[1]);
  }
  return names;
}

function countWordOccurrences(allText, word) {
  const re = new RegExp('\\b' + word.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\$&') + '\\b', 'g');
  const ms = allText.match(re);
  return ms ? ms.length : 0;
}

function collectTopLevelVarDecls(strippedCode) {
  const names = [];
  let i = 0;
  let depth = 0;

  function isWs(ch) {
    return ch === ' ' || ch === '\n' || ch === '\r' || ch === '\t';
  }

  function isIdentStart(ch) {
    return /[A-Za-z_$]/.test(ch);
  }

  function isIdent(ch) {
    return /[A-Za-z0-9_$]/.test(ch);
  }

  function readIdent() {
    if (!isIdentStart(strippedCode[i])) return null;
    let s = '';
    while (i < strippedCode.length && isIdent(strippedCode[i])) {
      s += strippedCode[i];
      i += 1;
    }
    return s;
  }

  while (i < strippedCode.length) {
    const c = strippedCode[i];

    if (c === '{') {
      depth += 1;
      i += 1;
      continue;
    }
    if (c === '}') {
      depth = Math.max(0, depth - 1);
      i += 1;
      continue;
    }

    if (depth !== 0) {
      i += 1;
      continue;
    }

    if (isWs(c)) {
      i += 1;
      continue;
    }

    const start = i;
    const tok = readIdent();
    if (tok === 'const' || tok === 'let' || tok === 'var') {
      while (i < strippedCode.length && isWs(strippedCode[i])) i += 1;

      const name = readIdent();
      if (name && name !== '{' && name !== '[') {
        names.push(name);
      }
      continue;
    }

    i = start + 1;
  }

  return names;
}

function main() {
  const root = process.cwd();
  const jsDir = path.join(root, 'js');
  const htmlPath = path.join(root, 'index.html');
  const appPath = path.join(jsDir, 'app.js');

  const htmlText = readText(htmlPath);
  const htmlIds = collectIdsFromHtml(htmlText);

  const jsFiles = listJsFiles(jsDir);
  const jsContents = {};
  for (const f of jsFiles) {
    jsContents[f] = readText(path.join(jsDir, f));
  }

  const allJsText = Object.values(jsContents).join('\n');

  const getElIds = new Set();
  for (const txt of Object.values(jsContents)) {
    for (const id of collectGetElementByIdArgs(txt)) {
      getElIds.add(id);
    }
  }

  const missingHtmlIds = [...getElIds].filter((id) => !htmlIds.has(id)).sort();

  const appText = readText(appPath);
  const elementsKeys = collectElementsKeysFromApp(appText);
  const elementsUsage = elementsKeys
    .map((k) => ({
      key: k,
      count: countOccurrences(allJsText, 'elements.' + k)
    }))
    .sort((a, b) => a.count - b.count || a.key.localeCompare(b.key));

  const strippedByFile = {};
  for (const [file, txt] of Object.entries(jsContents)) {
    strippedByFile[file] = stripStringsAndComments(txt);
  }

  const funcDeclMap = new Map();
  for (const [file, stripped] of Object.entries(strippedByFile)) {
    for (const name of collectFunctionDecls(stripped)) {
      if (!funcDeclMap.has(name)) funcDeclMap.set(name, []);
      funcDeclMap.get(name).push(file);
    }
  }

  const funcNames = [...funcDeclMap.keys()].sort();
  const funcDuplicates = funcNames
    .filter((n) => funcDeclMap.get(n).length > 1)
    .map((n) => ({ name: n, files: funcDeclMap.get(n) }));

  const strippedAll = Object.values(strippedByFile).join('\n');
  const funcRefCounts = funcNames
    .map((n) => ({
      name: n,
      count: countWordOccurrences(strippedAll, n),
      files: funcDeclMap.get(n)
    }))
    .sort((a, b) => a.count - b.count || a.name.localeCompare(b.name));

  const funcOnlyOnce = funcRefCounts.filter((x) => x.count === 1);
  const funcLowRefs = funcRefCounts.filter((x) => x.count >= 2 && x.count <= 3);

  const topLevelDeclMap = new Map();
  for (const [file, stripped] of Object.entries(strippedByFile)) {
    for (const name of collectTopLevelVarDecls(stripped)) {
      if (!topLevelDeclMap.has(name)) topLevelDeclMap.set(name, []);
      topLevelDeclMap.get(name).push(file);
    }
  }

  const topLevelDuplicates = [...topLevelDeclMap.entries()]
    .filter(([, filesArr]) => filesArr.length > 1)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([name, filesArr]) => ({ name, files: filesArr }));

  const report = {
    meta: {
      jsFiles,
      createdAt: new Date().toISOString()
    },
    htmlIdCheck: {
      htmlIdCount: htmlIds.size,
      getElementByIdCount: getElIds.size,
      missingHtmlIds
    },
    elementsCheck: {
      elementsKeyCount: elementsKeys.length,
      unused: elementsUsage.filter((x) => x.count === 0),
      usedOnce: elementsUsage.filter((x) => x.count === 1),
      usageSorted: elementsUsage
    },
    functionCheck: {
      functionDeclCount: funcNames.length,
      duplicates: funcDuplicates,
      onlyOnce: funcOnlyOnce,
      lowRefs: funcLowRefs
    },
    globalRiskCheck: {
      topLevelDeclCount: topLevelDeclMap.size,
      duplicates: topLevelDuplicates
    }
  };

  const args = new Set(process.argv.slice(2));
  if (args.has('--json')) {
    process.stdout.write(JSON.stringify(report, null, 2));
    return;
  }

  function printList(title, items, limit = 50) {
    process.stdout.write(title + ' (' + items.length + ')\n');
    if (!items.length) {
      process.stdout.write('(none)\n\n');
      return;
    }
    const shown = items.slice(0, limit);
    for (const x of shown) {
      process.stdout.write(String(x) + '\n');
    }
    if (items.length > shown.length) {
      process.stdout.write('... (+' + (items.length - shown.length) + ')\n');
    }
    process.stdout.write('\n');
  }

  process.stdout.write('== HeartLamp Audit Summary ==\n');
  process.stdout.write('createdAt: ' + report.meta.createdAt + '\n');
  process.stdout.write('jsFiles: ' + report.meta.jsFiles.length + '\n\n');

  process.stdout.write('== HTML / getElementById ==\n');
  process.stdout.write('htmlIdCount: ' + report.htmlIdCheck.htmlIdCount + '\n');
  process.stdout.write('getElementByIdCount: ' + report.htmlIdCheck.getElementByIdCount + '\n\n');
  printList('missingHtmlIds', report.htmlIdCheck.missingHtmlIds);

  process.stdout.write('== elements usage ==\n');
  process.stdout.write('elementsKeyCount: ' + report.elementsCheck.elementsKeyCount + '\n\n');
  printList('elementsUnused (count=0)', report.elementsCheck.unused.map((x) => x.key));
  printList('elementsUsedOnce (count=1)', report.elementsCheck.usedOnce.map((x) => x.key));

  process.stdout.write('== function declarations ==\n');
  process.stdout.write('functionDeclCount: ' + report.functionCheck.functionDeclCount + '\n\n');
  printList(
    'functionNameDuplicates',
    report.functionCheck.duplicates.map((d) => d.name + ' -> ' + d.files.join(', '))
  );
  printList(
    'functionOnlyOnce (strong dead-code candidates)',
    report.functionCheck.onlyOnce.map((x) => x.name + ' [' + x.files.join(', ') + ']')
  );

  process.stdout.write('== global top-level decl duplicates (risk) ==\n');
  process.stdout.write('topLevelDeclCount: ' + report.globalRiskCheck.topLevelDeclCount + '\n\n');
  printList(
    'topLevelDuplicates',
    report.globalRiskCheck.duplicates.map((d) => d.name + ' -> ' + d.files.join(', '))
  );
}

main();
