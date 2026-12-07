import { createClient } from "@supabase/supabase-js";
import * as fs from "fs";
import * as path from "path";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error(
    "❌ Missing Supabase credentials. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY"
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function cleanupSupabaseStorage() {
  console.log("🗑️  Starting Supabase storage cleanup...\n");

  try {
    // List all watermarked files
    const { data: watermarkedFiles, error: listError } = await supabase.storage
      .from("wavemedianj")
      .list("watermarked", {
        limit: 1000,
        offset: 0,
      });

    if (listError) {
      console.error("❌ Error listing watermarked files:", listError);
      process.exit(1);
    }

    if (!watermarkedFiles || watermarkedFiles.length === 0) {
      console.log("✅ No watermarked files found in Supabase.");
      return;
    }

    console.log(`Found ${watermarkedFiles.length} items in watermarked folder`);

    // Get all project IDs from the database to know which watermarked files are still needed
    const { data: projects, error: projectsError } = await supabase
      .from("projects")
      .select("id");

    if (projectsError) {
      console.error("❌ Error fetching projects:", projectsError);
      process.exit(1);
    }

    const projectIds = new Set(projects?.map((p) => p.id) || []);

    // Get all photos with their project IDs to know which files are referenced
    const { data: allPhotos, error: photosError } = await supabase
      .from("project_photos")
      .select("id, project_id, watermarked_path");

    if (photosError) {
      console.error("❌ Error fetching photos:", photosError);
      process.exit(1);
    }

    // Build set of referenced watermarked files
    const referencedFiles = new Set(
      allPhotos
        ?.filter((p) => p.watermarked_path)
        .map((p) => p.watermarked_path) || []
    );

    console.log(
      `\nFound ${projectIds.size} projects and ${allPhotos?.length || 0} photos`
    );
    console.log(`${referencedFiles.size} watermarked files are referenced\n`);

    // Find orphaned files
    let orphanedCount = 0;
    const orphanedFiles: string[] = [];

    for (const item of watermarkedFiles) {
      if (item.id) {
        // This is a file
        const filePath = `watermarked/${item.name}`;

        // Check if this file is referenced in the database
        if (!referencedFiles.has(filePath)) {
          orphanedFiles.push(filePath);
          orphanedCount++;
        }
      }
    }

    if (orphanedCount === 0) {
      console.log("✅ No orphaned files found. Storage is clean!");
      return;
    }

    console.log(`Found ${orphanedCount} orphaned watermarked files:\n`);
    orphanedFiles.slice(0, 10).forEach((f) => console.log(`  - ${f}`));
    if (orphanedCount > 10) {
      console.log(`  ... and ${orphanedCount - 10} more`);
    }

    // Ask for confirmation
    const args = process.argv.slice(2);
    const shouldDelete = args.includes("--delete");

    if (!shouldDelete) {
      console.log(
        "\n⚠️  Run with --delete flag to actually remove these files:"
      );
      console.log(
        `    npm run cleanup-storage -- --delete\n`
      );
      return;
    }

    console.log(`\n🗑️  Deleting ${orphanedCount} orphaned files...\n`);

    // Delete orphaned files in batches
    const batchSize = 100;
    let deleted = 0;

    for (let i = 0; i < orphanedFiles.length; i += batchSize) {
      const batch = orphanedFiles.slice(i, i + batchSize);

      const { error: deleteError } = await supabase.storage
        .from("wavemedianj")
        .remove(batch);

      if (deleteError) {
        console.error(`❌ Error deleting batch ${i / batchSize + 1}:`, deleteError);
        continue;
      }

      deleted += batch.length;
      console.log(`✅ Deleted ${deleted}/${orphanedCount} files`);
    }

    console.log(`\n✨ Storage cleanup complete! Freed up space by removing ${deleted} orphaned files.`);
  } catch (error) {
    console.error("❌ Unexpected error:", error);
    process.exit(1);
  }
}

cleanupSupabaseStorage();
