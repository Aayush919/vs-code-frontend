import React, { useState, useCallback } from 'react';
import { FileItem } from '@/types/file';
import { FileService } from '@/services/fileService';
import { ChevronRight, ChevronDown, Plus, Trash2, Edit3, FolderPlus, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

interface DragItem {
  id: string;
  name: string;
  type: 'file' | 'folder';
}

interface FileTreeProps {
  files: FileItem[];
  selectedFileId: string | null;
  expandedFolders: Set<string>;
  onFileSelect: (file: FileItem) => void;
  onToggleFolder: (folderId: string) => void;
  onFilesChange: () => void;
}

interface FileTreeItemProps {
  item: FileItem;
  level: number;
  isSelected: boolean;
  isExpanded: boolean;
  onSelect: (item: FileItem) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, newName: string) => void;
  onCreateChild: (parentId: string, name: string, type: 'file' | 'folder') => void;
  onMove: (itemId: string, newParentId: string | null) => void;
  draggedItem: DragItem | null;
  onDragStart: (item: DragItem) => void;
  onDragEnd: () => void;
}

const FileTreeItem: React.FC<FileTreeItemProps> = ({
  item,
  level,
  isSelected,
  isExpanded,
  onSelect,
  onToggle,
  onDelete,
  onRename,
  onCreateChild,
  onMove,
  draggedItem,
  onDragStart,
  onDragEnd,
}) => {
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(item.name);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemType, setNewItemType] = useState<'file' | 'folder'>('file');
  const [isDragOver, setIsDragOver] = useState(false);

  const handleRename = () => {
    if (renameValue.trim() && renameValue !== item.name) {
      onRename(item.id, renameValue.trim());
    }
    setIsRenaming(false);
  };

  const handleCreate = () => {
    if (newItemName.trim()) {
      onCreateChild(item.id, newItemName.trim(), newItemType);
      setNewItemName('');
      setShowCreateDialog(false);
    }
  };

  // Drag and Drop handlers
  const handleDragStart = (e: React.DragEvent) => {
    const dragData: DragItem = {
      id: item.id,
      name: item.name,
      type: item.type,
    };
    e.dataTransfer.setData('text/plain', JSON.stringify(dragData));
    e.dataTransfer.effectAllowed = 'move';
    onDragStart(dragData);
  };

  const handleDragOver = (e: React.DragEvent) => {
    // Allow drop on folders or if this is for moving between items
    if (draggedItem && draggedItem.id !== item.id) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      
      // Set drag over state for folders
      if (item.type === 'folder') {
        setIsDragOver(true);
      }
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    // Only set isDragOver to false if we're actually leaving this element
    const rect = e.currentTarget.getBoundingClientRect();
    const isInside = e.clientX >= rect.left && e.clientX <= rect.right && 
                     e.clientY >= rect.top && e.clientY <= rect.bottom;
    if (!isInside) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    if (draggedItem && draggedItem.id !== item.id) {
      // If dropping on a folder, move inside it
      if (item.type === 'folder') {
        onMove(draggedItem.id, item.id);
      } else {
        // If dropping on a file, move to the same parent as this file
        onMove(draggedItem.id, item.parentId);
      }
    }
  };

  const handleDragEnd = () => {
    setIsDragOver(false);
    onDragEnd();
  };

  const icon = FileService.getFileIcon(item.name, item.type);

  return (
    <div className="select-none">
      <div
        className={`flex items-center py-1 px-2 hover:bg-folder-hover cursor-pointer rounded-sm group relative ${
          isSelected ? 'bg-selected-item' : ''
        } ${isDragOver && item.type === 'folder' ? 'drag-over-folder' : ''} ${draggedItem?.id === item.id ? 'dragging' : ''}`}
        style={{ paddingLeft: `${level * 16 + 8}px` }}
        onClick={() => onSelect(item)}
        draggable={!isRenaming}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onDragEnd={handleDragEnd}
      >
        {item.type === 'folder' && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggle(item.id);
            }}
            className="mr-1 p-0.5 hover:bg-muted rounded"
          >
            {isExpanded ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )}
          </button>
        )}
        
        <span className="mr-2 text-sm">{icon}</span>
        
        {isRenaming ? (
          <Input
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onBlur={handleRename}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleRename();
              if (e.key === 'Escape') {
                setIsRenaming(false);
                setRenameValue(item.name);
              }
            }}
            className="h-6 text-sm py-0 px-1"
            autoFocus
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className="text-sm flex-1 truncate">{item.name}</span>
        )}

        <div className="hidden group-hover:flex items-center space-x-1 ml-2">
          {item.type === 'folder' && (
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
              <DialogTrigger asChild>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 w-6 p-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Plus className="h-3 w-3" />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Item</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <Input
                    placeholder="Enter name..."
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                  />
                  <Select value={newItemType} onValueChange={(value: 'file' | 'folder') => setNewItemType(value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="file">
                        <div className="flex items-center">
                          <FileText className="mr-2 h-4 w-4" />
                          File
                        </div>
                      </SelectItem>
                      <SelectItem value="folder">
                        <div className="flex items-center">
                          <FolderPlus className="mr-2 h-4 w-4" />
                          Folder
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <Button onClick={handleCreate} className="w-full">
                    Create
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
          
          <Button
            size="sm"
            variant="ghost"
            className="h-6 w-6 p-0"
            onClick={(e) => {
              e.stopPropagation();
              setIsRenaming(true);
            }}
          >
            <Edit3 className="h-3 w-3" />
          </Button>
          
          <Button
            size="sm"
            variant="ghost"
            className="h-6 w-6 p-0 text-destructive hover:text-destructive"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(item.id);
            }}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>

        {/* Drop zone indicator for folders */}
        {isDragOver && item.type === 'folder' && draggedItem && (
          <div className="absolute inset-0 bg-primary/10 border-2 border-dashed border-primary rounded-sm pointer-events-none flex items-center justify-center">
            <span className="text-xs text-primary font-medium bg-background px-1 rounded">
              Drop into {item.name}
            </span>
          </div>
        )}
      </div>

      {item.type === 'folder' && isExpanded && item.children && (
        <div>
          {item.children.map((child) => (
            <FileTreeItem
              key={child.id}
              item={child}
              level={level + 1}
              isSelected={isSelected}
              isExpanded={isExpanded}
              onSelect={onSelect}
              onToggle={onToggle}
              onDelete={onDelete}
              onRename={onRename}
              onCreateChild={onCreateChild}
              onMove={onMove}
              draggedItem={draggedItem}
              onDragStart={onDragStart}
              onDragEnd={onDragEnd}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const FileTree: React.FC<FileTreeProps> = ({
  files,
  selectedFileId,
  expandedFolders,
  onFileSelect,
  onToggleFolder,
  onFilesChange,
}) => {
  const { toast } = useToast();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemType, setNewItemType] = useState<'file' | 'folder'>('file');
  const [draggedItem, setDraggedItem] = useState<DragItem | null>(null);
  const [isDragOverRoot, setIsDragOverRoot] = useState(false);

  const handleMove = useCallback(async (itemId: string, newParentId: string | null) => {
    const success = await FileService.moveItem(itemId, newParentId);
    if (success) {
      toast({
        title: "Item moved",
        description: "The file or folder has been moved successfully.",
      });
      onFilesChange();
    } else {
      toast({
        title: "Error",
        description: "Failed to move the item. Cannot move a folder into itself or its descendants.",
        variant: "destructive",
      });
    }
  }, [toast, onFilesChange]);

  const handleDelete = useCallback(async (id: string) => {
    const success = await FileService.deleteItem(id);
    if (success) {
      toast({
        title: "Item deleted",
        description: "The file or folder has been deleted successfully.",
      });
      onFilesChange();
    } else {
      toast({
        title: "Error",
        description: "Failed to delete the item.",
        variant: "destructive",
      });
    }
  }, [toast, onFilesChange]);

  const handleRename = useCallback(async (id: string, newName: string) => {
    const updated = await FileService.updateItem(id, { name: newName });
    if (updated) {
      toast({
        title: "Item renamed",
        description: `Successfully renamed to "${newName}".`,
      });
      onFilesChange();
    } else {
      toast({
        title: "Error",
        description: "Failed to rename the item.",
        variant: "destructive",
      });
    }
  }, [toast, onFilesChange]);

  const handleCreateChild = useCallback(async (parentId: string, name: string, type: 'file' | 'folder') => {
    try {
    await  FileService.createItem(name, type, parentId);
      toast({
        title: `${type === 'file' ? 'File' : 'Folder'} created`,
        description: `Successfully created "${name}".`,
      });
      onFilesChange();
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to create ${type}.`,
        variant: "destructive",
      });
    }
  }, [toast, onFilesChange]);

  const handleCreateRoot =async () => {
    if (newItemName.trim()) {
      try {
        await FileService.createItem(newItemName.trim(), newItemType, null);
        toast({
          title: `${newItemType === 'file' ? 'File' : 'Folder'} created`,
          description: `Successfully created "${newItemName}".`,
        });
        setNewItemName('');
        setShowCreateDialog(false);
        onFilesChange();
      } catch (error) {
        toast({
          title: "Error",
          description: `Failed to create ${newItemType}.`,
          variant: "destructive",
        });
      }
    }
  };

  // Root level drag and drop handlers
  const handleRootDragOver =async (e: React.DragEvent) => {
    if (draggedItem) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      
      // Only show root drop indicator if not hovering over a specific item
      const target = e.target as Element;
      const isOverItem = target.closest('.select-none');
      if (!isOverItem) {
        setIsDragOverRoot(true);
      }
    }
  };

  const handleRootDragLeave = (e: React.DragEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const isInside = e.clientX >= rect.left && e.clientX <= rect.right && 
                     e.clientY >= rect.top && e.clientY <= rect.bottom;
    if (!isInside) {
      setIsDragOverRoot(false);
    }
  };

  const handleRootDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOverRoot(false);
    
    if (draggedItem) {
      handleMove(draggedItem.id, null);
    }
  };

  const handleDragStart = (item: DragItem) => {
    setDraggedItem(item);
  };

  const handleDragEnd = () => {
    setDraggedItem(null);
    setIsDragOverRoot(false);
  };

  const treeData = FileService.buildTree(files);

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between p-2 border-b">
        <h3 className="font-semibold text-sm">File Explorer</h3>
        
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button size="sm" variant="ghost" className="h-6 w-6 p-0">
              <Plus className="h-3 w-3" />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Item</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                placeholder="Enter name..."
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCreateRoot()}
              />
              <Select value={newItemType} onValueChange={(value: 'file' | 'folder') => setNewItemType(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="file">
                    <div className="flex items-center">
                      <FileText className="mr-2 h-4 w-4" />
                      File
                    </div>
                  </SelectItem>
                  <SelectItem value="folder">
                    <div className="flex items-center">
                      <FolderPlus className="mr-2 h-4 w-4" />
                      Folder
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={handleCreateRoot} className="w-full">
                Create
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div 
        className={`flex-1 overflow-auto ${isDragOverRoot ? 'drag-over-root' : ''}`}
        onDragOver={handleRootDragOver}
        onDragLeave={handleRootDragLeave}
        onDrop={handleRootDrop}
      >
        {treeData.map((item) => (
          <FileTreeItem
            key={item.id}
            item={item}
            level={0}
            isSelected={selectedFileId === item.id}
            isExpanded={expandedFolders.has(item.id)}
            onSelect={onFileSelect}
            onToggle={onToggleFolder}
            onDelete={handleDelete}
            onRename={handleRename}
            onCreateChild={handleCreateChild}
            onMove={handleMove}
            draggedItem={draggedItem}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          />
        ))}
        
        {/* Root drop zone indicator */}
        {isDragOverRoot && draggedItem && (
          <div className="absolute inset-2 bg-primary/5 border-2 border-dashed border-primary rounded-md pointer-events-none flex items-center justify-center">
            <div className="bg-background px-3 py-1 rounded-md border border-primary">
              <span className="text-primary font-medium">Drop here to move "{draggedItem.name}" to root level</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};