import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const MIGRATIONS_DIR = path.join(ROOT_DIR, 'supabase', 'migrations');
const SNAPSHOT_REL = './supabase/.drizzle-snapshot';
const SNAPSHOT_DIR = path.join(ROOT_DIR, 'supabase', '.drizzle-snapshot');
const SCHEMA_FILE = path.join(ROOT_DIR, 'src', 'db', 'schema.ts');

const DESTRUCTIVE_PATTERNS = [
  { regex: /\bDROP\s+TABLE\b/i, label: 'DROP TABLE' },
  { regex: /\bDROP\s+COLUMN\b/i, label: 'DROP COLUMN' },
  { regex: /\bTRUNCATE\b/i, label: 'TRUNCATE' },
  { regex: /\bDELETE\s+FROM\b/i, label: 'DELETE FROM' },
  { regex: /\bALTER\s+TABLE\s+[\w."]+\s+DROP\b/i, label: 'ALTER TABLE ... DROP' },
];

function getMigrationFiles() {
  if (!fs.existsSync(MIGRATIONS_DIR)) {
    return [];
  }
  return fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort();
}

function sha256(content) {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex').slice(0, 16);
}

function formatTimestampVersion() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return [
    now.getUTCFullYear(),
    pad(now.getUTCMonth() + 1),
    pad(now.getUTCDate()),
    pad(now.getUTCHours()),
    pad(now.getUTCMinutes()),
    pad(now.getUTCSeconds()),
  ].join('');
}

function ensureBaselineSnapshot() {
  const journalPath = path.join(SNAPSHOT_DIR, 'meta', '_journal.json');
  if (fs.existsSync(journalPath)) {
    return false;
  }
  fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
  execSync(
    `npx drizzle-kit generate --schema=./src/db/schema.ts --dialect=postgresql --out="${SNAPSHOT_REL}" --name="baseline_ags"`,
    { cwd: ROOT_DIR, stdio: 'pipe' }
  );
  console.log('Baseline Drizzle snapshot initialized in supabase/.drizzle-snapshot/.');
  return true;
}

function checkEnvStatus() {
  const requiredPublic = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY'];
  const requiredServer = [
    'SUPABASE_URL',
    'SUPABASE_SERVICE_ROLE_KEY',
    'SUPABASE_PROJECT_REF',
    'SUPABASE_ACCESS_TOKEN',
    'SUPABASE_DB_PASSWORD',
  ];

  const missingPublic = requiredPublic.filter((k) => !(process.env[k] || '').trim());
  const missingServer = requiredServer.filter((k) => !(process.env[k] || '').trim());

  return {
    publicConfigured: missingPublic.length === 0,
    serverConfigured: missingServer.length === 0,
    missingPublic,
    missingServer,
  };
}

function checkMigrations({ allowDestructive = false } = {}) {
  console.log('=== AGS Database Migration Integrity Check ===');

  if (!fs.existsSync(SCHEMA_FILE)) {
    console.error('ERROR: src/db/schema.ts tidak ditemukan.');
    process.exit(1);
  }

  ensureBaselineSnapshot();

  const files = getMigrationFiles();
  if (files.length === 0) {
    console.error('ERROR: Tidak ada file migrasi di supabase/migrations/.');
    process.exit(1);
  }

  const seenVersions = new Set();
  const destructiveFindings = [];

  for (const file of files) {
    const match = /^(\d{14})_([a-z0-9_]+)\.sql$/.exec(file);
    if (!match) {
      console.error(
        `ERROR: Nama file migrasi tidak sesuai standar Supabase (<14-digit>_<nama>.sql): ${file}`
      );
      process.exit(1);
    }
    const version = match[1];
    if (seenVersions.has(version)) {
      console.error(`ERROR: Versi migrasi ganda terdeteksi: ${version}`);
      process.exit(1);
    }
    seenVersions.add(version);

    const fullPath = path.join(MIGRATIONS_DIR, file);
    const sql = fs.readFileSync(fullPath, 'utf8');
    const checksum = sha256(sql);

    for (const pattern of DESTRUCTIVE_PATTERNS) {
      if (pattern.regex.test(sql)) {
        destructiveFindings.push({ file, operation: pattern.label });
      }
    }

    console.log(`  [OK] ${file} (checksum: ${checksum})`);
  }

  if (destructiveFindings.length > 0) {
    console.warn('\nPERINGATAN: Terdeteksi operasi yang berpotensi menghapus/mengubah data:');
    for (const finding of destructiveFindings) {
      console.warn(`  - ${finding.file}: ${finding.operation}`);
    }
    if (!allowDestructive) {
      console.error(
        '\nMIGRASI DIHENTIKAN: Operasi destruktif memerlukan persetujuan eksplisit (--allow-destructive).'
      );
      process.exit(2);
    }
    console.log('Persetujuan eksplisit (--allow-destructive) diterima.');
  }

  const envStatus = checkEnvStatus();
  console.log(
    `\nStatus Kredensial Supabase: Public=${envStatus.publicConfigured ? 'READY' : 'MISSING (' + envStatus.missingPublic.join(', ') + ')'} | CLI/Server=${envStatus.serverConfigured ? 'READY' : 'MISSING (' + envStatus.missingServer.join(', ') + ')'}`
  );
  console.log(`Total ${files.length} file migrasi terverifikasi aman dan konsisten.`);
}

function generateMigration(migrationNameArg) {
  const safeName = (migrationNameArg || 'auto_schema_update')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

  ensureBaselineSnapshot();

  const beforeFiles = new Set(
    fs.readdirSync(SNAPSHOT_DIR).filter((f) => f.endsWith('.sql'))
  );

  console.log('Menganalisis perubahan pada src/db/schema.ts terhadap snapshot sebelumnya...');
  execSync(
    `npx drizzle-kit generate --schema=./src/db/schema.ts --dialect=postgresql --out="${SNAPSHOT_REL}" --name="${safeName}"`,
    { cwd: ROOT_DIR, stdio: 'inherit' }
  );

  const afterFiles = fs
    .readdirSync(SNAPSHOT_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  const newlyGenerated = afterFiles.filter((f) => !beforeFiles.has(f));

  if (newlyGenerated.length === 0) {
    console.log('Tidak ada perubahan struktur SQL baru yang perlu dibuat (skema sudah sinkron).');
    return null;
  }

  const version = formatTimestampVersion();
  const targetFileName = `${version}_${safeName}.sql`;
  const targetPath = path.join(MIGRATIONS_DIR, targetFileName);

  const combinedSql = newlyGenerated
    .map((f) => fs.readFileSync(path.join(SNAPSHOT_DIR, f), 'utf8'))
    .join('\n\n')
    .replace(/--> statement-breakpoint\n?/g, '');

  const header = `-- Auto-generated incremental migration from src/db/schema.ts\n-- Version: ${version}\n\n`;
  fs.mkdirSync(MIGRATIONS_DIR, { recursive: true });
  fs.writeFileSync(targetPath, header + combinedSql, 'utf8');

  console.log(`Migration file baru berhasil dibuat: supabase/migrations/${targetFileName}`);
  return targetFileName;
}

function runSupabaseMigrate({ allowDestructive = false } = {}) {
  checkMigrations({ allowDestructive });

  const projectRef = (process.env.SUPABASE_PROJECT_REF || '').trim();
  const accessToken = (process.env.SUPABASE_ACCESS_TOKEN || '').trim();
  const dbPassword = (process.env.SUPABASE_DB_PASSWORD || '').trim();

  if (!projectRef || !accessToken || !dbPassword) {
    console.error(
      '\nMIGRASI SUPABASE BELUM DAPAT DIJALANKAN: SUPABASE_PROJECT_REF, SUPABASE_ACCESS_TOKEN, atau SUPABASE_DB_PASSWORD belum ditemukan di environment variables.'
    );
    process.exit(1);
  }

  console.log(`\nMenghubungkan Supabase CLI ke proyek ${projectRef}...`);
  execSync(`npx supabase link --project-ref "${projectRef}" --yes`, {
    cwd: ROOT_DIR,
    stdio: 'inherit',
    env: {
      ...process.env,
      SUPABASE_ACCESS_TOKEN: accessToken,
      SUPABASE_DB_PASSWORD: dbPassword,
    },
  });

  console.log('Menjalankan migrasi ke Supabase (--remote)...');
  execSync('npx supabase db push --remote --include-all --yes', {
    cwd: ROOT_DIR,
    stdio: 'inherit',
    env: {
      ...process.env,
      SUPABASE_ACCESS_TOKEN: accessToken,
      SUPABASE_DB_PASSWORD: dbPassword,
    },
  });

  console.log('Seluruh migrasi berhasil diterapkan ke Supabase AGS-Kosmetik.');
}

const args = process.argv.slice(2);
const command = args[0] || 'check';
const allowDestructive = args.includes('--allow-destructive');

if (command === 'check') {
  checkMigrations({ allowDestructive });
} else if (command === 'generate') {
  const nameArg = args.find((a, idx) => idx > 0 && !a.startsWith('--'));
  generateMigration(nameArg);
  checkMigrations({ allowDestructive });
} else if (command === 'migrate') {
  runSupabaseMigrate({ allowDestructive });
} else {
  console.error(`Perintah tidak dikenal: ${command}. Gunakan: check | generate <nama> | migrate`);
  process.exit(1);
}
