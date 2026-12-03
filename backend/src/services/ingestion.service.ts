import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { TextDecoder } from 'node:util';
import { Types } from 'mongoose';
import { ProjectModel } from '../models/project.model.js';

const IGNORED_DIRECTORY_NAMES = new Set([
  '.git',
  'node_modules',
  '.venv',
  'venv',
  'dist',
  'build',
]);

const IGNORED_FILE_NAMES = new Set(['.env']);

const SUPPORTED_FILE_EXTENSIONS = new Set([
  '.astro',
  '.bash',
  '.c',
  '.cc',
  '.cfg',
  '.cjs',
  '.conf',
  '.cpp',
  '.cs',
  '.css',
  '.cxx',
  '.gql',
  '.go',
  '.graphql',
  '.h',
  '.hh',
  '.hpp',
  '.htm',
  '.html',
  '.ini',
  '.java',
  '.js',
  '.json',
  '.jsonc',
  '.jsx',
  '.kt',
  '.kts',
  '.less',
  '.mjs',
  '.md',
  '.mdx',
  '.php',
  '.py',
  '.pyi',
  '.rb',
  '.rs',
  '.rake',
  '.scss',
  '.sh',
  '.sql',
  '.svelte',
  '.svg',
  '.swift',
  '.toml',
  '.ts',
  '.tsx',
  '.txt',
  '.vue',
  '.xml',
  '.yaml',
  '.yml',
]);

const UTF8_DECODER = new TextDecoder('utf-8', { fatal: true });

export interface DiscoveredProjectFile {
  absolutePath: string;
  relativePath: string;
}

export interface SourceFile {
  absolutePath: string;
  relativePath: string;
  fileFormat: string;
  content: string;
  size: number;
}

export async function readProjectFiles(
  discoveredFiles: DiscoveredProjectFile[],
): Promise<SourceFile[]> {
  const sourceFiles: SourceFile[] = [];

  for (const discoveredFile of discoveredFiles) {
    const fileFormat = path.extname(discoveredFile.relativePath).toLowerCase();
    if (!SUPPORTED_FILE_EXTENSIONS.has(fileFormat)) continue;

    try {
      const fileBuffer = await readFile(discoveredFile.absolutePath);
      if (isBinaryFile(fileBuffer)) continue;

      const content = UTF8_DECODER.decode(fileBuffer);
      if (content.trim().length === 0) continue;

      sourceFiles.push({
        absolutePath: discoveredFile.absolutePath,
        relativePath: discoveredFile.relativePath,
        fileFormat,
        content,
        size: fileBuffer.byteLength,
      });
    } catch (error) {
      console.error('Failed to read project file. Skipping file.', {
        absolutePath: discoveredFile.absolutePath,
        error,
      });
    }
  }

  return sourceFiles;
}

function isBinaryFile(fileBuffer: Buffer): boolean {
  if (fileBuffer.includes(0)) return true;

  try {
    UTF8_DECODER.decode(fileBuffer);
    return false;
  } catch {
    return true;
  }
}

export async function discoverProjectFiles(projectId: string): Promise<DiscoveredProjectFile[]> {
  if (!Types.ObjectId.isValid(projectId)) {
    throw new Error('A valid project ID is required.');
  }

  const project = await ProjectModel.findById(new Types.ObjectId(projectId));
  if (!project) {
    throw new Error('Project not found.');
  }

  const projectRoot = path.resolve(project.path);

  return discoverFiles(projectRoot, projectRoot);
}

async function discoverFiles(
  currentDirectory: string,
  projectRoot: string,
): Promise<DiscoveredProjectFile[]> {
  const entries = await readdir(currentDirectory, { withFileTypes: true });
  const discoveredFiles: DiscoveredProjectFile[] = [];

  for (const entry of entries.sort((left, right) => left.name.localeCompare(right.name))) {
    if (entry.isDirectory()) {
      if (shouldIgnoreDirectory(entry.name)) continue;

      discoveredFiles.push(...await discoverFiles(path.join(currentDirectory, entry.name), projectRoot));
      continue;
    }

    if (!entry.isFile() || shouldIgnoreFile(entry.name)) continue;

    const absolutePath = path.join(currentDirectory, entry.name);
    discoveredFiles.push({
      absolutePath,
      relativePath: path.relative(projectRoot, absolutePath),
    });
  }

  return discoveredFiles;
}

function shouldIgnoreDirectory(name: string): boolean {
  return IGNORED_DIRECTORY_NAMES.has(name);
}

function shouldIgnoreFile(name: string): boolean {
  return IGNORED_FILE_NAMES.has(name);
}
