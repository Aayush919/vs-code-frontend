import React, { useState, useEffect, useMemo } from 'react';
import { FileItem } from '@/types/file';
import { FileService } from '@/services/fileService';
import { FileTree } from '@/components/FileTree';
import { FileEditor } from '@/components/FileEditor';
import { SearchBar } from '@/components/SearchBar';
import { Button } from '@/components/ui/button';
import { Moon, Sun } from 'lucide-react';

const Index = () => {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [selectedFile, setSelectedFile] = useState<FileItem | null>(null);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['1'])); // Default expand src folder
  const [searchTerm, setSearchTerm] = useState('');
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Load files from localStorage on component mount
 useEffect(() => {
    const loadFiles = async () => {
      const fetchedFiles = await FileService.getFiles();
      setFiles(fetchedFiles);
    };

    loadFiles();
  }, []);

  // Toggle dark mode
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const handleFileSelect = (file: FileItem) => {
    setSelectedFile(file);
  };

  const handleToggleFolder = (folderId: string) => {
    setExpandedFolders(prev => {
      const newSet = new Set(prev);
      if (newSet.has(folderId)) {
        newSet.delete(folderId);
      } else {
        newSet.add(folderId);
      }
      return newSet;
    });
  };

 const handleFilesChange = async () => {
  const loadFiles = async () => {
    const fetchedFiles = await FileService.getFiles();
    setFiles(fetchedFiles);
  };

  await loadFiles();

  // Update selected file if it still exists
  if (selectedFile) {
    const updatedSelectedFile = await FileService.getFileById(selectedFile.id);
    setSelectedFile(updatedSelectedFile);
  }
};

   useEffect(() => {
    const loadFiles = async () => {
      const fetchedFiles = await FileService.getFiles();
      setFiles(fetchedFiles);
    };

    loadFiles();
  }, []);

  // Filter files based on search term
  const filteredFiles = useMemo(() => {
    if (!searchTerm.trim()) return files;
    
    return files.filter(file => 
      file.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [files, searchTerm]);

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="h-12 border-b bg-background flex items-center justify-between px-4">
        <h1 className="text-lg font-semibold">File Explorer</h1>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsDarkMode(!isDarkMode)}
          className="h-8 w-8 p-0"
        >
          {isDarkMode ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </Button>
      </header>

      {/* Main content area */}
      <div className="flex-1 flex">
        {/* Sidebar */}
        <div className="w-64 border-r bg-sidebar flex flex-col">
          {/* Search bar */}
          <div className="p-3 border-b">
            <SearchBar
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
            />
          </div>

          {/* File tree */}
          <div className="flex-1 overflow-hidden">
            <FileTree
              files={filteredFiles}
              selectedFileId={selectedFile?.id || null}
              expandedFolders={expandedFolders}
              onFileSelect={handleFileSelect}
              onToggleFolder={handleToggleFolder}
              onFilesChange={handleFilesChange}
            />
          </div>
        </div>

        {/* Main editor area */}
        <div className="flex-1 flex flex-col">
          <FileEditor
            file={selectedFile}
            onFileUpdate={handleFilesChange}
          />
        </div>
      </div>
    </div>
  );
};

export default Index;
