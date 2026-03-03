export type FileType = "IMAGE" | "VIDEO" | "PDF" | "AUDIO";

export type User = {
  id: string;
  name: string;
  email: string;
  role?: "USER" | "ADMIN";
};

export type Package = {
  id: string;
  name: string;
  maxFolders: number;
  maxNestingLevel: number;
  allowedTypes: FileType[];
  maxFileSizeMB: number;
  totalFileLimit: number;
  filesPerFolder: number;
  isActive: boolean;
};

export type FolderNode = {
  id: string;
  name: string;
  parentId: string | null;
  depth: number;
  createdAt: string;
  updatedAt: string;
  children: FolderNode[];
};

export type FileItem = {
  id: string;
  name: string;
  originalName: string;
  fileType: FileType;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  updatedAt: string;
};

export type UsageSnapshot = {
  package: {
    id: string;
    name: string;
    limits: {
      maxFolders: number;
      maxNestingLevel: number;
      allowedTypes: FileType[];
      maxFileSizeMB: number;
      totalFileLimit: number;
      filesPerFolder: number;
    };
  };
  usage: {
    folderCount: number;
    totalFileCount: number;
    filesInFolder: number | null;
  };
};