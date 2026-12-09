'use strict';
// Throwaway spike 4647-2-drop. Main-world page: records what a drop or the
// directory input gives the page, and what the bridge resolves.
window.__results = [];

function fileInfo(f) {
  return { name: f.name, size: f.size, type: f.type };
}

document.addEventListener('dragenter', (e) => e.preventDefault());
document.addEventListener('dragover', (e) => {
  e.preventDefault();
  if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
});
document.addEventListener('drop', (e) => {
  e.preventDefault();
  const dt = e.dataTransfer;
  const items = [];
  if (dt && dt.items) {
    for (const it of Array.from(dt.items)) {
      const en = it.webkitGetAsEntry ? it.webkitGetAsEntry() : null;
      items.push({
        kind: it.kind,
        type: it.type,
        entry: en
          ? {
              isDirectory: en.isDirectory,
              isFile: en.isFile,
              name: en.name,
              fullPath: en.fullPath,
            }
          : null,
      });
    }
  }
  const files = dt ? Array.from(dt.files) : [];
  const bridge = window.vs.resolve(files);
  window.__results.push({
    via: 'drop',
    types: dt ? Array.from(dt.types) : [],
    items,
    files: files.map(fileInfo),
    bridge,
  });
});

document.getElementById('dir').addEventListener('change', (e) => {
  const files = Array.from(e.target.files);
  const bridge = window.vs.resolve(files);
  window.__results.push({
    via: 'input',
    files: files.map((f) => ({
      ...fileInfo(f),
      webkitRelativePath: f.webkitRelativePath,
    })),
    bridge,
  });
});

window.__newFile = () => {
  const f = new File(['synthetic'], 'synthetic.txt', { type: 'text/plain' });
  const bridge = window.vs.resolve([f]);
  window.__results.push({ via: 'new-file', files: [fileInfo(f)], bridge });
  return bridge;
};
