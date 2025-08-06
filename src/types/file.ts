export interface FileItem {
  id: string;
  name: string;
  type: 'file' | 'folder';
  parentId: string | null;
  content?: string;
  isExpanded?: boolean;
  children?: FileItem[];
  created: string;
  modified: string;
}

export interface FileTreeState {
  items: FileItem[];
  selectedItem: FileItem | null;
  expandedFolders: Set<string>;
}