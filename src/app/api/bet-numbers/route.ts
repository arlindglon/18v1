import { NextRequest, NextResponse } from 'next/server';
import { RouletteEngine } from '@/lib/roulette/engine';
import * as dbService from '@/lib/roulette/db-service';

// =============================================================================
// LIVE BET NUMBERS API — returns current BET HIT (18) + BET MISS (19) numbers.
// =============================================================================
// GET /api/bet-numbers?sessionId=default
//
// Response:
//   {
//     success: true,
//     sessionId, totalSpins, updatedAt, survivorVerdict,
//     betHitNumbers: number[18],   // likely to hit — bet on these
//     betMissNumbers: number[19],  // won't hit — don't bet on these
//     betHitCount, betMissCount,
//     combinedDozens, confidence
//   }
// =============================================================================

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const sessionId = req.nextUrl.searchParams.get('sessionId') || 'default';

    // Reconstruct the engine from DB (same as roulette route's getOrCreateEngine)
    const engine = new RouletteEngine();

    try {
      const savedState = await dbService.loadEngineState();
      if (savedState && savedState.state && savedState.sessionId === sessionId) {
        engine.deserialize(savedState.state);
        const spinCount = savedState.spinCount || engine.getStats().totalSpins;
        const sessionSpins = await dbService.getSpinsBySession(sessionId);
        if (sessionSpins.length > spinCount) {
          for (let i = spinCount; i < sessionSpins.length; i++) {
            engine.addSpin(sessionSpins[i].number);
          }
        }
      } else {
        const sessionSpins = await dbService.getSpinsBySession(sessionId);
        for (const spin of sessionSpins) {
          engine.addSpin(spin.number);
        }
      }
    } catch {
      const sessionSpins = await dbService.getSpinsBySession(sessionId);
      for (const spin of sessionSpins) {
        engine.addSpin(spin.number);
      }
    }

    // Inject global stats (V4 cross-session learning)
    try {
      const allSpins = await dbService.getAllSpins();
      const globalFreq = new Map<number, number>();
      for (const s of allSpins) {
        globalFreq.set(s.number, (globalFreq.get(s.number) || 0) + 1);
      }
      engine.setGlobalNumberStats(globalFreq, allSpins.length, sessionId);
    } catch { /* non-critical */ }

    const stats = engine.getStats();
    const lastPred = engine.getCurrentPrediction();
    const betMiss = engine.getPrevExcludeNumbers();
    const betHit = engine.getBetHitNumbers(betMiss);
    const confidence = lastPred?.combined?.confidence || 0;
    // V4 SYNCED VERDICT: matches Survivor X display exactly.
    //   confidence >= 0.5 → "BET WIN" (= BET HIT, bet on 18 numbers)
    //   confidence < 0.5  → "BET MISS" (= BET MISS, 19 numbers won't hit)
    const survivorVerdict = lastPred?.combined
      ? (confidence >= 0.5 ? 'BET WIN' : 'BET MISS')
      : 'WAITING';

    return NextResponse.json({
      success: true,
      sessionId,
      totalSpins: stats.totalSpins,
      updatedAt: new Date().toISOString(),
      survivorVerdict,
      // The verdict the user should act on. If BET WIN → bet on betHitNumbers (18).
      // If BET MISS → don't bet (the 19 betMissNumbers are likely to hit).
      actionNumbers: survivorVerdict === 'BET WIN' ? betHit : betMiss,
      actionNumberCount: survivorVerdict === 'BET WIN' ? betHit.length : betMiss.length,
      betHitNumbers: betHit,
      betMissNumbers: betMiss,
      betHitCount: betHit.length,
      betMissCount: betMiss.length,
      combinedDozens: lastPred?.combined?.dozens || [],
      confidence,
      patternType: lastPred?.patternType || null,
    });
  } catch (error) {
    console.error('[bet-numbers API] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch bet numbers', message: String(error) },
      { status: 500 }
    );
  }
}
