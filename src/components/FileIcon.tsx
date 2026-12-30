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
import {
  AeroArchiveIcon,
  AeroAudioIcon,
  AeroCodeIcon,
  AeroDocumentIcon,
  AeroFileIcon,
  AeroFolderIcon,
  AeroImageIcon,
  AeroMovieIcon,
  AeroSeriesIcon,
  AeroVideoIcon,
  detectFolderVariant,
} from "./AeroIcons";

interface Props {
  category: FileCategory;
  size?: number;
  name?: string;
  isAero?: boolean;
  className?: string;
}

export const FileIcon: React.FC<Props> = ({
  category,
  size = 18,
  name,
  isAero = false,
  className,
}) => {
  if (isAero) {
    switch (category) {
      case "folder":
        return (
          <AeroFolderIcon
            size={size}
            variant={detectFolderVariant(name)}
            className={className}
          />
        );
      case "movie":
        return <AeroMovieIcon size={size} className={className} />;
      case "series":
        return <AeroSeriesIcon size={size} className={className} />;
      case "video":
        return <AeroVideoIcon size={size} className={className} />;
      case "image":
        return <AeroImageIcon size={size} className={className} />;
      case "audio":
        return <AeroAudioIcon size={size} className={className} />;
      case "archive":
        return <AeroArchiveIcon size={size} className={className} />;
      case "code":
        return <AeroCodeIcon size={size} className={className} />;
      case "document":
        return <AeroDocumentIcon size={size} className={className} />;
      default:
        return <AeroFileIcon size={size} className={className} />;
    }
  }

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
