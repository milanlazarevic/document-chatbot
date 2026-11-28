const ALLOWED_EXTENSIONS = [".pdf", ".doc", ".docx"];

export const ACCEPT_ATTRIBUTE = ALLOWED_EXTENSIONS.join(",");

export interface RejectedFile {
  name: string;
  reason: string;
}

export interface ValidationResult {
  accepted: File[];
  rejected: RejectedFile[];
}

export function validateFiles(files: File[]): ValidationResult {
  const accepted: File[] = [];
  const rejected: RejectedFile[] = [];
  const seenNames = new Set<string>();

  for (const file of files) {
    const lowerName = file.name.toLowerCase();

    if (!ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext))) {
      rejected.push({
        name: file.name,
        reason: "Only PDF and Word files are supported.",
      });
    } else if (seenNames.has(file.name)) {
      rejected.push({
        name: file.name,
        reason: "A file with this name was already added.",
      });
    } else {
      seenNames.add(file.name);
      accepted.push(file);
    }
  }

  return { accepted, rejected };
}
