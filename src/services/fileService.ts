import { FileItem } from '@/types/file';
import api from './api';

const STORAGE_KEY = 'file-explorer-data';

// Default file structure
const defaultFiles: FileItem[] = [
  {
    id: '1',
    name: 'src',
    type: 'folder',
    parentId: null,
    isExpanded: true,
    created: new Date().toISOString(),
    modified: new Date().toISOString(),
  },
  {
    id: '2',
    name: 'components',
    type: 'folder',
    parentId: '1',
    isExpanded: false,
    created: new Date().toISOString(),
    modified: new Date().toISOString(),
  },
  {
    id: '3',
    name: 'App.tsx',
    type: 'file',
    parentId: '1',
    content: `import React from 'react';

function App() {
  return (
    <div className="App">
      <header className="App-header">
        <h1>Welcome to React</h1>
      </header>
    </div>
  );
}

export default App;`,
    created: new Date().toISOString(),
    modified: new Date().toISOString(),
  },
  {
    id: '4',
    name: 'README.md',
    type: 'file',
    parentId: null,
    content: `# Project README

This is a sample README file for the project.

## Getting Started

To get started with this project:

1. Clone the repository
2. Install dependencies
3. Run the development server

## Features

- File tree navigation
- File editing
- Folder management
`,
    created: new Date().toISOString(),
    modified: new Date().toISOString(),
  },
];

export class FileService {
  // Get all files from localStorage
  // static getFiles(): FileItem[] {
  //   try {
  //     const stored = localStorage.getItem(STORAGE_KEY);
  //     return stored ? JSON.parse(stored) : defaultFiles;
  //   } catch (error) {
  //     console.error('Error loading files:', error);
  //     return defaultFiles;
  //   }
  // }

static async getFiles(updateCallback?: (files: FileItem[]) => void): Promise<FileItem[]> {
  try {
    // STEP 1: Load and show localStorage files first (instant)
    const stored = localStorage.getItem(STORAGE_KEY);
    const localFiles: FileItem[] = stored ? JSON.parse(stored) : defaultFiles;
    if (updateCallback) updateCallback(localFiles); // Show immediately

    // STEP 2: Fetch backend files (non-blocking)
    const response = await api.get('/files');
    const backendRawFiles = response.data;

    // 🔁 Map backend _id to id for consistency
    const backendFiles: FileItem[] = backendRawFiles.map((file: any) => ({
      id: file._id, // map _id -> id
      name: file.name,
      type: file.type,
      parentId: file.parentId,
      content: file.content,
      isExpanded: file.isExpanded,
      created: file.created,
      modified: file.modified,
    }));

    // STEP 3: Replace localStorage with backend files
    localStorage.setItem(STORAGE_KEY, JSON.stringify(backendFiles));

    // STEP 4: Update UI again with backend files
    if (updateCallback) updateCallback(backendFiles);

    return backendFiles;
  } catch (error) {
    console.error('Error loading files:', error);
    return defaultFiles;
  }
}


  // Save files to localStorage
  static saveFiles(files: FileItem[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(files));
    } catch (error) {
      console.error('Error saving files:', error);
    }
  }

   static async createItem(
    name: string,
    type: 'file' | 'folder',
    parentId: string | null,
    content?: string
  ): Promise<FileItem | null> {
    const newItem: FileItem = {
      id: Date.now().toString(),
      name,
      type,
      parentId,
      content: type === 'file' ? content || '' : undefined,
      isExpanded: type === 'folder' ? false : undefined,
      created: new Date().toISOString(),
      modified: new Date().toISOString(),
    };

    try {
      const response = await api.post('/files/create', newItem);
  const savedItem = response.data;

const currentFiles =await this.getFiles();
currentFiles.push(savedItem);
this.saveFiles(currentFiles);

return savedItem;
    } catch (error) {
      console.error('Error saving item to backend:', error);
      return null;
    }
  }
 
  
  
static async updateItem(id: string, updates: Partial<FileItem>): Promise<FileItem | null> {
  // Step 1: Update localStorage
  const files =await this.getFiles();
  const itemIndex = files.findIndex(file => file.id === id);
  if (itemIndex === -1) return null;

  files[itemIndex] = {
    ...files[itemIndex],
    ...updates,
    modified: new Date().toISOString(),
  };

  this.saveFiles(files);

  // Step 2: Backend sync via PUT API
  try {
    await api.put(`/files/${id}`, updates); // Assuming your backend accepts the same updates
  } catch (error) {
    console.error("Backend update failed:", error);
  }

  return files[itemIndex];
}


