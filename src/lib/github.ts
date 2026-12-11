import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { resolveUploadsDir } from "@/lib/db";

/**
 * Extract owner/repo from GitHub URL
 * Example: https://github.com/owner/repo -> { owner: "owner", repo: "repo" }
 */
export function parseGitHubUrl(url: string): { owner: string; repo: string } | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname !== "github.com") return null;

    const parts = parsed.pathname.split("/").filter(Boolean);
    if (parts.length < 2) return null;

    return {
      owner: parts[0],
      repo: parts[1].replace(/\.git$/, ""), // Remove .git suffix if present
    };
  } catch {
    return null;
  }
}

/**
 * Download repository as zip from GitHub
 * Returns the path to the downloaded zip file
 */
export async function downloadGitHubRepo(
  githubUrl: string,
  projectId: number,
): Promise<{ storedName: string; originalName: string; size: number } | null> {
  const parsed = parseGitHubUrl(githubUrl);
  if (!parsed) return null;

  const { owner, repo } = parsed;

  try {
    // Download zip from GitHub API
    const zipUrl = `https://github.com/${owner}/${repo}/archive/refs/heads/main.zip`;
    const fallbackUrl = `https://github.com/${owner}/${repo}/archive/refs/heads/master.zip`;

    let response = await fetch(zipUrl, { redirect: "follow" });

    // If main branch doesn't exist, try master
    if (!response.ok) {
      response = await fetch(fallbackUrl, { redirect: "follow" });
    }

    if (!response.ok) {
      console.error(`Failed to download GitHub repo: ${response.status} ${response.statusText}`);
      return null;
    }

    // Get the zip file as buffer
    const buffer = Buffer.from(await response.arrayBuffer());

    // Generate stored name
    const storedName = `github-${projectId}-${Date.now()}.zip`;
    const filePath = join(resolveUploadsDir(), storedName);

    // Write to disk
    await writeFile(filePath, buffer);

    return {
      storedName,
      originalName: `${repo}.zip`,
      size: buffer.length,
    };
  } catch (error) {
    console.error("Error downloading GitHub repo:", error);
    return null;
  }
}
