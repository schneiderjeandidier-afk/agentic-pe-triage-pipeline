import fs from 'fs/promises';
import path from 'path';

async function main() {
  console.log("🤖 Starting Stage 3: Intelligent Ranking Evaluation...");

  const configPath = path.resolve('steps-execution/step1-strategy/thesis_config.json');
  const inputPath = path.resolve('steps-execution/step2-triage/surviving_startups.json');
  const outputPath = path.resolve('steps-execution/step3-ranking/ranked_startups.json');
  const agentPromptPath = path.resolve('agents/EvaluationAgent.md');

  const configContent = await fs.readFile(configPath, 'utf-8');
  const thesisConfig = JSON.parse(configContent);

  const content = await fs.readFile(inputPath, 'utf-8');
  const startups = JSON.parse(content);

  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey) {
    // ==========================================
    // DUAL-MODE A: LIVE GEMINI AGENT (Dynamic Import)
    // ==========================================
    console.log("🟢 GEMINI_API_KEY detected! Deploying active LLM Evaluation Agent...");
    
    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey });
    const evaluationSystemPrompt = await fs.readFile(agentPromptPath, 'utf-8');

    const ranked = [];

    for (const startup of startups) {
      console.log(`Evaluating ${startup.name} via Gemini 2.5...`);
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: `Evaluate the following startup against the active thesis parameters:
          
          Fund Name: ${thesisConfig.fundName}
          Strategic Thesis: ${thesisConfig.strategicThesis}
          Target Sectors: ${thesisConfig.targetSectors.join(', ')}
          Exclusions: ${thesisConfig.exclusionKeywords.join(', ')}
          
          Startup to Evaluate:
          Name: ${startup.name}
          Description: ${startup.description}
          Tags: ${startup.tags}`,
          config: {
            systemInstruction: evaluationSystemPrompt,
            responseMimeType: 'application/json',
            responseSchema: {
              type: 'OBJECT',
              properties: {
                score: { type: 'INTEGER' },
                decision: { type: 'STRING', enum: ['YES', 'MAYBE', 'NO'] },
                thesisFitExplanation: { type: 'STRING' },
                qualitativeQueries: {
                  type: 'ARRAY',
                  items: { type: 'STRING' }
                }
              },
              required: ['score', 'decision', 'thesisFitExplanation', 'qualitativeQueries']
            }
          }
        });

        const evaluation = JSON.parse(response.text);
        ranked.push({
          ...startup,
          evaluation
        });

        console.log(` └─ Decision: [${evaluation.decision}] | Score: ${evaluation.score}/100`);
      } catch (error) {
        console.error(` ❌ Error evaluating ${startup.name}:`, error.message);
        ranked.push(runLocalBackupScoring(startup, thesisConfig));
      }
    }

    // Sort by score descending
    ranked.sort((a, b) => b.evaluation.score - a.evaluation.score);
    await fs.mkdir(path.dirname(outputPath), { recursive: true });
    await fs.writeFile(outputPath, JSON.stringify(ranked, null, 2));
    console.log(`💾 Live agent evaluations saved to: ${outputPath}`);

  } else {
    // ==========================================
    // DUAL-MODE B: DYNAMIC LOCAL SIMULATOR (Works with ANY input dataset)
    // ==========================================
    console.log("🟡 GEMINI_API_KEY not set. Running programmatic dynamic offline fallback.");
    console.log("👉 To deploy the live LLM Agent, run: export GEMINI_API_KEY='your-key'");

    const ranked = startups.map(startup => runLocalBackupScoring(startup, thesisConfig));

    // Sort by score descending
    ranked.sort((a, b) => b.evaluation.score - a.evaluation.score);

    await fs.mkdir(path.dirname(outputPath), { recursive: true });
    await fs.writeFile(outputPath, JSON.stringify(ranked, null, 2));
    console.log(`💾 Local evaluations saved to: ${outputPath}`);
  }

  // Print summary preview
  const rankedContent = JSON.parse(await fs.readFile(outputPath, 'utf-8'));
  console.log("\n--- Intelligent Ranking Output (Top Vetted Candidates) ---");
  rankedContent.slice(0, 10).forEach((item, idx) => {
    console.log(`${idx + 1}. [${item.evaluation.decision}] ${item.name} - Score: ${item.evaluation.score}`);
    console.log(`   └─ Tags: ${item.tags}`);
    console.log(`   └─ Explanation: ${item.evaluation.thesisFitExplanation}\n`);
  });
}

// Truly dynamic fallback scoring engine matching any thesis config
function runLocalBackupScoring(startup, thesisConfig) {
  let score = 50;
  const fullText = `${startup.name} ${startup.description} ${startup.tags}`.toLowerCase();
  const matchedSectors = [];
  const hitPenalties = [];

  // Dynamic sector matching based on config targetSectors
  thesisConfig.targetSectors.forEach(sector => {
    const regex = new RegExp(`\\b${sector.toLowerCase()}\\b`, 'i');
    if (regex.test(fullText)) {
      score += 15;
      matchedSectors.push(sector);
    }
  });

  // Dynamic exclusion penalties based on config exclusionKeywords
  thesisConfig.exclusionKeywords.forEach(keyword => {
    const regex = new RegExp(`\\b${keyword.toLowerCase()}\\b`, 'i');
    if (regex.test(fullText)) {
      score -= 20;
      hitPenalties.push(keyword);
    }
  });

  score = Math.max(0, Math.min(100, score));

  let decision = "NO";
  let thesisFitExplanation = "";

  if (score >= 80 && hitPenalties.length === 0) {
    decision = "YES";
    thesisFitExplanation = `Strategic alignment with B2B digital scale and Deep Tech thesis. Solid target sectors matched (${matchedSectors.slice(0, 3).join(', ') || 'General Scale'}).`;
  } else if (score >= 60 && hitPenalties.length === 0) {
    decision = "MAYBE";
    thesisFitExplanation = `Moderate technical alignment. Strong sector overlap (${matchedSectors.slice(0, 2).join(', ')}). Requires qualitative search verification to prove high contract sizes and proprietary IP.`;
  } else {
    const riskSummary = hitPenalties.length > 0 ? `Flagged Exclusions: ${hitPenalties.join(', ')}` : `Weak thesis score`;
    decision = "NO";
    thesisFitExplanation = `Rejected. Does not align with high-margin enterprise digital scale. ${riskSummary}.`;
  }

  const qualitativeQueries = [
    `Verify if ${startup.name} is predominantly B2B or B2C.`,
    `Confirm if the product relies on proprietary technology.`
  ];

  return {
    ...startup,
    evaluation: {
      score,
      decision,
      thesisFitExplanation,
      qualitativeQueries
    }
  };
}

main().catch(console.error);
