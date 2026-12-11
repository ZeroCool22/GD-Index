export interface Env {
  ASSETS: Fetcher;
  SITE_NAME?: string;
  DRIVE_ROOTS?: string;
  ALLOW_ABUSE_DOWNLOAD?: string;
  ALLOW_PUBLIC_FILE_LINKS?: string;
  ENCRYPT_IDS?: string;
  REQUIRE_AUTH?: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  GOOGLE_REFRESH_TOKEN: string;
  // Optional overrides for local testing against mock Google endpoints.
  GOOGLE_API_BASE?: string;
  GOOGLE_TOKEN_URL?: string;
  ENCRYPTION_KEY?: string;
  AUTH_USERS?: string;
}

export interface DriveRoot {
  index: number;
  name: string;
  id: string;
}

export interface DriveFileRaw {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  thumbnailLink?: string;
  parents?: string[];
  shortcutDetails?: {
    targetId: string;
    targetMimeType: string;
  };
}

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  size: number | null;
  modifiedTime: string | null;
  isFolder: boolean;
  isShortcut: boolean;
  isGoogleDoc: boolean;
}
