import fs from 'fs/promises';
import path from 'path';

async function main() {
  console.log("🚀 Starting Stage 2: Rapid Triage Filter...");

  const configPath = path.resolve('steps-execution/step1-strategy/thesis_config.json');
  const csvPath = path.resolve('steps-execution/step2-triage/Combined_Startup_Master_Data.csv');
  const outputPath = path.resolve('steps-execution/step2-triage/surviving_startups.json');

  // 1. Load config
  const configContent = await fs.readFile(configPath, 'utf-8');
  const config = JSON.parse(configContent);
  console.log(`🎯 Active Thesis: "${config.strategicThesis}"`);

  // 2. Load CSV and parse
  const csvContent = await fs.readFile(csvPath, 'utf-8');
  const lines = csvContent.split('\n');
  const headers = lines[0].split(',');

  const startups = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const fields = [];
    let current = '';
    let inQuotes = false;
    for (let char of line) {
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        fields.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    fields.push(current.trim());

    if (fields.length < 3) continue;

    startups.push({
      location: fields[0],
      name: fields[1],
      description: fields[2],
      tags: fields[3] || ''
    });
  }

  console.log(`📥 Loaded ${startups.length} raw inbound startups.`);

  // 3. Apply Hard Exclusion Filter
  const surviving = [];
  const excluded = [];

  for (const startup of startups) {
    const fullText = `${startup.name} ${startup.description} ${startup.tags}`.toLowerCase();
    
    // Rule A: Hard Exclusion List
    const hitExclusion = config.exclusionKeywords.some(keyword => 
      fullText.includes(keyword.toLowerCase())
    );

    if (hitExclusion) {
      excluded.push({ startup, reason: "Hit hard exclusion keyword" });
    } else {
      surviving.push(startup);
    }
  }

  console.log(`❌ Excluded ${excluded.length} startups.`);
  console.log(`✅ Surviving Startups: ${surviving.length}`);

  // 4. Save results
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, JSON.stringify(surviving, null, 2));
  console.log(`💾 Saved surviving startups to: ${outputPath}`);

  // Print a preview of surviving startups
  console.log("\n--- Surviving Startups Preview ---");
  surviving.forEach((s, idx) => {
    console.log(`${idx + 1}. ${s.name} (${s.location}) - Tags: ${s.tags}`);
  });
}

main().catch(console.error);