static async moveItem(itemId: string, newParentId: string | null): Promise<boolean> {
  const files = await this.getFiles();
  const itemIndex = files?.findIndex(file => file.id === itemId);

  if (itemIndex === -1) return false;

  const item = files[itemIndex];

  if (item.type === 'folder' && newParentId) {
    const isDescendant = (parentId: string, checkId: string): boolean => {
      const parent = files.find(f => f.id === parentId);
      if (!parent) return false;
      if (parent.parentId === checkId) return true;
      if (parent.parentId) return isDescendant(parent.parentId, checkId);
      return false;
    };

    if (newParentId === itemId || isDescendant(newParentId, itemId)) {
      return false;
    }
  }

  // ✅ Step 1: Update Local
  files[itemIndex] = {
    ...item,
    parentId: newParentId,
    modified: new Date().toISOString(),
  };
  this.saveFiles(files);

  // ✅ Step 2: Update Backend with correct key
  try {
    await api.put(`/files/move/${itemId}`, { newParentId }); // <-- FIXED!
  } catch (error) {
    console.error("Backend move failed:", error);
  }

  return true;
}


  // Delete a file or folder (and all its children)
 static async deleteItem(id: string): Promise<boolean> {
  const files = await this.getFiles();

  // Step 1: Find all children recursively
  const itemsToDelete = new Set<string>();
  const findChildrenRecursive = (parentId: string) => {
    itemsToDelete.add(parentId);
    files.forEach(file => {
      if (file.parentId === parentId) {
        findChildrenRecursive(file.id);
      }
    });
  };
  findChildrenRecursive(id);

  // Step 2: Delete from backend (main parent only, assuming backend handles children)
  try {
    const response = await api.delete(`/files/${id}`);
    console.log(`File deleted: ${id}`, response.data);
  } catch (err) {
    console.error(`Failed to delete file ${id}`, err);
    return false; // early return on error
  }

  // Step 3: Remove from localStorage
  const filteredFiles = files.filter(file => !itemsToDelete.has(file.id));
  this.saveFiles(filteredFiles);

  return true;
}

  // Get file by ID
// Get file by ID
  static async getFileById(id: string): Promise<FileItem | null> {
    try {
      const response = await api.get(`/files/${id}`);
      return response.data;
    } catch (err: any) {
      if (err.response && err.response.status === 404) {
        // Not found in backend, fallback to localStorage
        const localFiles = await this.getFiles(); // not async
        return localFiles.find(f => f.id === id) || null;
      }
      console.error("Error fetching file:", err);
      return null;
    }
  }


  // Build tree structure from flat file list
  static buildTree(files: FileItem[]): FileItem[] {
    const fileMap = new Map<string, FileItem>();
    const rootItems: FileItem[] = [];

    // Create map of all files
    files?.forEach(file => {
      fileMap.set(file.id, { ...file, children: [] });
    });

    // Build tree structure
    files?.forEach(file => {
      const fileWithChildren = fileMap.get(file.id)!;
      
      if (file.parentId === null) {
        rootItems.push(fileWithChildren);
      } else {
        const parent = fileMap.get(file.parentId);
        if (parent) {
          parent.children!.push(fileWithChildren);
        }
      }
    });

    // Sort items: folders first, then files, both alphabetically
    const sortItems = (items: FileItem[]) => {
      items.sort((a, b) => {
        if (a.type !== b.type) {
          return a.type === 'folder' ? -1 : 1;
        }
        return a.name.localeCompare(b.name);
      });
      
      items.forEach(item => {
        if (item.children) {
          sortItems(item.children);
        }
      });
    };

    sortItems(rootItems);
    return rootItems;
  }

  // Get file extension
  static getFileExtension(fileName: string): string {
    const parts = fileName.split('.');
    return parts.length > 1 ? parts.pop()!.toLowerCase() : '';
  }

  // Get file icon based on extension
  static getFileIcon(fileName: string, type: 'file' | 'folder'): string {
    if (type === 'folder') return '📁';
    
    const ext = this.getFileExtension(fileName);
    
    switch (ext) {
      case 'js':
      case 'jsx':
      case 'ts':
      case 'tsx':
        return '⚛️';
      case 'md':
      case 'markdown':
        return '📝';
      case 'json':
        return '📄';
      case 'css':
      case 'scss':
      case 'sass':
        return '🎨';
      case 'html':
        return '🌐';
      case 'png':
      case 'jpg':
      case 'jpeg':
      case 'gif':
      case 'svg':
        return '🖼️';
      case 'pdf':
        return '📕';
      case 'zip':
      case 'rar':
        return '📦';
      default:
        return '📄';
    }
  }
}