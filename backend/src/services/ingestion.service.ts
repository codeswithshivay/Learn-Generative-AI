import { readdir } from 'node:fs/promises';
import path from 'node:path';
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

export interface DiscoveredProjectFile {
  absolutePath: string;
  relativePath: string;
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
