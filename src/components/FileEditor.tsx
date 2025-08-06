import React, { useState, useEffect } from 'react';
import { FileItem } from '@/types/file';
import { FileService } from '@/services/fileService';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Save, Clock, FileText } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface FileEditorProps {
  file: FileItem | null;
  onFileUpdate: () => void;
}

export const FileEditor: React.FC<FileEditorProps> = ({ file, onFileUpdate }) => {
  const [content, setContent] = useState('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (file && file.type === 'file') {
      setContent(file.content || '');
      setHasUnsavedChanges(false);
    }
  }, [file]);

  const handleContentChange = (newContent: string) => {
    setContent(newContent);
    setHasUnsavedChanges(true);
  };

  const handleSave =async () => {
    if (!file || file.type !== 'file') return;

    const updated = await FileService.updateItem(file.id, { content });
    if (updated) {
      setHasUnsavedChanges(false);
      toast({
        title: "File saved",
        description: `Successfully saved "${file.name}".`,
      });
      onFileUpdate();
    } else {
      toast({
        title: "Error",
        description: "Failed to save the file.",
        variant: "destructive",
      });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      handleSave();
    }
  };

  if (!file) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center bg-muted/20">
        <div className="mb-4">
          <FileText className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Welcome to File Explorer</h2>
          <p className="text-muted-foreground">
            Select a file from the sidebar to start editing
          </p>
        </div>
      </div>
    );
  }

  if (file.type === 'folder') {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center bg-muted/20">
        <div className="mb-4">
          <div className="text-6xl mb-4">📁</div>
          <h2 className="text-xl font-semibold mb-2">{file.name}</h2>
          <p className="text-muted-foreground">
            This is a folder. Select a file to start editing.
          </p>
        </div>
      </div>
    );
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getFileLanguage = (fileName: string) => {
    const ext = FileService.getFileExtension(fileName);
    switch (ext) {
      case 'js':
      case 'jsx':
        return 'JavaScript';
      case 'ts':
      case 'tsx':
        return 'TypeScript';
      case 'css':
        return 'CSS';
      case 'html':
        return 'HTML';
      case 'md':
      case 'markdown':
        return 'Markdown';
      case 'json':
        return 'JSON';
      default:
        return 'Text';
    }
  };

  return (
    <div className="h-full flex flex-col">
      <Card className="flex-1 m-4 flex flex-col">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-2">
              <span className="text-lg">{FileService.getFileIcon(file.name, file.type)}</span>
              <span>{file.name}</span>
              {hasUnsavedChanges && (
                <Badge variant="secondary" className="ml-2">
                  Unsaved
                </Badge>
              )}
            </CardTitle>
            
            <div className="flex items-center space-x-2">
              <Badge variant="outline">{getFileLanguage(file.name)}</Badge>
              
              <Button
                onClick={handleSave}
                disabled={!hasUnsavedChanges}
                size="sm"
                className="flex items-center space-x-1"
              >
                <Save className="h-4 w-4" />
                <span>Save</span>
              </Button>
            </div>
          </div>
          
          <div className="flex items-center space-x-4 text-sm text-muted-foreground">
            <div className="flex items-center space-x-1">
              <Clock className="h-3 w-3" />
              <span>Modified: {formatDate(file.modified)}</span>
            </div>
            <div className="flex items-center space-x-1">
              <span>Created: {formatDate(file.created)}</span>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="flex-1 flex flex-col p-4 pt-0">
          <Textarea
            value={content}
            onChange={(e) => handleContentChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Start typing..."
            className="flex-1 min-h-0 resize-none font-mono text-sm"
          />
          
          {hasUnsavedChanges && (
            <div className="mt-2 text-xs text-muted-foreground">
              Press Ctrl+S (Cmd+S on Mac) to save your changes
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};