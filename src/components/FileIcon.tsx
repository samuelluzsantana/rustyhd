import React from "react";
import {
  File,
  FileArchive,
  FileAudio,
  FileCode2,
  FileImage,
  FileText,
  Film,
  Folder,
  Tv,
  Video,
} from "lucide-react";
import type { FileCategory } from "../types";

interface Props {
  category: FileCategory;
  size?: number;
  className?: string;
}

export const FileIcon: React.FC<Props> = ({ category, size = 18, className }) => {
  switch (category) {
    case "folder":
      return <Folder size={size} className={className} color="#f5b942" fill="rgba(245,185,66,0.22)" />;
    case "movie":
      return <Film size={size} className={className} color="#c084fc" />;
    case "series":
      return <Tv size={size} className={className} color="#60a5fa" />;
    case "video":
      return <Video size={size} className={className} color="#a78bfa" />;
    case "image":
      return <FileImage size={size} className={className} color="#34d399" />;
    case "audio":
      return <FileAudio size={size} className={className} color="#fb923c" />;
    case "archive":
      return <FileArchive size={size} className={className} color="#fbbf24" />;
    case "code":
      return <FileCode2 size={size} className={className} color="#38bdf8" />;
    case "document":
      return <FileText size={size} className={className} color="#cbd5e1" />;
    default:
      return <File size={size} className={className} color="#94a3b8" />;
  }
};
