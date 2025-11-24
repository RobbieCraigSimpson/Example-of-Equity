import { GoogleGenAI } from "@google/genai";
import { VestingConfig, SimulationState } from "../types";

const apiKey = process.env.API_KEY || '';

// Safely initialize GenAI only if key exists (handled in UI if missing)
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

export const generateEquityExplanation = async (
  config: VestingConfig,
  state: SimulationState
): Promise<string> => {
  if (!ai) {
    return "API Key is missing. Please configure your environment.";
  }

  const model = "gemini-2.5-flash";
  
  const prompt = `
    You are a financial equity expert. Explain the current status of my employee stock grant to me in simple terms.
    
    Context:
    - Start Date: ${config.startDate.toDateString()}
    - Total Grant: ${config.totalGrant.toLocaleString()} shares
    - Current Stock Price: $${config.stockPrice}
    - Simulation Date (Today): ${state.currentDate.toDateString()}
    - Currently Vested: ${state.totalVestedShares.toLocaleString()} shares
    - Current Vested Value: $${state.totalVestedValue.toLocaleString()}
    - Blackout Period Active: ${state.isBlackout ? "YES (Trading Paused)" : "NO"}
    
    Please provide a concise 2-3 sentence summary of my liquidity. If I am in a blackout period, warn me about insider trading policies. If I haven't hit my cliff, explain what that means.
  `;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 0 } 
      }
    });
    return response.text || "Could not generate explanation.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Sorry, I couldn't generate an explanation at this time.";
  }
};