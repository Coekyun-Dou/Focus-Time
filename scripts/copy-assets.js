const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const srcDir = path.join(root, 'src');
const distDir = path.join(root, 'dist');

const htmlFiles = [];

const manifestSrc = path.join(root, 'manifest.json');
const manifestDist = path.join(distDir, 'manifest.json');
if (fs.existsSync(manifestSrc)) {
  fs.mkdirSync(distDir, { recursive: true });
  const manifest = JSON.parse(fs.readFileSync(manifestSrc, 'utf8'));
  const rewrite = (value) => value.replace(/^dist\//, '');
  if (manifest.action?.default_popup) {
    manifest.action.default_popup = rewrite(manifest.action.default_popup);
  }
  if (manifest.options_page) {
    manifest.options_page = rewrite(manifest.options_page);
  }
  if (manifest.background?.service_worker) {
    manifest.background.service_worker = rewrite(manifest.background.service_worker);
  }
  if (manifest.icons) {
    for (const key of Object.keys(manifest.icons)) {
      manifest.icons[key] = rewrite(manifest.icons[key]);
    }
  }
  if (Array.isArray(manifest.web_accessible_resources)) {
    for (const resource of manifest.web_accessible_resources) {
      if (Array.isArray(resource.resources)) {
        resource.resources = resource.resources.map(rewrite);
      }
    }
  }
  fs.writeFileSync(manifestDist, JSON.stringify(manifest, null, 2));
}

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (entry.name.endsWith('.html')) {
      htmlFiles.push(full);
    }
  }
}

walk(srcDir);

if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
}

for (const file of htmlFiles) {
  const relative = path.relative(srcDir, file);
  const target = path.join(distDir, relative);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(file, target);
}

const iconsDir = path.join(root, 'src', 'icons');
if (fs.existsSync(iconsDir)) {
  const target = path.join(distDir, 'icons');
  fs.mkdirSync(target, { recursive: true });
  for (const file of fs.readdirSync(iconsDir)) {
    fs.copyFileSync(path.join(iconsDir, file), path.join(target, file));
  }
}

for (const locale of fs.readdirSync(path.join(root, '_locales'), { withFileTypes: true })) {
  if (!locale.isDirectory()) continue;
  const target = path.join(distDir, '_locales', locale.name);
  fs.mkdirSync(target, { recursive: true });
  for (const file of fs.readdirSync(path.join(root, '_locales', locale.name))) {
    fs.copyFileSync(
      path.join(root, '_locales', locale.name, file),
      path.join(target, file),
    );
  }
}

console.log(`Copied manifest, ${htmlFiles.length} HTML file(s), icons, and locales to dist.`);
